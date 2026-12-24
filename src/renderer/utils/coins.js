import { getTodayKey, parseDateKey } from './dates.js';

export const MIN_FOCUS_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 120;
export const FOCUS_COINS_PER_25M = 15;

export function clampFocusMinutes(minutes) {
  const n = Math.round(Number(minutes));
  if (!Number.isFinite(n)) return 25;
  return Math.max(MIN_FOCUS_MINUTES, Math.min(MAX_FOCUS_MINUTES, n));
}

/**
 * Linear Pomodoro coin reward: 15 coins per 25 minutes (0.6 coins/min).
 * 5m -> 3c, 10m -> 6c, 15m -> 9c, 25m -> 15c, 50m -> 30c, 60m -> 36c.
 * Sessions under 5 minutes earn 0 coins.
 */
export function calculateFocusCoins(minutes) {
  const mins = Number(minutes) || 0;
  if (mins < MIN_FOCUS_MINUTES) return 0;
  return Math.max(3, Math.round((mins / 25) * FOCUS_COINS_PER_25M));
}

export const DIFFICULTY_META = {
  spam: { label: 'Flagged', base: 0, minMinutes: 0, minFocusMinutes: 0, icon: '🚫' },
  trivial: { label: 'Tiny', base: 5, minMinutes: 0, minFocusMinutes: 0, icon: '🫧' },
  easy: { label: 'Easy', base: 11, minMinutes: 2, minFocusMinutes: 1, icon: '🌱' },
  medium: { label: 'Medium', base: 22, minMinutes: 10, minFocusMinutes: 5, icon: '⚡' },
  hard: { label: 'Hard', base: 40, minMinutes: 25, minFocusMinutes: 12, icon: '🔥' },
  epic: { label: 'Epic', base: 62, minMinutes: 45, minFocusMinutes: 20, icon: '👑' }
};

export const DAILY_TASK_COIN_TIERS = [
  { upTo: 150, rate: 1.0 },
  { upTo: 250, rate: 0.5 },
  { upTo: 320, rate: 0.25 }
];
export const DAILY_TASK_COIN_HARD_CAP = 320;

export const PIGGY_LEVELS = [
  { level: 1, title: 'Baby Piglet', min: 0, max: 100 },
  { level: 2, title: 'Happy Oinker', min: 100, max: 250 },
  { level: 3, title: 'Cozy Snout', min: 250, max: 500 },
  { level: 4, title: 'Sunny Trotter', min: 500, max: 900 },
  { level: 5, title: 'Star Piggy', min: 900, max: 1500 },
  { level: 6, title: 'Rosy Banker', min: 1500, max: 2400 },
  { level: 7, title: 'Golden Hog', min: 2400, max: 3600 },
  { level: 8, title: 'Velvet Boar', min: 3600, max: 5200 },
  { level: 9, title: 'Royal Truffle', min: 5200, max: 7500 },
  { level: 10, title: 'Crystal Snout', min: 7500, max: 10500 },
  { level: 11, title: 'Diamond Piggy', min: 10500, max: 14500 },
  { level: 12, title: 'Celestial Hog', min: 14500, max: 20000 },
  { level: 13, title: 'Astral Monarch', min: 20000, max: 28000 },
  { level: 14, title: 'Mythic Legend', min: 28000, max: 40000 },
  { level: 15, title: 'Eternal Piggy', min: 40000, max: 60000 }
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
 * Applies smooth diminishing returns to daily task coins so users can't spam
 * checkboxes for infinite leaderboard coins. Focus Timer coins bypass this cap!
 */
export function applyDailyTaskCoinCap(rawCoins, earnedTaskCoinsToday = 0) {
  const input = Math.max(0, Math.round(Number(rawCoins) || 0));
  if (input === 0) return { coins: 0, rateLabel: '', capped: false };

  let cursor = Math.max(0, Number(earnedTaskCoinsToday) || 0);
  if (cursor >= DAILY_TASK_COIN_HARD_CAP) {
    return {
      coins: 0,
      rateLabel: 'Daily task cap reached (use Focus 🎯)',
      capped: true
    };
  }

  let remaining = input;
  let awarded = 0;

  for (const tier of DAILY_TASK_COIN_TIERS) {
    if (remaining <= 0) break;
    if (cursor >= tier.upTo) continue;
    const room = tier.upTo - cursor;
    // How much raw coins fit in this tier's output capacity?
    const rawThatFits = Math.min(remaining, room / tier.rate);
    awarded += rawThatFits * tier.rate;
    cursor += rawThatFits * tier.rate;
    remaining -= rawThatFits;
  }

  const finalCoins = Math.max(0, Math.round(awarded));
  const effRate = input > 0 ? finalCoins / input : 1;
  let rateLabel = '';
  if (finalCoins === 0) rateLabel = 'Daily task cap reached (use Focus 🎯)';
  else if (effRate < 0.4) rateLabel = '25% daily soft-cap';
  else if (effRate < 0.85) rateLabel = '50% daily soft-cap';

  return {
    coins: finalCoins,
    rateLabel,
    capped: finalCoins < input
  };
}

/**
 * Balanced AI task reward calculation with anti-cheese effort gating:
 *   fullCoins = round(aiBaseCoins * windowMultiplier * earlinessMultiplier)
 *   payoutNow = round(fullCoins * effortReadinessMultiplier) -> then daily soft-cap
 */
export function calculateTaskCoins(task, options = {}) {
  const {
    completedDateKey = getTodayKey(),
    nowMs = Date.now(),
    earnedTaskCoinsToday = 0
  } = typeof options === 'string' ? { completedDateKey: options } : options;

  const diffKey = getTaskDifficulty(task);
  const meta = DIFFICULTY_META[diffKey] || DIFFICULTY_META.medium;
  const base =
    typeof task.aiBaseCoins === 'number' && Number.isFinite(task.aiBaseCoins)
      ? Math.max(0, Math.min(75, Math.round(task.aiBaseCoins)))
      : meta.base;

  if (diffKey === 'spam' || base <= 0) {
    return {
      coins: 0,
      fullCoins: 0,
      difficulty: diffKey,
      base: 0,
      isWarmingUp: false,
      waitMinutesLeft: 0,
      effortMult: 1,
      earlyLabel: 'Not eligible',
      capLabel: '',
      breakdown: task.aiReason || 'Flagged as non-task / duplicate (0🪙)'
    };
  }

  const createdMs = Number(task.createdAt) || nowMs;
  const createdKey = getTodayKey(new Date(createdMs));

  let windowMult = 1.0;
  let spanDays = 0;
  let earlyMult = 1.0;
  let daysEarly = 0;
  let earlyLabel = 'On time';

  if (task.dueDate) {
    spanDays = Math.max(0, diffDays(task.dueDate, createdKey));
    if (spanDays >= 15) windowMult = 1.45;
    else if (spanDays >= 8) windowMult = 1.3;
    else if (spanDays >= 4) windowMult = 1.2;
    else if (spanDays >= 2) windowMult = 1.1;

    daysEarly = diffDays(task.dueDate, completedDateKey);
    const isDailyHabit = task.recurrence === 'daily' || task.recurrence === 'weekdays';
    if (isDailyHabit && daysEarly > 0) {
      earlyMult = 1.0;
      earlyLabel = 'Daily habit';
    } else if (daysEarly >= 7) {
      earlyMult = 1.35;
      earlyLabel = `${daysEarly}d early (+35%)`;
    } else if (daysEarly >= 4) {
      earlyMult = 1.25;
      earlyLabel = `${daysEarly}d early (+25%)`;
    } else if (daysEarly >= 2) {
      earlyMult = 1.15;
      earlyLabel = `${daysEarly}d early (+15%)`;
    } else if (daysEarly === 1) {
      earlyMult = 1.1;
      earlyLabel = '1d early (+10%)';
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
    earlyMult = 0.75;
    earlyLabel = 'No due date (-25%)';
  }

  const fullCoins = Math.max(2, Math.round(base * windowMult * earlyMult));

  // Effort Readiness Gate: prevent instant add-and-click farming on bigger tasks
  const reqWait = typeof task.aiMinMinutes === 'number' ? task.aiMinMinutes : meta.minMinutes;
  const reqFocus = meta.minFocusMinutes || 0;
  const elapsedMin = Math.max(0, (nowMs - createdMs) / 60000);
  const focusedMin = Math.max(0, (Number(task.focusedSeconds) || 0) / 60);

  let effortMult = 1.0;
  let isWarmingUp = false;
  let waitMinutesLeft = 0;

  if (reqWait > 0 && elapsedMin < reqWait && (reqFocus <= 0 || focusedMin < reqFocus)) {
    const progress = Math.max(
      elapsedMin / reqWait,
      reqFocus > 0 ? focusedMin / reqFocus : 0
    );
    effortMult = Math.min(1.0, 0.15 + 0.85 * Math.max(0, progress));
    isWarmingUp = true;
    waitMinutesLeft = Math.max(1, Math.ceil(reqWait - elapsedMin));
  }

  const preCapCoins = Math.max(1, Math.round(fullCoins * effortMult));
  const capRes = applyDailyTaskCoinCap(preCapCoins, earnedTaskCoinsToday);

  const parts = [`AI ${meta.label} (${base}🪙)`];
  if (task.aiReason) parts.push(task.aiReason);
  if (windowMult > 1) parts.push(`${spanDays}d window (×${windowMult})`);
  parts.push(earlyLabel);
  if (isWarmingUp) {
    parts.push(`Full ${fullCoins}🪙 in ${waitMinutesLeft}m or ${reqFocus}m Focus 🎯 (now: ${preCapCoins}🪙)`);
  }
  if (capRes.rateLabel) {
    parts.push(capRes.rateLabel);
  }

  return {
    coins: capRes.coins,
    fullCoins,
    preCapCoins,
    difficulty: diffKey,
    base,
    spanDays,
    windowMult,
    daysEarly,
    earlyMult,
    earlyLabel,
    effortMult,
    isWarmingUp,
    waitMinutesLeft,
    reqFocusMinutes: reqFocus,
    capLabel: capRes.rateLabel,
    capped: capRes.capped,
    breakdown: parts.join(' · ')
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
