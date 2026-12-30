import { enhanceWarmupPanel } from "./logger-ui-cleanup.js?v=thumbnail-logger-1-stable-placement-warmup-add-1";
import { exerciseThumbnail } from './exercise-thumbnails.js';
import { renderProgressionPrompts } from './progression-prompt-v2.js?v=pinned-header-1';
import { effectiveRestSetting, restOptions } from './exercise-rest-settings.js';
import { isCircuit, readCircuitSessions } from './circuit-history.js';
import { resumeProgressionHistory } from "./workout-resume.js?v=resume-workout-1";
import { openActiveWorkout, ACTIVE_WORKOUT_STORAGE_KEY } from './workout-session.js?v=history-rir-edit-1';
import "./exercise-library-expansion.js?v=exercise-library-expansion-1";
import { getExerciseById } from './exercise-library.js?v=exercise-library-catalogue-2';
import { removeWorkoutSet, setHasRecordedData } from './logger-set-removal.js?v=logger-set-removal-1';

const TIMER_SETTINGS_KEY = 'level_up_exercise_rest_settings';
let observer = null;
let audioContext = null;

function getTimerSettings() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TIMER_SETTINGS_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveTimerSettings(settings) {
  localStorage.setItem(TIMER_SETTINGS_KEY, JSON.stringify(settings));
}

function getActive() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

function saveActive(active) {
  if (!active) return;
  active.updatedAt = new Date().toISOString();
  localStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(active));
}

function getAudioContext() {
  if (audioContext) return audioContext;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioContext = new AudioCtx();
  return audioContext;
}

function unlockAlarmAudio() {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === 'suspended') context.resume().catch(() => {});
}

function ensureHiddenRestSelect(logger) {
  let select = logger.querySelector('#rest-duration-select');
  if (!select) {
    select = document.createElement('select');
    select.id = 'rest-duration-select';
    select.hidden = true;
    select.innerHTML = '<option value="0">Off</option><option value="60">60</option><option value="90">90</option><option value="120">120</option><option value="180">180</option>';
    logger.appendChild(select);
  }
  return select;
}

function applyExerciseTimerToCore(logger, exerciseId) {
  const setting = effectiveRestSetting(exerciseId, getActive());
  const select = ensureHiddenRestSelect(logger);
  select.value = String(setting.enabled ? setting.seconds : 0);
  if (!setting.enabled) {
    let off = select.querySelector('option[value="0"]');
    if (!off) {
      off = document.createElement('option');
      off.value = '0';
      off.textContent = 'Off';
      select.appendChild(off);
    }
    select.value = '0';
  }
  return setting;
}

function formatLoad(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function getSavedWorkoutSessions() {
  try {
    const active = getActive();
    const parsed = isCircuit(active) ? readCircuitSessions().filter(session => session.circuitId === active.circuitId) : JSON.parse(localStorage.getItem('forge_workout_sessions') || '[]');
    return Array.isArray(parsed) ? resumeProgressionHistory(parsed, getActive()) : [];
  } catch {
    return [];
  }
}

function getWarmupWorkingLoad(exerciseId, exerciseIndex) {
  const active = getActive();
  const currentSets = active?.exercises?.[exerciseIndex]?.sets || [];
  const currentLoad = currentSets
    .map(set => Number(set?.weight))
    .find(weight => Number.isFinite(weight) && weight > 0);

  if (currentLoad) {
    return { load: currentLoad, source: "today's entered working load" };
  }

  const previous = getSavedWorkoutSessions()
    .filter(session => session?.planId === active?.planId)
    .sort((a, b) => String(b.completedAt || b.updatedAt || b.date || '')
      .localeCompare(String(a.completedAt || a.updatedAt || a.date || '')))
    .map(session => (session.exercises || []).find(exercise =>
      (exercise.exerciseId || exercise.id) === exerciseId
    ))
    .find(exercise => (exercise?.sets || []).some(set =>
      set?.completed &&
      Number.isFinite(Number(set?.weight)) &&
      Number(set.weight) > 0
    ));

  const previousLoad = (previous?.sets || [])
    .filter(set => set?.completed)
    .map(set => Number(set?.weight))
    .find(weight => Number.isFinite(weight) && weight > 0);

  return previousLoad
    ? { load: previousLoad, source: 'your last completed working load' }
    : null;
}

function roundWarmupLoad(load) {
  const rounded = Math.round(Number(load) / 5) * 5;
  return Math.max(5, rounded);
}

function getWarmupSteps(workingLoad, exerciseType) {
  const scheme = exerciseType === 'isolation'
    ? [
        { percent: 50, reps: 5 }
      ]
    : [
        { percent: 50, reps: 8 },
        { percent: 75, reps: 5 }
      ];

  return scheme.map(step => ({
    ...step,
    load: roundWarmupLoad(workingLoad * step.percent / 100)
  }));
}

function renderWarmupCalculator(panel, workingLoad, exerciseType, source) {
  if (!workingLoad) {
    panel.innerHTML = `
      <div class="exercise-warmup-title">
        <div>
          <strong>Optional warm-up</strong>
          <small>Not recorded</small>
        </div>
        <button class="warmup-close-btn" type="button" aria-label="Hide optional warm-up">×</button>
      </div>
      <p class="exercise-warmup-optional">You may do all, some, or none of these warm-up sets.</p>
      <form class="warmup-load-form">
        <label>
          Expected working weight
          <span class="warmup-load-entry">
            <input class="warmup-working-load" type="number" inputmode="decimal" min="1" step="0.5" placeholder="Weight in lb" required>
            <button class="primary-btn" type="submit">Calculate</button>
          </span>
        </label>
      </form>
      <p class="exercise-warmup-help">No previous working load was found. This number is used only for the temporary calculation and is not saved.</p>
    `;

    panel.querySelector('.warmup-load-form')?.addEventListener('submit', event => {
      event.preventDefault();
      const load = Number(panel.querySelector('.warmup-working-load')?.value);
      if (!Number.isFinite(load) || load <= 0) return;
      renderWarmupCalculator(panel, load, exerciseType, 'the working weight you entered');
    });
  } else {
    const steps = getWarmupSteps(workingLoad, exerciseType);
    panel.innerHTML = `
      <div class="exercise-warmup-title">
        <div>
          <strong>Optional warm-up suggestions</strong>
          <small>Based on ${source}</small>
        </div>
        <button class="warmup-close-btn" type="button" aria-label="Hide optional warm-up">×</button>
      </div>
      <p class="exercise-warmup-optional"><b>Do all, some, or none.</b> These sets are optional and are not recorded.</p>
      <div class="warmup-suggestion-list">
        ${steps.map((step, index) => `
          <div class="warmup-suggestion-row">
            <span>Set ${index + 1}</span>
            <strong>${formatLoad(step.load)} lb</strong>
            <span>${step.reps} reps</span>
            <small>${step.percent}%</small>
          </div>
        `).join('')}
      </div>
      <div class="warmup-panel-actions">
        <button class="warmup-change-load secondary-btn" type="button">Change working weight</button>
        <button class="warmup-done-btn primary-btn" type="button">Hide</button>
      </div>
      <p class="exercise-warmup-help">For adults. Adjust or skip any suggestion that does not feel appropriate. Calculated loads are rounded to practical 5 lb increments.</p>
    `;

    panel.querySelector('.warmup-change-load')?.addEventListener('click', () => {
      renderWarmupCalculator(panel, null, exerciseType, '');
    });
  }

  const hide = () => {
    panel.hidden = true;
    const button = panel.closest('.session-exercise-card')?.querySelector('.exercise-warmup-btn');
    button?.setAttribute('aria-expanded', 'false');
  };
  panel.querySelector('.warmup-close-btn')?.addEventListener('click', hide);
  panel.querySelector('.warmup-done-btn')?.addEventListener('click', hide);
  // Rendering suggestions replaces the panel's children, not the panel itself.
  // Enhance synchronously rather than depending on a full-logger observer.
  enhanceWarmupPanel(panel);
}

// Presentation-only state: survives a logger rerender (Add Set, equipment change)
// without writing to the workout or making new sessions inherit old expansion.
let expansionSessionId = null;
const expandedExercises = new Set();
function exerciseKey(card) { return `${card.dataset.exerciseIndex}:${card.dataset.exerciseId || ''}`; }
function workingSetProgress(card) {
  const rows = [...card.querySelectorAll('.session-set-row')];
  return { total: rows.length, done: rows.filter(row => row.classList.contains('completed')).length };
}
function hasFinishedExercise(card) {
  const {total, done} = workingSetProgress(card);
  return total > 0 && done === total &&
    !card.querySelector('.drop-set-row:not(.completed)');
}
function exerciseHeader(card) {
  let header = card.querySelector('.compact-exercise-header, .cardio-session-action-header');
  if (!header && card.dataset.trackingType === 'notes') {
    const heading = card.querySelector('h4');
    if (!heading) return null;
    header = document.createElement('div');
    header.className = 'cardio-session-action-header';
    heading.before(header);
    const thumbnail = card.querySelector('.logger-guide-thumbnail');
    if (thumbnail) header.appendChild(thumbnail);
    header.appendChild(heading);
  }
  return header;
}
function refreshExerciseSummary(card) {
  const button = card.querySelector('.logger-exercise-collapse-toggle');
  if (!button) return;
  const {total, done} = workingSetProgress(card);
  const collapsed = card.dataset.exerciseCollapsed === 'true';
  const count = button.querySelector('.logger-exercise-set-count');
  const label = total ? `${done}/${total}` : 'Cardio';
  if (count && count.textContent !== label) count.textContent = label;
  const ariaExpanded = String(!collapsed);
  if (button.getAttribute('aria-expanded') !== ariaExpanded) button.setAttribute('aria-expanded', ariaExpanded);
  const ariaLabel = `${collapsed ? 'Expand' : 'Collapse'} ${card.querySelector('h4')?.textContent || 'exercise'}${total ? `, ${done} of ${total} sets completed` : ''}`;
  if (button.getAttribute('aria-label') !== ariaLabel) button.setAttribute('aria-label', ariaLabel);
  card.classList.toggle('logger-exercise-all-sets-complete', hasFinishedExercise(card));
}
function setExerciseExpanded(card, expanded) {
  if (!card) return;
  const value = String(!expanded);
  if (card.dataset.exerciseCollapsed !== value) card.dataset.exerciseCollapsed = value;
  if (expanded) expandedExercises.add(exerciseKey(card)); else expandedExercises.delete(exerciseKey(card));
  refreshExerciseSummary(card);
}
function setupExerciseList(logger) {
  const container = logger.querySelector('#session-exercises');
  const cards = [...(container?.querySelectorAll('.session-exercise-card') || [])];
  if (!container || !cards.length) return;
  logger.dataset.exerciseLayout = 'scroll';
  container.querySelector('.exercise-carousel-controls')?.remove();
  container.querySelector('.logger-exercise-strip')?.remove();
  const collapsible = Boolean(logger.__levelUpSession && !logger.dataset.editingSessionId);
  const sessionId = collapsible ? logger.__levelUpSession.id : null;
  if (collapsible && expansionSessionId !== sessionId) {
    expansionSessionId = sessionId;
    expandedExercises.clear();
  }
  cards.forEach(card => {
    if (card.hidden) card.hidden = false;
    if (!collapsible) return;
    const header = exerciseHeader(card);
    if (!header) return;
    const thumbnail = card.querySelector('.logger-guide-thumbnail');
    const headingSlot = header.querySelector('.logger-exercise-title, h4');
    if (thumbnail && headingSlot && thumbnail.parentElement !== header) header.insertBefore(thumbnail, headingSlot);
    let button = header.querySelector('.logger-exercise-collapse-toggle');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'logger-exercise-collapse-toggle';
      button.innerHTML = '<span class="logger-exercise-set-count"></span><span class="logger-exercise-chevron" aria-hidden="true"></span>';
      header.appendChild(button);
      setExerciseExpanded(card, expandedExercises.has(exerciseKey(card)));
    } else refreshExerciseSummary(card);
  });
  const markCurrent = (card, latest) => {
    if (!card) return;
    const index = latest.indexOf(card);
    logger.dataset.carouselExerciseIndex = String(index);
    latest.forEach(item => item.classList.toggle('active-exercise-card', item === card));
    // Media preparation is read-only and asynchronous; no timer or workout
    // persistence is changed. Limit speculation to this exercise and the next.
    if (collapsible) document.dispatchEvent(new CustomEvent('levelup:prepare-form-guide', {
      detail: {logger, currentId:card.dataset.exerciseId, nextId:latest[index+1]?.dataset.exerciseId}
    }));
  };
  if (!cards.some(card => card.classList.contains('active-exercise-card'))) {
    const index = Number(logger.__levelUpSession?.currentExerciseIndex) || 0;
    markCurrent(cards.find(card => Number(card.dataset.exerciseIndex) === index) || cards[0], cards);
  }
  if (container.dataset.scrollExerciseBound !== 'true') {
    container.dataset.scrollExerciseBound = 'true';
    const focusCard = event => {
      const card = event.target.closest?.('.session-exercise-card');
      if (card) markCurrent(card, [...container.querySelectorAll('.session-exercise-card')]);
    };
    container.addEventListener('pointerdown', focusCard, true);
    container.addEventListener('focusin', focusCard);
    container.addEventListener('click', event => {
      const drop = event.target.closest?.('.drop-set-complete');
      if (drop) {
        const card = drop.closest('.session-exercise-card');
        const wasCompleted = drop.closest('.drop-set-row')?.classList.contains('completed');
        queueMicrotask(() => {
          if (!card?.isConnected) return;
          refreshExerciseSummary(card);
          if (!wasCompleted) logger.__levelUpAdvanceExercise?.(card);
        });
        return;
      }
      const header = event.target.closest?.('.compact-exercise-header, .cardio-session-action-header');
      const card = header?.closest('.session-exercise-card');
      if (!card?.querySelector('.logger-exercise-collapse-toggle')) return;
      if (event.target.closest('button,input,select,textarea,a,[role="dialog"],.exercise-timer-popover,.exercise-options-popover') && !event.target.closest('.logger-exercise-collapse-toggle')) return;
      // Tapping the title or the explicit toggle expands/collapses; the image
      // remains a separate, independently clickable form guide.
      logger.__levelUpCancelSetScrollRestore?.();
      markCurrent(card, [...container.querySelectorAll('.session-exercise-card')]);
      setExerciseExpanded(card, card.dataset.exerciseCollapsed === 'true');
    });
  }
  logger.__levelUpRefreshExercise = card => refreshExerciseSummary(card);
  logger.__levelUpShowExercise = requestedIndex => {
    const latest = [...container.querySelectorAll('.session-exercise-card')];
    const index = Math.max(0, Math.min(Number(requestedIndex) || 0, latest.length - 1));
    const target = latest[index];
    if (!target) return;
    logger.__levelUpCancelSetScrollRestore?.();
    if (target.querySelector('.logger-exercise-collapse-toggle')) setExerciseExpanded(target, true);
    markCurrent(target, latest);
    const mode = logger.closest('#levelup-workout-mode');
    const header = logger.querySelector('.logger-compact-workout-header');
    if (mode) {
      const offset = header?.getBoundingClientRect().height || 0;
      mode.scrollTop += target.getBoundingClientRect().top - mode.getBoundingClientRect().top - offset - 12;
    } else target.scrollIntoView({ block: 'start', behavior: 'auto' });
    target.querySelector('.logger-exercise-collapse-toggle')?.focus({preventScroll:true});
    logger.dispatchEvent(new CustomEvent('levelup:exercise-changed'));
  };
  logger.__levelUpAdvanceExercise = card => {
    refreshExerciseSummary(card);
    if (!collapsible || !card.querySelector('.logger-exercise-collapse-toggle') || !hasFinishedExercise(card)) return;
    const latest = [...container.querySelectorAll('.session-exercise-card')];
    const index = latest.indexOf(card);
    const nextIndex = latest.findIndex((item, i) => i > index && !hasFinishedExercise(item));
    if (nextIndex < 0) return; // Leave the final exercise open for review.
    logger.__levelUpCancelSetScrollRestore?.();
    setExerciseExpanded(card, false);
    logger.__levelUpShowExercise(nextIndex);
  };
}

function createEffortGuide() {
  const root = document.createElement('div');
  root.className = 'exercise-effort-guide';
  root.innerHTML = `
    <button class="effort-guide-toggle" type="button" aria-expanded="false">
      <span><strong>Target effort: 1–3 reps in reserve</strong><small>How to choose your working weight</small></span>
      <span aria-hidden="true">⌄</span>
    </button>
    <div class="effort-guide-panel" hidden>
      <p>Choose a load or variation that lets you finish the target rep range with consistent technique and about 1–3 good repetitions still possible.</p>
      <div class="effort-guide-scale">
        <span><strong>4+</strong> Consider slightly more resistance</span>
        <span><strong>1–3</strong> Target effort for most working sets</span>
        <span><strong>0</strong> Technical failure; not routinely required</span>
      </div>
      <p class="effort-guide-safety">Stop when another repetition would require substantially changing technique. Use appropriate supervision or safety equipment where a failed repetition could be unsafe.</p>
    </div>
    <div class="effort-rir-check" hidden>
      <strong>How many good repetitions did you have left?</strong>
      <div class="effort-rir-options" role="group" aria-label="Repetitions remaining">
        <button type="button" data-rir="0">0</button>
        <button type="button" data-rir="1">1</button>
        <button type="button" data-rir="2">2</button>
        <button type="button" data-rir="3">3</button>
        <button type="button" data-rir="4">4+</button>
        <button type="button" data-rir="unknown">Not sure</button>
      </div>
      <p class="effort-rir-feedback" aria-live="polite"></p>
    </div>
  `;

  const toggle = root.querySelector('.effort-guide-toggle');
  const panel = root.querySelector('.effort-guide-panel');
  const check = root.querySelector('.effort-rir-check');
  const feedback = root.querySelector('.effort-rir-feedback');

  toggle?.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    toggle.setAttribute('aria-expanded', String(opening));
  });

  root.querySelector('.effort-rir-options')?.addEventListener('click', event => {
    const button = event.target.closest('button[data-rir]');
    if (!button || !feedback) return;
    root.querySelectorAll('.effort-rir-options button').forEach(option => {
      option.classList.toggle('selected', option === button);
    });

    const value = button.dataset.rir;
    feedback.textContent = value === '0'
      ? 'You reached technical failure. Consider leaving 1–3 repetitions on the next set.'
      : value === '1' || value === '2' || value === '3'
        ? 'Target effort reached.'
          : value === '4'
            ? 'This was below the target effort. Consider a small resistance increase when appropriate.'
            : 'That is okay. Estimating repetitions remaining becomes easier with practice.';
  });

  return {
    root,
    showFinalSetCheck() {
      if (check) check.hidden = false;
    }
  };
}

function enhanceEffortGuide(card) {
  if (!card || card.dataset.effortGuideEnhanced === 'true') return;
  card.dataset.effortGuideEnhanced = 'true';

  const target = card.querySelector('.session-target');
  const header = card.querySelector('.compact-exercise-header') || card.querySelector('h4');
  if (!target && !header) return;

  const effortGuide = createEffortGuide();
  if (target) target.insertAdjacentElement('afterend', effortGuide.root);
  else header.insertAdjacentElement('afterend', effortGuide.root);

  card.addEventListener('click', event => {
    const complete = event.target.closest('.complete-set-btn');
    if (!complete) return;
    const row = complete.closest('.session-set-row');
    if (!row) return;

    setTimeout(() => {
      const setRows = [...card.querySelectorAll('.session-set-row')];
      if (row.classList.contains('completed') && row === setRows.at(-1)) {
        effortGuide.showFinalSetCheck();
      }
    }, 0);
  });
}

function enhanceLoggerFormGuides(logger) {
  logger
    .querySelectorAll('.session-exercise-card:not([data-logger-form-guide-enhanced="true"])')
    .forEach(card => {
      card.dataset.loggerFormGuideEnhanced = 'true';

      const exerciseIndex = Number(card.dataset.exerciseIndex);
      const exerciseId = card.dataset.exerciseId || `exercise-${exerciseIndex}`;
      const heading = card.querySelector('h4');
      const exercise = getExerciseById(exerciseId);
      if (!heading || !exercise) return;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'logger-form-guide-btn logger-guide-thumbnail';
      button.innerHTML = exerciseThumbnail(exercise);
      button.title = 'Open form guide';
      button.setAttribute('aria-label', `Open form guide for ${getExerciseById(exerciseId)?.name || 'exercise'}`);

      button.addEventListener('click', () => {
        document.dispatchEvent(
          new CustomEvent('levelup:open-exercise-guide', {
            detail: {
              exerciseId,
              sourceSelector: '#workout-session-logger',
              backLabel: '← Workout',
              focusGuideStart: true
            }
          })
        );
      });

      // The heading is moved into the compact title later in this render.
      heading.insertAdjacentElement('beforebegin', button);
    });
}

function enhanceLogger(logger) {
  if (!logger) return;

  enhanceLoggerFormGuides(logger);

  logger.querySelectorAll(
    '.session-exercise-card[data-tracking-type="reps"]:not([data-effort-guide-enhanced="true"])'
  ).forEach(enhanceEffortGuide);

  const initialEnhancement = logger.dataset.compactEnhanced !== 'true';
  const unenhancedCards = logger.querySelectorAll(
    '.session-exercise-card[data-tracking-type]:not([data-tracking-type="notes"]):not([data-compact-card-enhanced="true"])'
  );

  if (!initialEnhancement && !unenhancedCards.length) {
    setupExerciseList(logger);
    renderProgressionPrompts(logger, {initialOnly:true});
    return;
  }

  if (initialEnhancement) {
    logger.dataset.compactEnhanced = 'true';
    logger.classList.add('compact-workout-logger');
    logger.addEventListener('pointerdown', unlockAlarmAudio, { once: true });
    logger.querySelector('.rest-timer-panel')?.remove();
    ensureHiddenRestSelect(logger);
  }

  unenhancedCards.forEach(card => {
    card.dataset.compactCardEnhanced = 'true';
    const exerciseIndex = Number(card.dataset.exerciseIndex);
    const exerciseId = card.dataset.exerciseId || `exercise-${exerciseIndex}`;
    const heading = card.querySelector('h4');
    if (!heading) return;

    const header = document.createElement('div');
    header.className = 'compact-exercise-header';
    heading.parentNode.insertBefore(header, heading);
    header.appendChild(heading);

    const headerActions = document.createElement('div');
    headerActions.className = 'compact-exercise-actions';

    const warmupButton = document.createElement('button');
    warmupButton.type = 'button';
    warmupButton.className = 'exercise-warmup-btn';
    warmupButton.textContent = 'Warm-up';
    warmupButton.setAttribute('aria-label', 'Show optional warm-up suggestions');
    warmupButton.setAttribute('aria-expanded', 'false');

    const equipment = String(getExerciseById(exerciseId)?.equipment || '').toLowerCase();
    const isBodyweightOnly = equipment === 'bodyweight';
    if (!isBodyweightOnly) headerActions.appendChild(warmupButton);

    const menuButton = document.createElement('button');
    menuButton.type = 'button';
    menuButton.className = 'exercise-timer-btn';
    menuButton.setAttribute('aria-label', 'Rest timer settings');
    menuButton.setAttribute('aria-haspopup', 'dialog');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.innerHTML = `
      <svg class="exercise-alarm-clock-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="13" r="7"></circle>
        <path d="M12 9v4l2.6 1.6M7 3.8 4.6 6.2M17 3.8l2.4 2.4M8.5 20l-1.2 1.5M15.5 20l1.2 1.5M9 3h6"></path>
      </svg>`;
    headerActions.appendChild(menuButton);
    header.appendChild(headerActions);

    const warmupPanel = document.createElement('div');
    warmupPanel.className = 'exercise-warmup-panel';
    warmupPanel.hidden = true;
    header.insertAdjacentElement('afterend', warmupPanel);

    warmupButton.addEventListener('click', () => {
      const opening = warmupPanel.hidden;
      warmupPanel.hidden = !opening;
      warmupButton.setAttribute('aria-expanded', String(opening));
      if (!opening) return;
      if (card.dataset.exerciseCollapsed === 'true') setExerciseExpanded(card, true);

      const exerciseType = getExerciseById(exerciseId)?.type === 'isolation'
        ? 'isolation'
        : 'compound';
      const working = getWarmupWorkingLoad(exerciseId, exerciseIndex);
      renderWarmupCalculator(
        warmupPanel,
        working?.load || null,
        exerciseType,
        working?.source || ''
      );
    });

    const settings = getTimerSettings();
    const current = effectiveRestSetting(exerciseId, getActive());

    const menu = document.createElement('div');
    menu.className = 'exercise-timer-popover';
    menu.hidden = true;
    menu.innerHTML = `
      <div class="exercise-option-row">
        <span>Rest timer</span>
        <label class="compact-switch">
          <input type="checkbox" class="exercise-timer-enabled" ${current.enabled ? 'checked' : ''}>
          <span></span>
        </label>
      </div>
      <label class="exercise-duration-row">
        <span>Rest period</span>
        <select class="exercise-rest-duration" aria-label="Suggested rest period">
          ${restOptions(current.seconds)}
        </select>
      </label>
    `;
    header.appendChild(menu);

    menuButton.addEventListener('click', event => {
      unlockAlarmAudio();
      event.stopPropagation();
      logger.querySelectorAll('.exercise-timer-popover, .exercise-options-popover').forEach(other => {
        if (other !== menu) other.hidden = true;
      });
      menu.hidden = !menu.hidden;
      menuButton.setAttribute('aria-expanded', String(!menu.hidden));
    });

    const timerToggle = menu.querySelector('.exercise-timer-enabled');
    const timerDuration = menu.querySelector('.exercise-rest-duration');
    const persistSetting = () => {
      const all = getTimerSettings();
      all[exerciseId] = {
        enabled: Boolean(timerToggle?.checked),
        seconds: Number(timerDuration?.value) || 120
      };
      saveTimerSettings(all);
      const active = JSON.parse(localStorage.getItem('level_up_active_workout') || 'null');
      if (active?.status === 'in_progress') {
        const planned = active.planSnapshot?.days?.[active.trainingDayIndex || 0]?.exercises?.[Number(card.dataset.exerciseIndex)];
        if (planned) { planned.restSetting = {...all[exerciseId]}; localStorage.setItem('level_up_active_workout', JSON.stringify(active)); }
      }
      updateAddSetLabel(card, exerciseId);
    };
    timerToggle?.addEventListener('change', persistSetting);
    timerDuration?.addEventListener('change', persistSetting);

    const target = card.querySelector('.session-target');
    target?.classList.add('compact-target');
    card.querySelector('.previous-performance')?.remove();

    const progressionPrompt = card.querySelector('.progression-prompt') || document.createElement('div');
    progressionPrompt.className = 'progression-prompt';
    if (!progressionPrompt.isConnected) {
      progressionPrompt.hidden = true;
      if (target) target.insertAdjacentElement('afterend', progressionPrompt);
      else header.insertAdjacentElement('afterend', progressionPrompt);
    }

    const setHeader = card.querySelector('.session-set-header');
    if (setHeader) {
      setHeader.innerHTML = `<span>${logger.dataset.trainingContext === 'circuit' ? 'Round' : 'Set'}</span><span>Previous</span><span>lbs</span><span>${card.dataset.trackingType === "duration" ? "Time (sec)" : "Reps"}</span><span>✓</span><span aria-label="Remove set">−</span>`;
    }

    [...card.querySelectorAll('.session-set-row')].forEach(row => {
      const setIndex = Number(row.dataset.setIndex);
      const complete = row.querySelector('.complete-set-btn');
      if (complete) {
        complete.textContent = '✓';
        complete.setAttribute('aria-label', `Complete set ${setIndex + 1}`);

        complete.addEventListener('pointerdown', () => {
          if (logger.dataset.editingSessionId) return;
          unlockAlarmAudio();
          applyExerciseTimerToCore(logger, exerciseId);
        }, true);

        complete.addEventListener('click', () => {
          setTimeout(() => {
            const setting = effectiveRestSetting(exerciseId, getActive());
            const active = getActive();
            if (!active) return;
            active.currentExerciseIndex = exerciseIndex;
            active.currentSetIndex = setIndex;
            if (!setting.enabled && row.classList.contains('completed')) {
              active.restTimer = null;
              saveActive(active);
            }
          }, 0);
        });
      }

      const removeSet = document.createElement('button');
      removeSet.type = 'button';
      removeSet.className = 'logger-remove-set-btn';
      removeSet.textContent = '−';
      removeSet.disabled = card.querySelectorAll('.session-set-row').length <= 1;
      removeSet.setAttribute('aria-label', `Remove set ${setIndex + 1}`);
      removeSet.addEventListener('click', () => {
        if (logger.dataset.editingSessionId) {
          logger.__levelUpEditApi?.removeSet(exerciseIndex, setIndex);
        } else {
          const active = getActive();
          const set = active?.exercises?.[exerciseIndex]?.sets?.[setIndex];
          if (!active || !set) return;
          if (setHasRecordedData(set) && !window.confirm(`Remove set ${setIndex + 1} and its recorded data?`)) return;
          if (!removeWorkoutSet(active, exerciseIndex, setIndex)) return;
          saveActive(active);
          openActiveWorkout();
        }
      });
      row.appendChild(removeSet);

    });

    const addSet = document.createElement('button');
    addSet.type = 'button';
    addSet.className = 'compact-add-set-btn';
    card.appendChild(addSet);
    updateAddSetLabel(card, exerciseId);
    addSet.addEventListener('click', () => {
      if (logger.dataset.editingSessionId) {
        logger.__levelUpEditApi?.addSet(exerciseIndex);
      } else {
        const active = getActive();
        const state = active?.exercises?.[exerciseIndex];
        if (!state || !Array.isArray(state.sets)) return;
        state.sets.push({ weight: null, reps: null, durationSeconds: null, loadMode: state.loadMode, rir: null, completed: false });
        const planned = active.planSnapshot?.days?.[active.trainingDayIndex]?.exercises?.[exerciseIndex];
        if (planned) planned.sets = state.sets.length;
        saveActive(active);
        openActiveWorkout();
      }
    });
  });

  if (initialEnhancement) {
    logger.addEventListener('click', event => {
      if (!event.target.closest('.exercise-timer-btn, .exercise-timer-popover, .exercise-more-btn, .exercise-options-popover')) {
        logger.querySelectorAll('.exercise-timer-popover, .exercise-options-popover').forEach(menu => menu.hidden = true);
        logger.querySelectorAll('.exercise-timer-btn, .exercise-more-btn').forEach(button => button.setAttribute('aria-expanded', 'false'));
      }
    });
  }

  setupExerciseList(logger);
  renderProgressionPrompts(logger, {initialOnly:true});
}

function updateAddSetLabel(card, exerciseId) {
  const button = card.querySelector('.compact-add-set-btn');
  if (!button) return;
  button.textContent = '+ Add Set';
}

function scanForLogger() {
  const logger = document.getElementById('workout-session-logger');
  if (logger) enhanceLogger(logger);
}

observer = new MutationObserver(mutations => {
  const needsScan = mutations.some(mutation =>
    [...mutation.addedNodes].some(node =>
      node.nodeType === 1 && (
        node.id === 'workout-session-logger' ||
        node.matches?.('.session-exercise-card') ||
        node.querySelector?.('#workout-session-logger, .session-exercise-card')
      )
    )
  );
  if (needsScan) scanForLogger();
});
observer.observe(document.body, { childList: true, subtree: true });

scanForLogger();

