// Stable, plan-scoped identity. Old snapshots keep their original positional ID;
// new days never reuse a deleted day's ID. No historical sessions are rewritten.
export const dayIdentity = (day, index) => day?.routineDayId || (day ? 'legacy-day-' + index : null);
export function sessionDayIdentity(session) {
    if (session?.trainingDayIndex == null) return null;
    const index = Number(session.trainingDayIndex);
    if (!Number.isInteger(index) || index < 0) return null;
    return session.trainingDayId || session.planSnapshot?.days?.[index]?.routineDayId || 'legacy-day-' + index;
}
export function sessionMatchesRoutineDay(session, plan, index) {
    return String(session?.planId) === String(plan?.id) && sessionDayIdentity(session) === dayIdentity(plan?.days?.[index], index) && Boolean(plan?.days?.[index]);
}
export function routineDayIndexForSession(plan, session) {
    return (plan?.days || []).findIndex((day,index) => sessionMatchesRoutineDay(session,plan,index));
}
let serial = 0;
export function newRoutineDayId() {
    return 'day-' + (globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + '-' + (++serial) + '-' + Math.random().toString(36).slice(2)));
}
export function ensureRoutineDayIds(plan) {
    const seen = new Set();
    (plan?.days || []).forEach((day,index) => {
        let id = dayIdentity(day,index);
        if (seen.has(id)) id = newRoutineDayId();
        day.routineDayId = id;
        seen.add(id);
    });
    return plan;
}
export function removeRoutineDay(plan,index) {
    if (!Number.isInteger(index) || !plan?.days?.[index] || plan.days.length <= 1) return null;
    ensureRoutineDayIds(plan);
    return {day:plan.days.splice(index,1)[0],index};
}
export function restoreRoutineDay(plan,removed) {
    if (!removed?.day || !Array.isArray(plan?.days) || plan.days.some(day => day.routineDayId === removed.day.routineDayId)) return -1;
    const index = Math.max(0,Math.min(removed.index,plan.days.length));
    plan.days.splice(index,0,removed.day);
    return index;
}
// Schedule storage uses indices. Remap through identities before committing
// an edit, including explicitly scheduled days belonging to any routine.
export function remapRoutineSchedule(schedule,before,after) {
    if (!schedule || !before?.id || String(before.id) !== String(after?.id)) return schedule;
    const indices = new Map((after.days || []).map((day,index)=>[dayIdentity(day,index),index]));
    const remap = index => index == null ? null : indices.get(dayIdentity(before.days?.[Number(index)],Number(index))) ?? null;
    if ((before.days || []).every((day,index)=>remap(index)===index)) return schedule;
    const samePlan = id => String(id) === String(before.id);
    let changed = false;
    const next = {...schedule};
    if (samePlan(schedule.planId)) {
        next.weekly = {...schedule.weekly};
        for (const [weekday,index] of Object.entries(next.weekly)) {
            if (index == null) continue;
            const value = remap(index);
            if (value !== Number(index)) {next.weekly[weekday] = value;changed = true;}
        }
        // Don't let onboarding auto-recreate a removed appointment.
        if (changed && next.source === 'onboarding') next.source = 'manual';
    }
    next.exceptions = {...schedule.exceptions};
    for (const [date,event] of Object.entries(next.exceptions)) {
        if (!event || event.dayIndex == null || !samePlan(event.planId ?? schedule.planId)) continue;
        const value = remap(event.dayIndex);
        if (value === Number(event.dayIndex)) continue;
        // A tombstone suppresses the weekly schedule on this date.
        next.exceptions[date] = value == null ? {...event,status:'cleared',dayIndex:null} : {...event,dayIndex:value};
        changed = true;
    }
    return changed ? next : schedule;
}
