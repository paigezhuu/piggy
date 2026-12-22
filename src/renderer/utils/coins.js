import { getTodayKey, parseDateKey } from './dates.js';

export const DIFFICULTY_META = {
  easy: { label: 'Easy', base: 10, icon: '🌱' },
  medium: { label: 'Medium', base: 20, icon: '⚡' },
  hard: { label: 'Hard', base: 35, icon: '🔥' },
  epic: { label: 'Epic', base: 55, icon: '👑' }
};

export const PIGGY_LEVELS = [
  { level: 1, title: 'Baby Piglet', min: 0, max: 100 },
  { level: 2, title: 'Happy Oinker', min: 100, max: 300 },
  { level: 3, title: 'Cozy Snout', min: 300, max: 700 },
  { level: 4, title: 'Star Piggy', min: 700, max: 1500 },
  { level: 5, title: 'Golden Hog', min: 1500, max: 3000 },
  { level: 6, title: 'Legendary Pig', min: 3000, max: 6000 }
];

export function getTaskDifficulty(task) {
  if (task.difficulty && DIFFICULTY_META[task.difficulty]) {
    return task.difficulty;
  }
  if (task.priority === 'high') return 'hard';
  if (task.priority === 'low') return 'easy';
  return 'medium';
}

function diffDays(dateKeyA, dateKeyB) {
  const a = parseDateKey(dateKeyA);
  const b = parseDateKey(dateKeyB);
  if (!a || !b) return 0;
  return Math.round((a.getTime() - b.getTime()) / (24 * 60 * 60 * 1000));
}

/**
 * Balanced task reward calculation:
 *   coins = round(baseDifficulty * windowMultiplier * earlinessMultiplier)
 */
export function calculateTaskCoins(task, completedDateKey = getTodayKey()) {
  const diffKey = getTaskDifficulty(task);
  const meta = DIFFICULTY_META[diffKey];
  const base = meta.base;

  const createdKey = task.createdAt
    ? getTodayKey(new Date(task.createdAt))
    : completedDateKey;

  let windowMult = 1.0;
  let spanDays = 0;
  let earlyMult = 1.0;
  let daysEarly = 0;
  let earlyLabel = 'On time';

  if (task.dueDate) {
    // 1. Days to complete (planning horizon from creation -> due date)
    spanDays = Math.max(0, diffDays(task.dueDate, createdKey));
    if (spanDays >= 15) windowMult = 1.55;
    else if (spanDays >= 8) windowMult = 1.4;
    else if (spanDays >= 4) windowMult = 1.25;
    else if (spanDays >= 2) windowMult = 1.1;

    // 2. How early (or late) it is completed relative to due date
    daysEarly = diffDays(task.dueDate, completedDateKey);
    if (daysEarly >= 7) {
      earlyMult = 1.45;
      earlyLabel = `${daysEarly}d early (+45%)`;
    } else if (daysEarly >= 4) {
      earlyMult = 1.35;
      earlyLabel = `${daysEarly}d early (+35%)`;
    } else if (daysEarly >= 2) {
      earlyMult = 1.25;
      earlyLabel = `${daysEarly}d early (+25%)`;
    } else if (daysEarly === 1) {
      earlyMult = 1.15;
      earlyLabel = '1d early (+15%)';
    } else if (daysEarly === 0) {
      earlyMult = 1.0;
      earlyLabel = 'On time';
    } else if (daysEarly >= -2) {
      earlyMult = 0.8;
      earlyLabel = `${Math.abs(daysEarly)}d late (-20%)`;
    } else {
      earlyMult = 0.65;
      earlyLabel = `${Math.abs(daysEarly)}d late (-35%)`;
    }
  } else {
    // Tasks without a due date still earn coins, just less than deadline tasks
    earlyMult = 0.7;
    earlyLabel = 'No due date (-30%)';
  }

  const coins = Math.max(4, Math.round(base * windowMult * earlyMult));

  const parts = [`${meta.label} (${base})`];
  if (windowMult > 1) parts.push(`${spanDays}d window (×${windowMult})`);
  parts.push(earlyLabel);

  return {
    coins,
    difficulty: diffKey,
    base,
    spanDays,
    windowMult,
    daysEarly,
    earlyMult,
    earlyLabel,
    breakdown: `${parts.join(' · ')} = ${coins} coins`
  };
}

export function getPiggyLevelInfo(lifetimeCoins = 0) {
  let current = PIGGY_LEVELS[0];
  for (const lvl of PIGGY_LEVELS) {
    if (lifetimeCoins >= lvl.min) current = lvl;
  }
  const span = Math.max(1, current.max - current.min);
  const progress = current.level === PIGGY_LEVELS[PIGGY_LEVELS.length - 1].level
    ? 100
    : Math.min(100, Math.round(((lifetimeCoins - current.min) / span) * 100));
  const toNext = Math.max(0, current.max - lifetimeCoins);
  return { ...current, progress, toNext };
}

export function estimateDailyPace(gamification) {
  const map = (gamification && gamification.dailyEarnedByDate) || {};
  const activeDays = Object.values(map).filter((v) => Number(v) > 0);
  if (activeDays.length === 0) return 75;
  const recent = activeDays.slice(-7);
  const avg = recent.reduce((sum, n) => sum + Number(n), 0) / recent.length;
  return Math.max(40, Math.min(200, Math.round(avg)));
}
