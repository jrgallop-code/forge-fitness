import { exerciseContext, eligibleStrengthSet } from "./strength-context.js";
import { isProgressiveOverloadEnabled, PROGRESSIVE_OVERLOAD_KEY, PROGRESSIVE_OVERLOAD_EVENT } from "../core/progressive-overload-preferences.js?v=progressive-overload-toggle-1";
import { resumeProgressionHistory } from "./workout-resume.js?v=resume-workout-1";
import './exercise-library-expansion.js?v=exercise-library-expansion-1';
import { getExerciseById } from './exercise-library.js?v=exercise-library-catalogue-2';
import { buildBodyweightProgression, isBodyweightEquipment, isWeightedBodyweightEquipment } from './bodyweight-progression.js?v=bodyweight-progression-1';
import {
  UNIT_KINDS,
  canonicalInputValue,
  formatMass as formatUnitMass,
  setCanonicalUnitPlaceholder
} from '../core/unit-system.js?v=granular-units-1';

const ACTIVE_WORKOUT_STORAGE_KEY = 'level_up_active_workout';
const SESSION_STORAGE_KEY = 'forge_workout_sessions';

const jsonCache = new Map();
function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key) || 'null';
    const cached = jsonCache.get(key);
    if(cached?.raw===raw)return cached.value??fallback;
    const value=JSON.parse(raw);jsonCache.set(key,{raw,value});
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function getRepRange(repTarget) {
  const values = String(repTarget || '')
    .match(/\d+(?:\.\d+)?/g)
    ?.map(Number)
    .filter(Number.isFinite) || [];
  if (!values.length) return null;
  return { lower: Math.min(...values), upper: Math.max(...values) };
}

function formatLoad(value) {
  const number = Number(value);
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}

function getPracticalIncrement(exerciseId) {
  const exercise = getExerciseById(exerciseId);
  const equipment = String(exercise?.equipment || '').toLowerCase();
  if (equipment.includes('dumbbell')) return 5;
  if (equipment.includes('barbell')) return 5;
  if (equipment.includes('cable')) return 2.5;
  if (equipment.includes('machine')) return 5;
  return 5;
}

function getSuggestedProgressionLoad(currentWeight, exerciseId) {
  const current = Number(currentWeight);
  if (!Number.isFinite(current) || current <= 0) return null;
  const increment = getPracticalIncrement(exerciseId);
  const maximumSteps = Math.max(1, Math.floor((current * 0.11 + 1e-9) / increment));
  const suggestedSteps = Math.round((1 + maximumSteps) / 2);
  return Number((current + suggestedSteps * increment).toFixed(1));
}

function getRecommendedReducedLoad(currentWeight, exerciseId) {
  const current = Number(currentWeight);
  if (!Number.isFinite(current) || current <= 0) return null;
  const decrement = getPracticalIncrement(exerciseId);
  const suggestedLoad = Math.max(0, Number((current - decrement).toFixed(1)));
  if (suggestedLoad >= current) return null;
  return { decrement, suggestedLoad };
}

function compareSessionsNewest(a, b) {
  return String(b?.completedAt || b?.updatedAt || b?.date || '')
    .localeCompare(String(a?.completedAt || a?.updatedAt || a?.date || ''));
}

function hasRecordedSetData(set) {
  return set && (Number(set.durationSeconds) > 0 || set.weight !== null && set.weight !== '' && set.weight !== undefined ||
    set.reps !== null && set.reps !== '' && set.reps !== undefined);
}

function getPreferredRecordedSets(performance) {
  const recorded = Array.isArray(performance?.sets)
    ? performance.sets.filter(set => hasRecordedSetData(set) && eligibleStrengthSet(set))
    : [];
  const completed = recorded.filter(set => set?.completed);
  return completed.length ? completed : recorded;
}

function hasValidPerformance(performance) {
  if (!performance) return false;
  if (getPreferredRecordedSets(performance).length) return true;
  return Number(performance.durationMinutes) > 0 ||
    Boolean(String(performance.distance || '').trim()) ||
    Boolean(String(performance.notes || '').trim());
}

function findExercisePerformance(session, exerciseId, equipmentProfileId = 'default') {
  const direct = (session?.exercises || []).find(item =>
    item?.exerciseId === exerciseId &&
    (item?.equipmentProfileId || 'default') === equipmentProfileId
  );
  if (direct) return direct;
  const planned = session?.planSnapshot?.days?.[session?.trainingDayIndex]?.exercises || [];
  const index = planned.findIndex(item => item?.id === exerciseId);
  const fallback = index >= 0 ? session?.exercises?.[index] || null : null;
  return fallback && (fallback.equipmentProfileId || 'default') === equipmentProfileId
    ? fallback
    : null;
}

function prepareHistory(excludedSessionId) {
  const active = readJson(ACTIVE_WORKOUT_STORAGE_KEY, null);
  const sessions = resumeProgressionHistory(readJson(SESSION_STORAGE_KEY, []), active);
  return { active, ordered: Array.isArray(sessions) ? [...sessions].filter(item => item?.id !== excludedSessionId && item?.adaptiveGuidance?.isDeload !== true).sort(compareSessionsNewest) : [] };
}

function findPreviousPerformance(exerciseId, equipmentProfileId = 'default', excludedSessionId = null, history = prepareHistory(excludedSessionId)) {
  const { active, ordered } = history;
  const current = active?.exercises?.find(item => item.exerciseId === exerciseId && (item.equipmentProfileId || 'default') === equipmentProfileId);
  for (const session of ordered) {
    const performance = findExercisePerformance(session, exerciseId, equipmentProfileId);
    if (current && exerciseContext(active, current) !== exerciseContext(session, performance)) continue;
    if (hasValidPerformance(performance)) return { session, performance };
  }
  return null;
}

function formatPreviousSet(set) {
  if (set?.durationSeconds != null) return `${Number(set.weight) > 0 ? formatLoad(Number(set.weight)) + " added" : "Bodyweight"} · ${set.durationSeconds} sec`;
  if (!set) return "Hasn't started";
  const weight = set.weight === null || set.weight === undefined || set.weight === ''
    ? '—'
    : formatUnitMass(set.weight, 1, UNIT_KINDS.LIFTING_WEIGHT);
  return `${weight} × ${set.reps ?? '—'}`;
}

function formatPreviousSummary(performance) {
  const sets = getPreferredRecordedSets(performance);
  return sets.length ? sets.map(formatPreviousSet).join(' • ') : 'No previous performance recorded.';
}

function formatCardioPrevious(performance) {
  if (!performance) return "Hasn't started";
  const details = [];
  if (Number(performance.durationMinutes) > 0) details.push(`${performance.durationMinutes} min`);
  if (String(performance.distance || '').trim()) details.push(String(performance.distance).trim());
  if (String(performance.notes || '').trim()) details.push(String(performance.notes).trim());
  return details.length ? details.join(' • ') : 'No previous details recorded.';
}

function syncPreviousDisplay(card, source) {
  const performance = source?.performance || null;
  const summary = card.querySelector('.previous-performance span');
  if (card.dataset.trackingType === 'notes') {
    if (summary) summary.textContent = performance ? formatCardioPrevious(performance) : "Hasn't started";
    return;
  }
  const sets = performance ? getPreferredRecordedSets(performance) : [];
  if (summary) summary.textContent = performance ? formatPreviousSummary(performance) : 'No previous performance recorded.';
  card.querySelectorAll('.session-set-row').forEach((row, index) => {
    const previousSet = sets[index];
    const value = row.querySelector('.previous-set-value');
    if (value) { const text = formatPreviousSet(previousSet); if (value.textContent !== text) value.textContent = text; }
    const weight = row.querySelector('.session-weight');
    const reps = row.querySelector('.session-reps');
    if (weight) setCanonicalUnitPlaceholder(weight, row.dataset?.routineTargetWeight || previousSet?.weight || 'Weight');
    if (reps) reps.placeholder = row.dataset?.routineTargetReps || previousSet?.reps || 'Reps';
  });
}

function applyProgressionPlaceholders(card, suggestedLoad, minimumReps) {
  if (!Number.isFinite(suggestedLoad) || !Number.isFinite(minimumReps)) return;
  card.querySelectorAll('.session-set-row').forEach(row => {
    const weight = row.querySelector('.session-weight');
    const reps = row.querySelector('.session-reps');
    if (weight && !weight.value) setCanonicalUnitPlaceholder(weight, suggestedLoad);
    if (reps && !reps.value) reps.placeholder = formatLoad(minimumReps);
  });
}

export function getMixedWeightProgression(sets, repRange) {
  const heaviest = Math.max(...sets.map(set => Number(set.weight) || 0));
  const heavierInRange = sets.some(set => Number(set.weight) === heaviest && Number(set.reps) >= repRange.lower);
  if (!heavierInRange || !sets.some(set => Number(set.weight) > 0 && Number(set.weight) < heaviest && Number(set.reps) >= repRange.upper)) return null;
  return sets.map(set => Number(set.weight) > 0 && Number(set.weight) < heaviest && Number(set.reps) >= repRange.upper
    ? { weight: heaviest, reps: repRange.lower, increased: true }
    : { weight: Number(set.weight), reps: Math.min(repRange.upper, Math.max(repRange.lower, Number(set.reps) + 1)), increased: false });
}

function getPerSetRepGoals(card, completedSets, repRange) {
  const rowCount = card.querySelectorAll('.session-set-row').length;
  return Array.from({ length: rowCount }, (_, index) => {
    const previousReps = Number(completedSets[index]?.reps);
    if (!Number.isFinite(previousReps) || previousReps <= 0) return repRange.lower;
    return Math.min(repRange.upper, Math.max(repRange.lower, previousReps + 1));
  });
}

function applyRepGoalPlaceholders(card, goals, suggestedWeight = null) {
  card.querySelectorAll('.session-set-row').forEach((row, index) => {
    const weight = row.querySelector('.session-weight');
    const reps = row.querySelector('.session-reps');
    if (weight && !weight.value && Number.isFinite(suggestedWeight)) {
      setCanonicalUnitPlaceholder(weight, suggestedWeight);
    }
    if (reps && !reps.value && Number.isFinite(goals[index])) {
      reps.placeholder = formatLoad(goals[index]);
    }
  });
}

function getBodyweightAddedLoad(completedSets) {
  const loads = completedSets
    .map(set => Number(set?.weight))
    .filter(value => Number.isFinite(value) && value > 0);
  return loads.length ? Math.max(...loads) : 0;
}

function formatAddedLoadRange(progression, currentAddedWeight) {
  const range = progression.minimumAddedLoad === progression.maximumAddedLoad
    ? `${formatLoad(progression.minimumAddedLoad)} lb`
    : `${formatLoad(progression.minimumAddedLoad)}–${formatLoad(progression.maximumAddedLoad)} lb`;
  return currentAddedWeight > 0
    ? `increase the added weight to <b>${range}</b>`
    : `add <b>${range}</b>`;
}

function renderBodyweightTopRangePrompt(card, prompt, completedSets, repRange, source, exerciseId, tracksAddedWeight) {
  const currentAddedWeight = tracksAddedWeight ? getBodyweightAddedLoad(completedSets) : 0;
  const progression = buildBodyweightProgression({
    completedReps: completedSets.map(set => set.reps),
    lower: repRange.lower,
    upper: repRange.upper,
    currentAddedWeight
  });
  if (!progression?.allAtTop) return false;

  const recordedRir = completedSets
    .map((set, index) => ({ raw: set.rir, value: Number(set.rir), index }))
    .filter(item => item.raw !== null && item.raw !== '' && item.raw !== undefined && Number.isFinite(item.value) && item.value >= 0);
  const zeroRirSets = recordedRir.filter(item => item.value === 0);
  if (zeroRirSets.length > 1) {
    applyRepGoalPlaceholders(card, completedSets.map(set => Number(set.reps)), currentAddedWeight || null);
    prompt.classList.add('progression-prompt-down');
    setPromptMarkup(prompt, `
      <span class="progression-arrow">↺</span>
      <div>
        <strong>Repeat this progression</strong>
        <p>Multiple sets reached <b>0 RIR</b>.</p>
        <small>Keep the same reps and resistance while aiming for 1–3 good reps in reserve.</small>
      </div>
    `);
    showPrompt(prompt, source, exerciseId);
    return true;
  }

  const finalSetAtFailure = zeroRirSets.length === 1 && zeroRirSets[0].index === completedSets.length - 1;
  const loadRepRange = progression.loadRepMinimum === progression.loadRepMaximum
    ? `${formatLoad(progression.loadRepMinimum)}`
    : `${formatLoad(progression.loadRepMinimum)}–${formatLoad(progression.loadRepMaximum)}`;
  const currentLoadCopy = currentAddedWeight > 0
    ? `keep <b>${formatLoad(currentAddedWeight)} lb added</b>`
    : 'keep using <b>bodyweight</b>';

  applyRepGoalPlaceholders(card, progression.repGoals, currentAddedWeight || null);
  prompt.classList.remove('progression-prompt-down');
  setPromptMarkup(prompt, `
    <span class="progression-arrow">↑</span>
    <div>
      <strong>${finalSetAtFailure ? 'Progress available' : 'Choose your bodyweight progression'}</strong>
      ${finalSetAtFailure ? '<p>Final set reached <b>0 RIR</b>, so use the more conservative option.</p>' : ''}
      <p>Every working set reached at least ${formatLoad(repRange.upper)} reps.</p>
      <p><b>Add resistance:</b> ${formatAddedLoadRange(progression, currentAddedWeight)} and aim for <b>${loadRepRange} reps per set</b>.</p>
      <p><b>Add reps:</b> ${currentLoadCopy} and aim for <b>${progression.repGoals.map(formatLoad).join(' / ')} reps</b>.</p>
      <small>Added resistance is optional. Gray rep values show the more-reps option.</small>
    </div>
  `);
  showPrompt(prompt, source, exerciseId);
  return true;
}

function ensurePrompt(card) {
  let prompt = card.querySelector('.progression-prompt');
  if (prompt) return prompt;
  prompt = document.createElement('div');
  prompt.className = 'progression-prompt';
  prompt.hidden = true;
  const target = card.querySelector('.session-target');
  if (target) target.insertAdjacentElement('afterend', prompt);
  else card.prepend(prompt);
  return prompt;
}

// Do not replace unchanged prompt nodes: repeated focus/set events otherwise
// invalidate the exercise layout and can make the scroll surface flash.
const promptMarkup = new WeakMap();
function setPromptMarkup(prompt, markup) {
  if (promptMarkup.get(prompt) === markup && (markup === '' || prompt.childElementCount)) return;
  if (markup === '' && !prompt.hasChildNodes()) { promptMarkup.set(prompt, markup); return; }
  prompt.innerHTML = markup;
  promptMarkup.set(prompt, markup);
}

function hidePrompt(prompt) {
  prompt.hidden = true;
  prompt.classList.remove('progression-prompt-down');
  setPromptMarkup(prompt, '');
}

function showPrompt(prompt, source, exerciseId) {
  prompt.hidden = false;
}

function getLiveCompletedSets(card) {
  return [...card.querySelectorAll('.session-set-row')]
    .filter(row => row.classList.contains('completed'))
    .map(row => ({
      weight: canonicalInputValue(row.querySelector('.session-weight')),
      reps: Number(row.querySelector('.session-reps')?.value)
    }))
    .filter(set => Number.isFinite(set.reps) && set.reps > 0);
}

export function getLiveSetTarget(sets, repRange) {
  const latest = sets.filter(set => Number.isFinite(set.weight) && set.weight > 0 &&
    Number.isFinite(set.reps) && set.reps > 0).at(-1);
  if (!latest) return null;
  return { weight: latest.weight, reps: Math.max(repRange.lower, Math.min(repRange.upper, latest.reps)),
    belowTarget: latest.reps < repRange.lower, atTop: latest.reps >= repRange.upper };
}

export function hasLiveLoadDeviation(actualWeight, prescribedWeight) {
  // Allow display rounding to the nearest 0.1 kg (stored loads are in lb).
  return Number.isFinite(actualWeight) && actualWeight > 0 &&
    (!Number.isFinite(prescribedWeight) || Math.abs(actualWeight - prescribedWeight) > 0.12);
}

function shouldUseLiveSetGuidance(card, source, repRange, exerciseId) {
  const sets = source ? getPreferredRecordedSets(source.performance)
    .filter(set => Number(set.reps) > 0 && Number(set.weight) > 0) : [];
  const failures = sets.filter(set => set.rir !== null && set.rir !== '' &&
    set.rir !== undefined && Number(set.rir) === 0).length;
  const allAtTop = sets.length >= 2 && sets.every(set => Number(set.reps) >= repRange.upper);
  const heaviest = sets.length ? Math.max(...sets.map(set => Number(set.weight))) : null;
  const increasedLoad = allAtTop && failures <= 1 ? getSuggestedProgressionLoad(heaviest, exerciseId) : null;
  const majorityBelow = sets.filter(set => Number(set.reps) < repRange.lower).length > sets.length / 2;
  const reducedLoad = !allAtTop && majorityBelow ? getRecommendedReducedLoad(heaviest, exerciseId)?.suggestedLoad : null;
  const rows = [...card.querySelectorAll('.session-set-row')];
  const latestIndex = rows.findLastIndex(row => row.classList.contains('completed') &&
    Number(row.querySelector('.session-reps')?.value) > 0 &&
    canonicalInputValue(row.querySelector('.session-weight')) > 0);
  if (latestIndex < 0) return false;
  const actual = canonicalInputValue(rows[latestIndex].querySelector('.session-weight'));
  const mixed = !allAtTop && !majorityBelow ? getMixedWeightProgression(sets, repRange) : null;
  const prescribed = increasedLoad ?? reducedLoad ?? mixed?.[latestIndex]?.weight ?? (allAtTop && failures > 1 ? heaviest : Number(sets[latestIndex]?.weight));
  return hasLiveLoadDeviation(actual, prescribed);
}

function renderLiveSetPrompt(card, prompt, repRange, exerciseId) {
  const target = getLiveSetTarget(getLiveCompletedSets(card), repRange);
  if (!target) return false;
  const remaining = [...card.querySelectorAll('.session-set-row')]
    .filter(row => !row.classList.contains('completed'));
  const reduction = target.belowTarget ? getRecommendedReducedLoad(target.weight, exerciseId) : null;
  const nextWeight = reduction?.suggestedLoad ?? target.weight;
  const load = formatUnitMass(nextWeight, 1, UNIT_KINDS.LIFTING_WEIGHT);
  remaining.forEach(row => {
    const weight = row.querySelector('.session-weight');
    const reps = row.querySelector('.session-reps');
    if (weight && !weight.value) setCanonicalUnitPlaceholder(weight, nextWeight);
    if (reps && !reps.value) reps.placeholder = String(target.reps);
  });
  prompt.classList.toggle('progression-prompt-down', target.belowTarget);
  setPromptMarkup(prompt, `
    <span class="progression-arrow">${target.belowTarget ? '↓' : '↺'}</span>
    <div>
      <strong>${remaining.length ? (target.belowTarget ? 'Consider a lighter load' : `Continue at ${load}`) : 'Working sets complete'}</strong>
      <p>${remaining.length ? `Aim for <b>${load} × ${target.reps} reps</b> next set.` : 'Your completed sets will guide your next workout.'}</p>
      <small>${target.belowTarget ? `Your latest set was below the ${repRange.lower}–${repRange.upper} rep target.` : target.atTop ? 'Top of the rep range reached. Keep this weight today; weight increases are assessed for your next workout.' : 'Repeat the weight and reps from your latest completed set.'}</small>
    </div>`);
  prompt.hidden = false;
  return true;
}

function renderLiveBelowTargetPrompt(card, prompt, repRange, exerciseId, source) {
  const completedSets = getLiveCompletedSets(card);
  if (completedSets.length < 2) return false;

  const belowTarget = completedSets.filter(set => set.reps < repRange.lower);
  if (belowTarget.length <= completedSets.length / 2) return false;

  const weightedSets = completedSets.filter(set => Number.isFinite(set.weight) && set.weight > 0);
  const currentWeight = weightedSets.length ? weightedSets[weightedSets.length - 1].weight : 0;
  const reduction = getRecommendedReducedLoad(currentWeight, exerciseId);
  if (!reduction) return false;

  prompt.classList.add('progression-prompt-down');
  setPromptMarkup(prompt, `
    <span class="progression-arrow">↓</span>
    <div>
      <strong>Consider a lighter load</strong>
      <p>Most completed sets are below your ${repRange.lower}–${repRange.upper} rep target.</p>
      <p><b>Try about ${formatLoad(reduction.suggestedLoad)} lb</b> for your remaining sets.</p>
      <small>Use the lighter load if it helps you get back into range.</small>
    </div>
  `);
  showPrompt(prompt, source, exerciseId);
  return true;
}

function renderCard(card, history) {
  const logger = card.closest('#workout-session-logger');
  if (!logger) return;
  if (logger.dataset.trainingContext === 'circuit') {
    const prompt = card.querySelector('.progression-prompt');
    if (prompt) hidePrompt(prompt);
    return;
  }
  const exerciseId = card.dataset.exerciseId;
  if (!exerciseId) return;
  const exercise = getExerciseById(exerciseId);
  const isBodyweight = isBodyweightEquipment(exercise?.equipment);
  const tracksAddedBodyweightLoad = isWeightedBodyweightEquipment(exercise?.equipment);
  const excludedSessionId = logger.dataset.editingSessionId || null;
  const equipmentProfileId = card.dataset.equipmentProfileId || 'default';
  const source = findPreviousPerformance(exerciseId, equipmentProfileId, excludedSessionId, history);
  syncPreviousDisplay(card, source);

  if (card.dataset.trackingType !== 'reps') return;
  const prompt = ensurePrompt(card);
  if (!isProgressiveOverloadEnabled() || excludedSessionId) {
    hidePrompt(prompt);
    return;
  }

  const active = history?.active ?? readJson(ACTIVE_WORKOUT_STORAGE_KEY, null);
  if (!active) {
    hidePrompt(prompt);
    return;
  }
  const exerciseIndex = Number(card.dataset.exerciseIndex);
  const planned = active?.planSnapshot?.days?.[active.trainingDayIndex]?.exercises?.[exerciseIndex];
  const repRange = getRepRange(planned?.reps);
  if (!repRange || repRange.lower === repRange.upper) {
    hidePrompt(prompt);
    return;
  }

  if (!isBodyweight && shouldUseLiveSetGuidance(card, source, repRange, exerciseId) &&
    renderLiveSetPrompt(card, prompt, repRange, exerciseId)) return;
  if (isBodyweight && renderLiveBelowTargetPrompt(card, prompt, repRange, exerciseId, source)) return;

  if (!source) {
    hidePrompt(prompt);
    return;
  }

  const state = source.performance;
  const completedSets = getPreferredRecordedSets(state)
    .filter(set => Number(set.reps) > 0 && (isBodyweight || Number(set.weight) > 0));
  if (!completedSets.length) {
    hidePrompt(prompt);
    return;
  }

  const allAtTop = completedSets.every(set => Number(set.reps) >= repRange.upper);
  const canIncrease = completedSets.length >= 2 && allAtTop;

  if (!canIncrease) {
    const belowTarget = completedSets.filter(set => Number(set.reps) < repRange.lower);
    const majorityBelow = belowTarget.length > completedSets.length / 2;
    if (!majorityBelow) {
      const bodyweightAddedLoad = tracksAddedBodyweightLoad ? getBodyweightAddedLoad(completedSets) : 0;
      const bodyweightProgression = isBodyweight
        ? buildBodyweightProgression({
            completedReps: completedSets.map(set => set.reps),
            lower: repRange.lower,
            upper: repRange.upper,
            currentAddedWeight: bodyweightAddedLoad
          })
        : null;
      const mixed = !isBodyweight ? getMixedWeightProgression(completedSets, repRange) : null;
      const goals = bodyweightProgression?.repGoals || getPerSetRepGoals(card, completedSets, repRange);
      if (mixed) mixed.forEach((target, index) => { goals[index] = target.reps; });
      const priorWeights = completedSets.map(set => Number(set.weight)).filter(weight => weight > 0);
      const sameWeight = priorWeights.length === completedSets.length && new Set(priorWeights).size === 1
        ? priorWeights[0]
        : null;
      const loadCopy = isBodyweight
        ? `${bodyweightAddedLoad > 0 ? `Keep <b>${formatLoad(bodyweightAddedLoad)} lb added</b>` : 'Keep using <b>bodyweight</b>'} and `
        : sameWeight
          ? `Keep <b>${formatLoad(sameWeight)} lb</b> and `
          : '';

      applyRepGoalPlaceholders(card, goals, sameWeight);
      if (mixed) card.querySelectorAll('.session-set-row').forEach((row, index) => {
        const input = row.querySelector('.session-weight');
        if (input && !input.value && mixed[index]) setCanonicalUnitPlaceholder(input, mixed[index].weight);
      });
      prompt.classList.remove('progression-prompt-down');
      setPromptMarkup(prompt, `
        <span class="progression-arrow">↑</span>
        <div>
          <strong>Build reps this session</strong>
          <p>${mixed ? `Aim for <b>${mixed.map(target => `${formatUnitMass(target.weight, 1, UNIT_KINDS.LIFTING_WEIGHT)} × ${target.reps}`).join(' / ')}</b>.` : `${loadCopy}aim for <b>${goals.map(formatLoad).join(' / ')} reps</b>.`}</p>
          <small>${mixed ? `Move lighter sets that reached the top of the range to your heavier working weight and restart at ${repRange.lower} reps.` : isBodyweight ? `Preserve reps already above ${formatLoad(repRange.upper)} and add one rep to sets still building.` : `Add one rep to each set, capped at ${formatLoad(repRange.upper)}.`} Gray field values show each set goal.</small>
        </div>
      `);
      showPrompt(prompt, source, exerciseId);
      return;
    }

    const weightedSets = completedSets.filter(set => Number(set.weight) > 0);
    const commonWeight = weightedSets.length
      ? weightedSets.map(set => Number(set.weight)).sort((a, b) => b - a)[0]
      : 0;
    const reduction = getRecommendedReducedLoad(commonWeight, exerciseId);
    if (!reduction) {
      hidePrompt(prompt);
      return;
    }

    applyProgressionPlaceholders(card, reduction.suggestedLoad, repRange.lower);
    prompt.classList.add('progression-prompt-down');
    setPromptMarkup(prompt, `
      <span class="progression-arrow">↓</span>
      <div>
        <strong>Use a lighter load this session</strong>
        <p>Most completed sets were below your ${repRange.lower}–${repRange.upper} rep target last workout.</p>
        <p><b>Try about ${formatLoad(reduction.suggestedLoad)} lb today.</b></p>
        <small>A slightly lighter load can help you get back into range.</small>
      </div>
    `);
    showPrompt(prompt, source, exerciseId);
    return;
  }

  if (isBodyweight && renderBodyweightTopRangePrompt(card, prompt, completedSets, repRange, source, exerciseId, tracksAddedBodyweightLoad)) return;

  const sourceSet = [...completedSets]
    .filter(set => Number(set.reps) >= repRange.upper && Number(set.weight) > 0)
    .sort((a, b) => Number(b.weight) - Number(a.weight))[0];
  if (!sourceSet) {
    hidePrompt(prompt);
    return;
  }

  const currentWeight = Number(sourceSet.weight);
  const suggestedLoad = getSuggestedProgressionLoad(currentWeight, exerciseId);
  if (suggestedLoad === null) {
    hidePrompt(prompt);
    return;
  }
  const recordedRir = completedSets
    .map((set, index) => ({ raw: set.rir, value: Number(set.rir), index }))
    .filter(item => item.raw !== null && item.raw !== '' && item.raw !== undefined && Number.isFinite(item.value) && item.value >= 0);
  const zeroRirSets = recordedRir.filter(item => item.value === 0);
  const multipleFailureSets = zeroRirSets.length > 1;
  const finalSetAtFailure = zeroRirSets.length === 1 && zeroRirSets[0].index === completedSets.length - 1;

  if (multipleFailureSets) {
    applyRepGoalPlaceholders(card, completedSets.map(set => Number(set.reps)), currentWeight);
    prompt.classList.add('progression-prompt-down');
    setPromptMarkup(prompt, `
      <span class="progression-arrow">↺</span>
      <div>
        <strong>Repeat this weight</strong>
        <p>Multiple sets reached <b>0 RIR</b>.</p>
        <small>Aim to keep 1–3 good reps in reserve.</small>
      </div>
    `);
    showPrompt(prompt, source, exerciseId);
    return;
  }
  const plannedSetCount = Array.isArray(state?.sets) ? state.sets.length : completedSets.length;
  const skippedSetCount = Math.max(0, plannedSetCount - completedSets.length);
  const completionSummary = skippedSetCount > 0
    ? `<b>${completedSets.length} of ${plannedSetCount}</b> working sets hit ${formatLoad(repRange.upper)} reps at <b>${formatLoad(currentWeight)} lb</b>.`
    : `All ${completedSets.length} working sets hit ${formatLoad(repRange.upper)} reps at <b>${formatLoad(currentWeight)} lb</b>.`;
  const skippedSetNote = skippedSetCount > 0
    ? `${skippedSetCount === 1 ? 'Remaining set counted' : 'Remaining sets counted'} as skipped. `
    : '';

  applyProgressionPlaceholders(card, suggestedLoad, repRange.lower);

  prompt.classList.remove('progression-prompt-down');
  setPromptMarkup(prompt, `
    <span class="progression-arrow">↑</span>
    <div>
      <strong>${finalSetAtFailure ? 'Progress available' : 'Increase weight this session'}</strong>
      ${finalSetAtFailure ? '<p>Final set reached <b>0 RIR</b>.</p>' : ''}
      <p>${completionSummary}</p>
      <p><b>Try ${formatUnitMass(suggestedLoad, 1, UNIT_KINDS.LIFTING_WEIGHT)} today.</b></p>
      <small>${skippedSetNote}Start at ${formatLoad(repRange.lower)} reps per set and build toward ${formatLoad(repRange.upper)} reps.</small>
    </div>
  `);
  showPrompt(prompt, source, exerciseId);
}

const initialized = new WeakSet();
const queued = new WeakMap();

// The full vertical workout is visible, so initialise every card before paint.
// One history sort per render; subsequent set actions refresh only that exercise.
export function renderProgressionPrompts(logger, { card = null, initialOnly = false } = {}) {
  if (!logger?.isConnected) return;
  const cards = (card ? [card] : [...logger.querySelectorAll('.session-exercise-card')])
    .filter(item => !initialOnly || !initialized.has(item));
  if (!cards.length) return;
  const history = prepareHistory(logger.dataset.editingSessionId || null);
  cards.forEach(item => { renderCard(item, history); initialized.add(item); });
}

function queueRefresh(logger, card = null) {
  if (!logger) return;
  const pending = queued.get(logger);
  if (pending) { if (!card) pending.all = true; else pending.cards.add(card); return; }
  const state = { all: !card, cards: new Set(card ? [card] : []) };
  queued.set(logger, state);
  queueMicrotask(() => {
    queued.delete(logger);
    if (!logger.isConnected) return;
    if (state.all) renderProgressionPrompts(logger);
    else state.cards.forEach(item => { if (item.isConnected) renderProgressionPrompts(logger, {card:item}); });
  });
}
function bindLogger(logger) {
  if (!logger || logger.dataset.progressionV2Bound === 'true') return;
  logger.dataset.progressionV2Bound = 'true';
  const cardFor = event => event.target.closest?.('.session-exercise-card');
  const detailCard = event => logger.querySelector(`.session-exercise-card[data-exercise-index="${Number(event.detail?.exerciseIndex)}"]`);
  logger.addEventListener('input', e => {
    if (e.target.matches('.session-weight,.session-reps') && e.target.closest('.session-set-row.completed')) queueRefresh(logger,cardFor(e));
  });
  logger.addEventListener('focusout', e => { if (e.target.matches('.session-weight,.session-reps')) queueRefresh(logger,cardFor(e)); });
  logger.addEventListener('click', e => { if (e.target.closest('.complete-set-btn')) queueRefresh(logger,cardFor(e)); });
  logger.addEventListener('levelup:equipment-profile-selected', e => queueRefresh(logger,detailCard(e)));
  logger.addEventListener('levelup:set-rir-changed', e => queueRefresh(logger,detailCard(e)));
}
function scan(initialOnly = true) {
  const logger = document.getElementById('workout-session-logger');
  if (!logger) return;
  bindLogger(logger);
  renderProgressionPrompts(logger, {initialOnly});
}
const observer = new MutationObserver(mutations => {
  if (mutations.some(mutation => [...mutation.addedNodes].some(node =>
    node.nodeType === 1 && (node.id === 'workout-session-logger' ||
      node.matches?.('.session-exercise-card') || node.querySelector?.('#workout-session-logger, .session-exercise-card'))
  ))) scan();
});
window.addEventListener(PROGRESSIVE_OVERLOAD_EVENT, () => scan(false));
window.addEventListener('storage', event => { if (event.key === PROGRESSIVE_OVERLOAD_KEY || event.key === SESSION_STORAGE_KEY || event.key === null) scan(false); });
observer.observe(document.body, { childList: true, subtree: true });
scan();
