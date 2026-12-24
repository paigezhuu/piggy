export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  if (!key) return null;
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(key, deltaDays) {
  const d = parseDateKey(key) || new Date();
  d.setDate(d.getDate() + deltaDays);
  return getTodayKey(d);
}

export const RECURRENCE_OPTIONS = [
  { value: '', label: 'Does not repeat', short: 'Once' },
  { value: 'daily', label: 'Daily', short: 'Daily' },
  { value: 'weekdays', label: 'Weekdays (Mon–Fri)', short: 'Weekdays' },
  { value: 'weekly', label: 'Weekly', short: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 weeks', short: 'Every 2 wks' },
  { value: 'monthly', label: 'Monthly', short: 'Monthly' },
  { value: 'yearly', label: 'Yearly', short: 'Yearly' }
];

const RECURRENCE_BY_VALUE = Object.fromEntries(RECURRENCE_OPTIONS.map((o) => [o.value, o]));

export function getRecurrenceLabel(recurrence, compact = true) {
  const meta = RECURRENCE_BY_VALUE[recurrence || ''];
  if (!meta || !meta.value) return '';
  return compact ? meta.short : meta.label;
}

export function isWeekdayDateKey(dateKey) {
  const d = parseDateKey(dateKey);
  if (!d) return true;
  const dow = d.getDay();
  return dow >= 1 && dow <= 5;
}

/**
 * Computes the next scheduled YYYY-MM-DD date for a recurring task.
 * Preserves anchorDay for monthly/yearly recurrences (e.g. Jan 31 -> Feb 28 -> Mar 31).
 */
export function computeNextRecurrenceDate(baseDateKey, recurrence, anchorDay = null) {
  if (!recurrence || !RECURRENCE_BY_VALUE[recurrence]) return '';
  const base = parseDateKey(baseDateKey) || new Date();
  const desiredDay = Number(anchorDay) || base.getDate();

  if (recurrence === 'daily') {
    return shiftDateKey(getTodayKey(base), 1);
  }
  if (recurrence === 'weekdays') {
    const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
    while (next.getDay() === 0 || next.getDay() === 6) {
      next.setDate(next.getDate() + 1);
    }
    return getTodayKey(next);
  }
  if (recurrence === 'weekly') {
    return shiftDateKey(getTodayKey(base), 7);
  }
  if (recurrence === 'biweekly') {
    return shiftDateKey(getTodayKey(base), 14);
  }
  if (recurrence === 'monthly') {
    const targetYear = base.getFullYear() + Math.floor((base.getMonth() + 1) / 12);
    const targetMonth = (base.getMonth() + 1) % 12;
    const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(desiredDay, lastDayOfMonth);
    return getTodayKey(new Date(targetYear, targetMonth, clampedDay));
  }
  if (recurrence === 'yearly') {
    const targetYear = base.getFullYear() + 1;
    const targetMonth = base.getMonth();
    const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(desiredDay, lastDayOfMonth);
    return getTodayKey(new Date(targetYear, targetMonth, clampedDay));
  }
  return '';
}

export function formatHeaderDate(date = new Date()) {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export function formatFriendlyDate(key) {
  if (!key) return '';
  const today = getTodayKey();
  if (key === today) return 'Today';
  if (key === shiftDateKey(today, 1)) return 'Tomorrow';
  if (key === shiftDateKey(today, -1)) return 'Yesterday';
  const d = parseDateKey(key);
  if (!d) return key;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDayLabel(key) {
  const today = getTodayKey();
  const d = parseDateKey(key) || new Date();
  const base = d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
  if (key === today) return `Today · ${base}`;
  if (key === shiftDateKey(today, 1)) return `Tomorrow · ${base}`;
  if (key === shiftDateKey(today, -1)) return `Yesterday · ${base}`;
  return base;
}

export function isOverdue(dueDate) {
  if (!dueDate) return false;
  return dueDate < getTodayKey();
}

export function minutesToTimeStr(totalMinutes) {
  const hrs24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const period = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 || 12;
  return `${hrs12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function minutesToInputValue(totalMinutes) {
  const hrs = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function inputValueToMinutes(str) {
  if (!str || !str.includes(':')) return 9 * 60;
  const [h, m] = str.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatCountdown(totalSeconds) {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(timestamp) {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function hexToRgba(hex, alpha = 0.2) {
  const clean = (hex || '#6366f1').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
