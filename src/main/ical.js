/**
 * Pure Node.js RFC 5545 iCal (.ics) parser & recurring-event expander
 * for zero-setup Google Calendar live sync.
 */

const DAY_MAP = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

function getLocalDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function unescapeICalText(str = '') {
  return String(str)
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

function unfoldLines(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n');
}

function parseICalDate(val, params = {}) {
  const clean = (val || '').trim();
  const isDateOnly = params.VALUE === 'DATE' || /^\d{8}$/.test(clean);

  if (isDateOnly) {
    const y = Number(clean.slice(0, 4));
    const m = Number(clean.slice(4, 6));
    const d = Number(clean.slice(6, 8));
    return {
      isAllDay: true,
      dateKey: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      date: new Date(y, m - 1, d, 0, 0, 0)
    };
  }

  const match = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!match) return null;
  const [, ys, ms, ds, hs, mins, ss, isUtc] = match;
  const y = Number(ys);
  const m = Number(ms);
  const d = Number(ds);
  const h = Number(hs);
  const min = Number(mins);
  const s = Number(ss);

  let dt;
  if (isUtc) {
    dt = new Date(Date.UTC(y, m - 1, d, h, min, s));
  } else if (params.TZID) {
    // Convert wall-clock time in params.TZID into accurate JS Date
    dt = zonedWallTimeToDate(y, m, d, h, min, s, params.TZID);
  } else {
    dt = new Date(y, m - 1, d, h, min, s);
  }

  return {
    isAllDay: false,
    dateKey: getLocalDateKey(dt),
    date: dt
  };
}

function zonedWallTimeToDate(y, m, d, h, min, s, timeZone) {
  try {
    const utcGuess = new Date(Date.UTC(y, m - 1, d, h, min, s));
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const parts = Object.fromEntries(fmt.formatToParts(utcGuess).map((p) => [p.type, p.value]));
    const tzAsUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour === '24' ? '0' : parts.hour),
      Number(parts.minute),
      Number(parts.second)
    );
    const offsetMs = tzAsUtc - utcGuess.getTime();
    return new Date(utcGuess.getTime() - offsetMs);
  } catch (_) {
    return new Date(y, m - 1, d, h, min, s);
  }
}

function parseDurationMs(durStr = '') {
  const m = durStr.match(/^(-)?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return 60 * 60 * 1000;
  const sign = m[1] ? -1 : 1;
  const weeks = Number(m[2] || 0);
  const days = Number(m[3] || 0);
  const hours = Number(m[4] || 0);
  const mins = Number(m[5] || 0);
  const secs = Number(m[6] || 0);
  return sign * (((weeks * 7 + days) * 24 + hours) * 3600 + mins * 60 + secs) * 1000;
}

function parseRRule(str = '') {
  const rule = {};
  for (const part of str.split(';')) {
    const [k, v] = part.split('=');
    if (k && v) rule[k.toUpperCase()] = v;
  }
  return rule;
}

function expandEventOccurrences(base, windowStart, windowEnd) {
  const durationMs = Math.max(
    base.isAllDay ? 24 * 60 * 60 * 1000 : 15 * 60 * 1000,
    base.endDate.getTime() - base.startDate.getTime()
  );

  if (!base.rrule) {
    if (base.endDate < windowStart || base.startDate > windowEnd) return [];
    return [{ startDate: base.startDate, endDate: base.endDate }];
  }

  const rule = parseRRule(base.rrule);
  const freq = rule.FREQ;
  const interval = Math.max(1, Number(rule.INTERVAL || 1));
  const maxCount = rule.COUNT ? Number(rule.COUNT) : 2000;
  let untilDate = windowEnd;
  if (rule.UNTIL) {
    const parsedUntil = parseICalDate(rule.UNTIL);
    if (parsedUntil && parsedUntil.date < untilDate) {
      untilDate = new Date(parsedUntil.date.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  const exDateKeys = new Set((base.exdates || []).map((d) => getLocalDateKey(d)));
  const results = [];
  let generated = 0;

  const pushIfValid = (occStart) => {
    if (occStart < base.startDate) return true;
    if (occStart > untilDate || occStart > windowEnd) return false;
    generated++;
    if (generated > maxCount) return false;
    if (exDateKeys.has(getLocalDateKey(occStart))) return true;
    const occEnd = new Date(occStart.getTime() + durationMs);
    if (occEnd >= windowStart && occStart <= windowEnd) {
      results.push({ startDate: occStart, endDate: occEnd });
    }
    return true;
  };

  if (freq === 'DAILY') {
    const cur = new Date(base.startDate.getTime());
    let guard = 0;
    while (cur <= untilDate && cur <= windowEnd && guard++ < 4000) {
      if (!pushIfValid(new Date(cur.getTime()))) break;
      cur.setDate(cur.getDate() + interval);
    }
  } else if (freq === 'WEEKLY') {
    const byDays = rule.BYDAY
      ? rule.BYDAY.split(',').map((d) => DAY_MAP[d.slice(-2)]).filter((n) => n !== undefined)
      : [base.startDate.getDay()];
    byDays.sort((a, b) => a - b);

    // Start from the Sunday of base.startDate's week
    const weekStart = new Date(base.startDate.getTime());
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    let guard = 0;
    while (weekStart <= untilDate && weekStart <= windowEnd && guard++ < 1000) {
      let keepGoing = true;
      for (const dow of byDays) {
        const occ = new Date(weekStart.getTime());
        occ.setDate(weekStart.getDate() + dow);
        occ.setHours(
          base.startDate.getHours(),
          base.startDate.getMinutes(),
          base.startDate.getSeconds(),
          0
        );
        if (!pushIfValid(occ)) {
          keepGoing = false;
          break;
        }
      }
      if (!keepGoing) break;
      weekStart.setDate(weekStart.getDate() + 7 * interval);
    }
  } else if (freq === 'MONTHLY') {
    const cur = new Date(base.startDate.getTime());
    let guard = 0;
    while (cur <= untilDate && cur <= windowEnd && guard++ < 400) {
      if (!pushIfValid(new Date(cur.getTime()))) break;
      cur.setMonth(cur.getMonth() + interval);
    }
  } else if (freq === 'YEARLY') {
    const cur = new Date(base.startDate.getTime());
    let guard = 0;
    while (cur <= untilDate && cur <= windowEnd && guard++ < 100) {
      if (!pushIfValid(new Date(cur.getTime()))) break;
      cur.setFullYear(cur.getFullYear() + interval);
    }
  } else {
    if (base.endDate >= windowStart && base.startDate <= windowEnd) {
      results.push({ startDate: base.startDate, endDate: base.endDate });
    }
  }

  return results;
}

function parseICalFeed(rawText, feed, windowStart, windowEnd) {
  const lines = unfoldLines(rawText);
  const rawEvents = [];
  let inEvent = false;
  let current = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      current = { exdates: [] };
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current) rawEvents.push(current);
      inEvent = false;
      current = null;
      continue;
    }
    if (!inEvent || !current) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const left = line.slice(0, colonIdx);
    const value = line.slice(colonIdx + 1);
    const [propNameRaw, ...paramParts] = left.split(';');
    const propName = propNameRaw.toUpperCase();
    const params = {};
    for (const p of paramParts) {
      const eq = p.indexOf('=');
      if (eq !== -1) {
        params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '');
      }
    }

    if (propName === 'UID') current.uid = value.trim();
    else if (propName === 'SUMMARY') current.summary = unescapeICalText(value);
    else if (propName === 'DESCRIPTION') current.description = unescapeICalText(value);
    else if (propName === 'LOCATION') current.location = unescapeICalText(value);
    else if (propName === 'STATUS') current.status = value.trim().toLowerCase();
    else if (propName === 'URL') current.url = value.trim();
    else if (propName === 'X-GOOGLE-CONFERENCE') current.meetLink = value.trim();
    else if (propName === 'RRULE') current.rrule = value.trim();
    else if (propName === 'DURATION') current.duration = value.trim();
    else if (propName === 'DTSTART') current.dtstart = parseICalDate(value, params);
    else if (propName === 'DTEND') current.dtend = parseICalDate(value, params);
    else if (propName === 'RECURRENCE-ID') current.recurrenceId = parseICalDate(value, params);
    else if (propName === 'EXDATE') {
      for (const part of value.split(',')) {
        const parsed = parseICalDate(part, params);
        if (parsed) current.exdates.push(parsed.date);
      }
    }
  }

  // Track overridden recurrence instances so we don't duplicate them
  const overridesByUid = new Map();
  for (const ev of rawEvents) {
    if (ev.uid && ev.recurrenceId) {
      if (!overridesByUid.has(ev.uid)) overridesByUid.set(ev.uid, new Set());
      overridesByUid.get(ev.uid).add(getLocalDateKey(ev.recurrenceId.date));
    }
  }

  const normalized = [];

  for (const ev of rawEvents) {
    if (!ev.dtstart || ev.status === 'cancelled') continue;
    const isAllDay = ev.dtstart.isAllDay;
    const startDate = ev.dtstart.date;
    let endDate;
    if (ev.dtend) {
      endDate = ev.dtend.date;
    } else if (ev.duration) {
      endDate = new Date(startDate.getTime() + parseDurationMs(ev.duration));
    } else {
      endDate = new Date(startDate.getTime() + (isAllDay ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000));
    }

    const base = {
      ...ev,
      isAllDay,
      startDate,
      endDate,
      exdates: [
        ...ev.exdates,
        ...(!ev.recurrenceId && overridesByUid.has(ev.uid)
          ? [...overridesByUid.get(ev.uid)].map((k) => {
              const [y, m, d] = k.split('-').map(Number);
              return new Date(y, m - 1, d);
            })
          : [])
      ]
    };

    const occurrences = expandEventOccurrences(base, windowStart, windowEnd);
    for (const occ of occurrences) {
      const dateKey = getLocalDateKey(occ.startDate);
      const endDateKey = getLocalDateKey(occ.endDate);
      const startMinutes = isAllDay ? 0 : occ.startDate.getHours() * 60 + occ.startDate.getMinutes();
      const durationMinutes = isAllDay
        ? 24 * 60
        : Math.max(15, Math.round((occ.endDate.getTime() - occ.startDate.getTime()) / 60000));

      let meetLink = ev.meetLink || '';
      if (!meetLink && ev.description) {
        const m = ev.description.match(/https:\/\/(?:meet\.google\.com|[\w.-]*zoom\.us)\/[^\s<>"')]+/i);
        if (m) meetLink = m[0];
      }

      normalized.push({
        id: `${ev.uid || 'ics'}_${occ.startDate.toISOString()}`,
        source: 'ical',
        calendarId: feed.id,
        calendarName: feed.name || 'Google Calendar',
        color: feed.color || '#4285f4',
        writable: false,
        title: ev.summary || '(No title)',
        description: ev.description || '',
        location: ev.location || '',
        htmlLink: ev.url || 'https://calendar.google.com',
        meetLink,
        isAllDay,
        date: dateKey,
        endDate: isAllDay ? endDateKey : dateKey,
        startMinutes,
        durationMinutes,
        startISO: occ.startDate.toISOString(),
        endISO: occ.endDate.toISOString()
      });
    }
  }

  return normalized;
}

async function validateICalUrl(url) {
  const cleanUrl = (url || '').trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Please paste a valid https:// Google Calendar iCal (.ics) URL.');
  }

  let res;
  try {
    res = await fetch(cleanUrl, {
      headers: { 'User-Agent': 'TopPlanner/1.0' }
    });
  } catch (err) {
    throw new Error(`Could not reach calendar URL (${err.message}).`);
  }

  if (res.status === 404 && cleanUrl.includes('/public/basic.ics')) {
    throw new Error(
      'That is the "Public address in iCal format", which returns 404 for private calendars. Scroll down one more box in Google Calendar Settings and copy "Secret address in iCal format" (it contains /private-...).'
    );
  }
  if (!res.ok) {
    throw new Error(`Calendar URL returned HTTP ${res.status}. Make sure you copied "Secret address in iCal format".`);
  }

  const text = await res.text();
  if (!text.includes('BEGIN:VCALENDAR')) {
    throw new Error(
      'That link is not an .ics calendar feed. In Google Calendar Settings → Integrate calendar, copy "Secret address in iCal format".'
    );
  }
  return true;
}

async function fetchICalEvents(feeds, timeMinISO, timeMaxISO) {
  const windowStart = new Date(timeMinISO);
  const windowEnd = new Date(timeMaxISO);
  const enabled = (feeds || []).filter((f) => f.enabled !== false && f.url);
  const all = [];
  const errors = [];

  await Promise.all(enabled.map(async (feed) => {
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'TopPlanner/1.0' }
      });
      if (res.status === 404 && feed.url.includes('/public/basic.ics')) {
        throw new Error('HTTP 404 — use "Secret address in iCal format" instead of "Public address"');
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const text = await res.text();
      if (!text.includes('BEGIN:VCALENDAR')) {
        throw new Error('URL did not return a valid .ics calendar feed');
      }
      all.push(...parseICalFeed(text, feed, windowStart, windowEnd));
    } catch (err) {
      errors.push(`${feed.name}: ${err.message}`);
    }
  }));

  all.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
    return a.startMinutes - b.startMinutes;
  });

  return { events: all, errors };
}

module.exports = {
  fetchICalEvents,
  parseICalFeed,
  validateICalUrl
};
