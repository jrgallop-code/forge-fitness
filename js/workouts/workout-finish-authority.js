/* Early, independent finish/recovery authority. No module imports or logger lifecycle dependency. */
(function () {
    'use strict';
    const ACTIVE = 'level_up_active_workout', HISTORY = 'forge_workout_sessions', CIRCUITS = 'level_up_circuit_sessions_v1';
    const copy = value => JSON.parse(JSON.stringify(value));
    const read = (storage, key, fallback) => JSON.parse(storage.getItem(key) || fallback);
    function activeWorkout(storage = localStorage) {
        const value = read(storage, ACTIVE, 'null');
        return value?.status === 'in_progress' && typeof value.id === 'string' && Array.isArray(value.exercises) ? value : null;
    }
    function circuit(active) {
        return active?.trainingContext === 'circuit' || Boolean(active?.circuitId) || active?.planSnapshot?.trainingContext === 'circuit';
    }
    function hasSupersets(active) {
        return active?.exercises?.some(exercise => exercise?.supersetGroup) || active?.planSnapshot?.days?.[Number(active.trainingDayIndex) || 0]?.exercises?.some(exercise => exercise?.supersetGroup);
    }
    function source(plan, active) {
        const id = String(plan?.id || '').toLowerCase();
        if (plan?.isOneOff || id.startsWith('one-off-')) return 'one_off';
        if (plan?.smartBuild || id.startsWith('smart-')) return 'coach_builder';
        if (plan?.importedRoutine || id.startsWith('import-')) return 'imported_routine';
        if (plan?.catalogueCategory || plan?.sourceLabel || plan?.daysPerWeek || plan?.estimatedMinutes || plan?.trainingType) return 'template_library';
        return active?.workoutSource || 'manual_builder';
    }
    function elapsed(active, now) {
        const starting = new Date(active.startedAt).getTime();
        return Math.max(0, Number(active.accumulatedMs) || 0) + (!active.pausedAt && active.startedAt && Number.isFinite(starting) ? Math.max(0, now - starting) : 0);
    }
    function buildRecord(active, logger, now = Date.now()) {
        const plan = active.planSnapshot || {};
        const dayIndex = Number(active.trainingDayIndex) || 0;
        const day = plan.days?.[dayIndex];
        const exercises = copy(active.exercises);
        // A resumed superset may have been written by more than one set handler.
        // Recover checked, matching rows without clearing a newer persisted check.
        if (logger?.__levelUpSession?.id === active.id) {
            for (const card of logger.querySelectorAll('.session-exercise-card[data-exercise-index]')) {
                const exercise = exercises[Number(card.dataset.exerciseIndex)];
                if (!exercise || String(exercise.exerciseId) !== String(card.dataset.exerciseId)) continue;
                for (const row of card.querySelectorAll('.session-set-row[data-set-index]')) {
                    const set = exercise.sets?.[Number(row.dataset.setIndex)];
                    if (set && row.classList.contains('completed') && row.querySelector('.complete-set-btn')) set.completed = true;
                }
            }
        }
        for (const [index, exercise] of exercises.entries()) {
            const planned = day?.exercises?.[index] || {};
            exercise.supersetGroup = planned.supersetGroup || exercise.supersetGroup || null;
            exercise.name ||= exercise.exerciseName || planned.name || planned.exerciseName || 'Exercise';
            exercise.exerciseName ||= exercise.name;
            for (const set of exercise.sets || []) {
                if (!set?.holdStartedAt) continue;
                const start = new Date(set.holdStartedAt).getTime();
                if (Number.isFinite(start)) set.durationSeconds = Math.max(0, Math.floor((now - start) / 1000));
                delete set.holdStartedAt; delete set.holdTimerKey;
            }
        }
        const durationMs = elapsed(active, now);
        const completed = {
            ...copy(active.resumedCompletedSnapshot || {}),
            id: active.resumedFromSessionId || active.id.replace(/^active-/, 'session-'),
            date: logger?.querySelector('#session-date')?.value || active.date || new Date(now).toISOString().slice(0,10),
            planId: active.planId || plan.id, planName: active.planName || plan.name,
            planSnapshot: copy(plan), workoutSource: source(plan, active),
            trainingDayIndex: dayIndex, trainingDayName: active.trainingDayName || day?.name || 'Workout',
            startedAt: active.resumedCompletedSnapshot?.startedAt || active.startedAt || null,
            badgeWeeklyTarget: active.resumedCompletedSnapshot?.badgeWeeklyTarget ?? active.badgeWeeklyTarget ?? null,
            badgeLocalStartMinutes: active.resumedCompletedSnapshot?.badgeLocalStartMinutes ?? active.badgeLocalStartMinutes ?? null,
            completedAt: new Date(now).toISOString(), durationMs, durationMinutes: Math.round(durationMs / 60000), exercises,
            ...(active.adaptiveGuidance ? { adaptiveGuidance: copy(active.adaptiveGuidance) } : {})
        };
        if (circuit(active)) {
            completed.trainingContext = 'circuit'; completed.circuitId = active.circuitId || plan.circuitId || plan.id;
        }
        return completed;
    }
    function commit(storage, active, logger, now = Date.now()) {
        const current = activeWorkout(storage);
        if (!current || current.id !== active.id) throw new Error('The active workout changed; nothing was overwritten.');
        const key = circuit(current) ? CIRCUITS : HISTORY;
        const completed = buildRecord(current, logger, now);
        if (circuit(current) && completed.exercises.some(e => !e.sets?.length || e.sets.some(s => !s.completed))) throw new Error('Finish all circuit rounds before saving.');
        const list = read(storage, key, '[]');
        if (!Array.isArray(list)) throw new Error('Workout history is not readable. Export a backup before proceeding.');
        const index = list.findIndex(item => item?.id === completed.id);
        if (index < 0) list.push(completed); else list[index] = completed;
        // The storage setter may wrap native/cloud sync. Verify what was actually
        // written even if a wrapper throws after writing the history.
        try { storage.setItem(key, JSON.stringify(list)); } catch (error) {
            const stored = read(storage, key, '[]');
            if (JSON.stringify(stored) !== JSON.stringify(list)) throw error;
        }
        if (JSON.stringify(read(storage, key, '[]')) !== JSON.stringify(list)) throw new Error('Workout history write could not be verified.');
        if (activeWorkout(storage)?.id !== current.id) throw new Error('Workout history was saved, but the active workout changed.');
        try { storage.removeItem(ACTIVE); } catch (error) { if (storage.getItem(ACTIVE) !== null) throw error; }
        if (storage.getItem(ACTIVE) !== null) throw new Error('Workout was saved, but the active session could not be cleared.');
        return { completed, list, active: current };
    }
    function notify(message, error = false) {
        const prior = document.getElementById('levelup-workout-save-status'); prior?.remove();
        const node = document.createElement('div'); node.id = 'levelup-workout-save-status'; node.setAttribute('role', error ? 'alert' : 'status');
        Object.assign(node.style, {position:'fixed',top:'max(16px, env(safe-area-inset-top))',left:'12px',right:'12px',zIndex:'2147483647',background:error?'#8b2630':'#176740',color:'#fff',padding:'14px',borderRadius:'12px',display:'flex',alignItems:'center',gap:'12px',boxShadow:'0 4px 20px #0004'});
        const label = document.createElement('span'); label.textContent = message; label.style.flex = '1'; node.append(label);
        const close = document.createElement('button'); close.type='button'; close.textContent='Dismiss'; close.style.color='#fff'; close.addEventListener('click',()=>node.remove()); node.append(close); document.body.append(node);
    }
    let busy = false;
    function finish(logger, explicitRecovery = false) {
        if (busy) return;
        busy = true;
        try {
            const initial = activeWorkout();
            if (!initial) { notify('No active workout was found. Check your workout history.'); return; }
            // A draft flush is best-effort, never an obstacle to saving already recorded sets.
            try { if (logger?.__levelUpSession?.id === initial.id) logger.__levelUpFlushWorkoutDraft?.(); } catch (error) { console.warn('Workout draft flush failed; using recorded storage', error); }
            const result = commit(localStorage, initial, logger);
            const {completed, list, active} = result;
            try { window.dispatchEvent(new CustomEvent('levelup:workout-completed', { detail: {sessionId:completed.id,planId:completed.planId,workoutSource:completed.workoutSource,workingSets:completed.exercises.reduce((n,e)=>n+(e.sets||[]).filter(s=>s.completed).length,0),durationMinutes:completed.durationMinutes} })); } catch (error) { console.warn('Workout saved; optional completion event failed', error); }
            try { window.__levelUpAfterRecoveredWorkout?.(completed, list, active, logger); } catch (error) { console.warn('Workout saved; optional recap unavailable', error); }
            if (logger?.isConnected) {
                logger.querySelectorAll('.logger-list-finish,#save-session-btn,#discard-session-btn').forEach(button => { button.disabled = true; });
                const message = logger.querySelector('#session-message'); if (message) message.textContent='Workout saved to history.';
            }
            notify(explicitRecovery ? 'Workout recovered and saved to History.' : 'Workout saved to History.');
            const recovery = document.querySelector('[data-recover-active-workout]'); if (recovery) recovery.hidden = true;
        } catch (error) { console.error('Independent workout save failed', error); notify(`Workout could not finish: ${error?.message || 'Unknown storage error'}. Keep the workout and export a backup.`, true); }
        finally { busy = false; }
    }
    // Register before all deferred/module scripts, so a superset or optional
    // overlay cannot swallow the actual Finish click. Other normal workouts
    // retain their existing coach and completion flow.
    window.addEventListener('click', event => {
        const target = event.target.closest?.('.logger-list-finish, #save-session-btn, [data-recover-active-workout]');
        if (!target || target.disabled) return;
        const recovery = target.hasAttribute('data-recover-active-workout');
        const logger = target.closest('#workout-session-logger') || (recovery ? document.getElementById('workout-session-logger') : null);
        if (!recovery && (!logger || logger.dataset.editingSessionId || logger.dataset.adaptiveDeloadPreview === 'true')) return;
        let active;
        try { active = activeWorkout(); } catch (error) { notify('Active workout storage is unreadable. Export a backup before proceeding.', true); return; }
        if (!active) return;
        if (!recovery && circuit(active) && typeof logger.__levelUpCompletionHandler === 'function') return;
        // Avoid accidentally saving a real session from a separate tutorial/preview.
        if (!recovery && logger.__levelUpSession?.id && logger.__levelUpSession.id !== active.id) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (recovery && !window.confirm('Save the currently recorded workout to History without the optional completion questions?')) return;
        if (!recovery && !hasSupersets(active) && typeof logger.__levelUpCompletionHandler === 'function') {
            // Preserve the normal coach check-in when it actually opens. If a
            // standard Finish handler fails silently, the independent writer
            // can still finish the very same active workout.
            const before = new CustomEvent('levelup:before-workout-completion', {bubbles:true,cancelable:true});
            if (!logger.dispatchEvent(before) && document.querySelector('.adaptive-post-flow')) return;
            try { void logger.__levelUpCompletionHandler(); } catch (error) { console.warn('Normal completion failed; using independent save', error); }
            if (!activeWorkout() || activeWorkout()?.id !== active.id) return;
        }
        finish(logger, recovery);
    }, true);
    window.__levelUpWorkoutFinishAuthority = { activeWorkout, buildRecord, commit, hasSupersets };
})();
