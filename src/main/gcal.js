const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { app, shell, dialog, safeStorage } = require('electron');
const { fetchICalEvents, validateICalUrl } = require('./ical');

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';
const SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/userinfo.email'
].join(' ');

let activeAuthServer = null;

function getAuthFilePath() {
  return path.join(app.getPath('userData'), 'gcal-auth.json');
}

function encodeSecret(str) {
  if (!str) return '';
  try {
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      return 'enc:' + safeStorage.encryptString(str).toString('base64');
    }
  } catch (_) {}
  return str;
}

function decodeSecret(str) {
  if (!str) return '';
  if (str.startsWith('enc:')) {
    try {
      if (safeStorage && safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(Buffer.from(str.slice(4), 'base64'));
      }
    } catch (_) {
      return '';
    }
  }
  return str;
}

function loadAuth() {
  const filePath = getAuthFilePath();
  const empty = {
    clientId: '',
    clientSecret: '',
    accessToken: '',
    refreshToken: '',
    expiryDate: 0,
    userEmail: '',
    selectedCalendarIds: ['primary'],
    defaultCalendarId: 'primary',
    icalFeeds: []
  };
  try {
    if (!fs.existsSync(filePath)) return empty;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const rawFeeds = Array.isArray(raw.icalFeeds) ? raw.icalFeeds : [];
    return {
      ...empty,
      ...raw,
      clientSecret: decodeSecret(raw.clientSecret || ''),
      accessToken: decodeSecret(raw.accessToken || ''),
      refreshToken: decodeSecret(raw.refreshToken || ''),
      selectedCalendarIds: Array.isArray(raw.selectedCalendarIds) && raw.selectedCalendarIds.length > 0
        ? raw.selectedCalendarIds
        : ['primary'],
      icalFeeds: rawFeeds.map((f) => ({
        ...f,
        url: decodeSecret(f.url || '')
      }))
    };
  } catch (err) {
    console.error('Failed to load Google Calendar auth:', err);
    return empty;
  }
}

function saveAuth(auth) {
  const filePath = getAuthFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const toStore = {
    clientId: auth.clientId || '',
    clientSecret: encodeSecret(auth.clientSecret || ''),
    accessToken: encodeSecret(auth.accessToken || ''),
    refreshToken: encodeSecret(auth.refreshToken || ''),
    expiryDate: auth.expiryDate || 0,
    userEmail: auth.userEmail || '',
    selectedCalendarIds: auth.selectedCalendarIds || ['primary'],
    defaultCalendarId: auth.defaultCalendarId || 'primary',
    icalFeeds: (auth.icalFeeds || []).map((f) => ({
      ...f,
      url: encodeSecret(f.url || '')
    }))
  };

  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(toStore, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function getPublicStatus() {
  const auth = loadAuth();
  return {
    connected: Boolean(auth.refreshToken || (auth.accessToken && auth.expiryDate > Date.now())),
    hasCredentials: Boolean(auth.clientId),
    clientId: auth.clientId || '',
    hasClientSecret: Boolean(auth.clientSecret),
    userEmail: auth.userEmail || '',
    selectedCalendarIds: auth.selectedCalendarIds || ['primary'],
    defaultCalendarId: auth.defaultCalendarId || 'primary',
    icalFeeds: (auth.icalFeeds || []).map((f) => ({
      id: f.id,
      name: f.name,
      color: f.color || '#4285f4',
      enabled: f.enabled !== false,
      hasUrl: Boolean(f.url)
    }))
  };
}

async function addICalFeed({ name, url, color }) {
  const cleanUrl = (url || '').trim();
  await validateICalUrl(cleanUrl);
  const auth = loadAuth();
  auth.icalFeeds = auth.icalFeeds || [];
  auth.icalFeeds.push({
    id: `ical_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: (name || 'Google Calendar').trim(),
    url: cleanUrl,
    color: color || '#4285f4',
    enabled: true
  });
  saveAuth(auth);
  return getPublicStatus();
}

function removeICalFeed(feedId) {
  const auth = loadAuth();
  auth.icalFeeds = (auth.icalFeeds || []).filter((f) => f.id !== feedId);
  saveAuth(auth);
  return getPublicStatus();
}

function toggleICalFeed(feedId, enabled) {
  const auth = loadAuth();
  const feed = (auth.icalFeeds || []).find((f) => f.id === feedId);
  if (feed) feed.enabled = Boolean(enabled);
  saveAuth(auth);
  return getPublicStatus();
}

async function listICalEvents({ timeMin, timeMax }) {
  const auth = loadAuth();
  return await fetchICalEvents(auth.icalFeeds || [], timeMin, timeMax);
}

function saveCredentials({ clientId, clientSecret }) {
  const auth = loadAuth();
  auth.clientId = (clientId || '').trim();
  if (typeof clientSecret === 'string' && clientSecret.trim() !== '') {
    auth.clientSecret = clientSecret.trim();
  }
  saveAuth(auth);
  return getPublicStatus();
}

async function importCredentialsFile(parentWin) {
  const result = await dialog.showOpenDialog(parentWin, {
    title: 'Select Google OAuth Client JSON (client_secret_*.json)',
    properties: ['openFile'],
    filters: [{ name: 'JSON Files', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePaths || !result.filePaths[0]) {
    return { canceled: true };
  }

  try {
    const raw = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf-8'));
    const cfg = raw.installed || raw.web || raw;
    if (!cfg || !cfg.client_id) {
      return { canceled: false, error: 'That JSON file does not contain a Google OAuth client_id.' };
    }
    const status = saveCredentials({
      clientId: cfg.client_id,
      clientSecret: cfg.client_secret || ''
    });
    return { canceled: false, status };
  } catch (err) {
    return { canceled: false, error: `Could not parse JSON file: ${err.message}` };
  }
}

function updateCalendarPrefs({ selectedCalendarIds, defaultCalendarId }) {
  const auth = loadAuth();
  if (Array.isArray(selectedCalendarIds)) {
    auth.selectedCalendarIds = selectedCalendarIds.length > 0 ? selectedCalendarIds : ['primary'];
  }
  if (typeof defaultCalendarId === 'string' && defaultCalendarId) {
    auth.defaultCalendarId = defaultCalendarId;
  }
  saveAuth(auth);
  return getPublicStatus();
}

function disconnect() {
  const auth = loadAuth();
  auth.accessToken = '';
  auth.refreshToken = '';
  auth.expiryDate = 0;
  auth.userEmail = '';
  saveAuth(auth);
  return getPublicStatus();
}

function base64Url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function exchangeToken(params) {
  const body = new URLSearchParams(params);
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data.error_description || data.error || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

async function getValidAccessToken() {
  const auth = loadAuth();
  if (!auth.clientId) {
    throw new Error('Google OAuth Client ID is not configured.');
  }
  if (auth.accessToken && auth.expiryDate > Date.now() + 60_000) {
    return auth.accessToken;
  }
  if (!auth.refreshToken) {
    throw new Error('Google Calendar is not connected. Please sign in again.');
  }

  const params = {
    client_id: auth.clientId,
    refresh_token: auth.refreshToken,
    grant_type: 'refresh_token'
  };
  if (auth.clientSecret) {
    params.client_secret = auth.clientSecret;
  }

  const tokenData = await exchangeToken(params);
  auth.accessToken = tokenData.access_token;
  auth.expiryDate = Date.now() + (tokenData.expires_in || 3600) * 1000;
  if (tokenData.refresh_token) {
    auth.refreshToken = tokenData.refresh_token;
  }
  saveAuth(auth);
  return auth.accessToken;
}

async function apiRequest(url, options = {}) {
  const token = await getValidAccessToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  if (res.status === 204) return null;

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (_) {}

  if (!res.ok) {
    const errMsg = (json && json.error && json.error.message) || text || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return json;
}

function renderCallbackHTML(ok, message) {
  const color = ok ? '#10b981' : '#ef4444';
  const icon = ok ? '✓' : '✕';
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Top Planner — Google Calendar</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
      background: #14161d; color: #f3f4f8;
      display: flex; align-items: center; justify-content: center;
      height: 100vh; margin: 0;
    }
    .card {
      background: #1d202b; border: 1px solid rgba(255,255,255,0.12);
      border-radius: 16px; padding: 30px 36px; text-align: center; max-width: 380px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
    }
    .badge {
      width: 48px; height: 48px; border-radius: 50%; margin: 0 auto 14px;
      display: flex; align-items: center; justify-content: center;
      background: ${color}22; color: ${color}; font-size: 24px; font-weight: 700;
    }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 13.5px; color: #a2a8bc; margin: 0; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${icon}</div>
    <h1>${ok ? 'Connected to Top Planner' : 'Connection Failed'}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}

async function connect(onComplete) {
  const auth = loadAuth();
  if (!auth.clientId) {
    throw new Error('Please add your Google Cloud Desktop OAuth Client ID first.');
  }

  if (activeAuthServer) {
    try { activeAuthServer.close(); } catch (_) {}
    activeAuthServer = null;
  }

  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  const state = base64Url(crypto.randomBytes(16));

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      if (activeAuthServer) {
        try { activeAuthServer.close(); } catch (_) {}
        activeAuthServer = null;
      }
      if (err) reject(err);
      else resolve(value);
    };

    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, 'http://127.0.0.1');
        if (reqUrl.pathname !== '/oauth2callback') {
          res.writeHead(404);
          res.end('Not found');
          return;
        }

        const errParam = reqUrl.searchParams.get('error');
        const code = reqUrl.searchParams.get('code');
        const returnedState = reqUrl.searchParams.get('state');

        if (errParam) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderCallbackHTML(false, `Google returned: ${errParam}. You can close this tab.`));
          finish(new Error(`Google sign-in cancelled (${errParam}).`));
          return;
        }

        if (!code || returnedState !== state) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderCallbackHTML(false, 'Invalid authorization state. Please try connecting again.'));
          finish(new Error('Invalid OAuth callback state.'));
          return;
        }

        const addr = server.address();
        const redirectUri = `http://127.0.0.1:${addr.port}/oauth2callback`;

        const params = {
          client_id: auth.clientId,
          code,
          code_verifier: codeVerifier,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
        };
        if (auth.clientSecret) {
          params.client_secret = auth.clientSecret;
        }

        const tokenData = await exchangeToken(params);
        const latest = loadAuth();
        latest.accessToken = tokenData.access_token;
        if (tokenData.refresh_token) {
          latest.refreshToken = tokenData.refresh_token;
        }
        latest.expiryDate = Date.now() + (tokenData.expires_in || 3600) * 1000;
        saveAuth(latest);

        // Fetch user email
        try {
          const profile = await apiRequest(USERINFO_URL);
          if (profile && profile.email) {
            latest.userEmail = profile.email;
            saveAuth(latest);
          }
        } catch (_) {}

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderCallbackHTML(true, 'Your Google Calendar is now synced with Top Planner. You can close this browser tab.'));

        const status = getPublicStatus();
        if (typeof onComplete === 'function') onComplete();
        finish(null, status);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderCallbackHTML(false, err.message));
        finish(err);
      }
    });

    activeAuthServer = server;

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      const redirectUri = `http://127.0.0.1:${port}/oauth2callback`;
      const query = new URLSearchParams({
        client_id: auth.clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: SCOPES,
        access_type: 'offline',
        prompt: 'consent',
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        state
      });

      shell.openExternal(`${AUTH_URL}?${query.toString()}`);
    });

    server.on('error', (err) => finish(err));

    const timeoutId = setTimeout(() => {
      finish(new Error('Google sign-in timed out after 3 minutes. Please try again.'));
    }, 180_000);
  });
}

async function listCalendars() {
  const data = await apiRequest(`${CALENDAR_API}/users/me/calendarList?minAccessRole=reader`);
  const items = (data && data.items) || [];
  return items.map((c) => ({
    id: c.id,
    summary: c.summaryOverride || c.summary || 'Calendar',
    primary: Boolean(c.primary),
    backgroundColor: c.backgroundColor || '#4285f4',
    accessRole: c.accessRole || 'reader',
    writable: c.accessRole === 'owner' || c.accessRole === 'writer'
  }));
}

function getLocalDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeEvent(item, calendar) {
  const isAllDay = Boolean(item.start && item.start.date && !item.start.dateTime);
  let dateKey = '';
  let startMinutes = 0;
  let durationMinutes = 60;
  let startISO = '';
  let endISO = '';

  if (isAllDay) {
    dateKey = item.start.date;
    startISO = item.start.date;
    endISO = (item.end && item.end.date) || item.start.date;
  } else if (item.start && item.start.dateTime) {
    const startDt = new Date(item.start.dateTime);
    const endDt = item.end && item.end.dateTime
      ? new Date(item.end.dateTime)
      : new Date(startDt.getTime() + 60 * 60 * 1000);
    dateKey = getLocalDateKey(startDt);
    startMinutes = startDt.getHours() * 60 + startDt.getMinutes();
    durationMinutes = Math.max(15, Math.round((endDt.getTime() - startDt.getTime()) / 60000));
    startISO = item.start.dateTime;
    endISO = (item.end && item.end.dateTime) || endDt.toISOString();
  }

  let meetLink = item.hangoutLink || '';
  if (!meetLink && item.conferenceData && Array.isArray(item.conferenceData.entryPoints)) {
    const videoEntry = item.conferenceData.entryPoints.find((e) => e.entryPointType === 'video');
    if (videoEntry && videoEntry.uri) meetLink = videoEntry.uri;
  }

  return {
    id: item.id,
    source: 'oauth',
    calendarId: calendar.id,
    calendarName: calendar.summary,
    color: calendar.backgroundColor || '#4285f4',
    writable: calendar.writable,
    title: item.summary || '(No title)',
    description: item.description || '',
    location: item.location || '',
    htmlLink: item.htmlLink || '',
    meetLink,
    isAllDay,
    date: dateKey,
    endDate: isAllDay ? ((item.end && item.end.date) || dateKey) : dateKey,
    startMinutes,
    durationMinutes,
    startISO,
    endISO,
    status: item.status || 'confirmed'
  };
}

async function listEvents({ timeMin, timeMax }) {
  const auth = loadAuth();
  const calendars = await listCalendars();
  const calById = new Map(calendars.map((c) => [c.id, c]));
  const primaryCal = calendars.find((c) => c.primary) || calendars[0];

  const targetIds = (auth.selectedCalendarIds || ['primary']).map((id) => {
    if (id === 'primary' && primaryCal) return primaryCal.id;
    return id;
  });
  const uniqueIds = [...new Set(targetIds)].filter((id) => calById.has(id));
  if (uniqueIds.length === 0 && primaryCal) {
    uniqueIds.push(primaryCal.id);
  }

  const allEvents = [];
  await Promise.all(uniqueIds.map(async (calId) => {
    const cal = calById.get(calId);
    const params = new URLSearchParams({
      timeMin,
      timeMax,
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '250'
    });
    try {
      const data = await apiRequest(
        `${CALENDAR_API}/calendars/${encodeURIComponent(calId)}/events?${params.toString()}`
      );
      const items = (data && data.items) || [];
      for (const item of items) {
        if (item.status === 'cancelled') continue;
        allEvents.push(normalizeEvent(item, cal));
      }
    } catch (err) {
      console.error(`Failed to fetch events for calendar ${calId}:`, err.message);
    }
  }));

  allEvents.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
    return a.startMinutes - b.startMinutes;
  });

  return { events: allEvents, calendars };
}

function buildEventPayload({ title, description, location, date, startMinutes, durationMinutes, isAllDay }) {
  const payload = {
    summary: title || 'Untitled Event',
    description: description || '',
    location: location || ''
  };

  if (isAllDay) {
    const [y, m, d] = date.split('-').map(Number);
    const nextDay = new Date(y, m - 1, d + 1);
    payload.start = { date };
    payload.end = { date: getLocalDateKey(nextDay) };
  } else {
    const [y, m, d] = date.split('-').map(Number);
    const startDt = new Date(y, m - 1, d, Math.floor(startMinutes / 60), startMinutes % 60, 0);
    const endDt = new Date(startDt.getTime() + (durationMinutes || 60) * 60 * 1000);
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    payload.start = { dateTime: startDt.toISOString(), timeZone };
    payload.end = { dateTime: endDt.toISOString(), timeZone };
  }

  return payload;
}

async function createEvent({ calendarId, title, description, location, date, startMinutes, durationMinutes, isAllDay }) {
  const auth = loadAuth();
  const targetCalId = calendarId || auth.defaultCalendarId || 'primary';
  const payload = buildEventPayload({ title, description, location, date, startMinutes, durationMinutes, isAllDay });
  const created = await apiRequest(
    `${CALENDAR_API}/calendars/${encodeURIComponent(targetCalId)}/events`,
    { method: 'POST', body: JSON.stringify(payload) }
  );
  return created;
}

async function updateEvent({ calendarId, eventId, title, description, location, date, startMinutes, durationMinutes, isAllDay }) {
  const targetCalId = calendarId || 'primary';
  const payload = buildEventPayload({ title, description, location, date, startMinutes, durationMinutes, isAllDay });
  const updated = await apiRequest(
    `${CALENDAR_API}/calendars/${encodeURIComponent(targetCalId)}/events/${encodeURIComponent(eventId)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  );
  return updated;
}

async function deleteEvent({ calendarId, eventId }) {
  const targetCalId = calendarId || 'primary';
  await apiRequest(
    `${CALENDAR_API}/calendars/${encodeURIComponent(targetCalId)}/events/${encodeURIComponent(eventId)}`,
    { method: 'DELETE' }
  );
  return { ok: true };
}

module.exports = {
  getPublicStatus,
  saveCredentials,
  importCredentialsFile,
  updateCalendarPrefs,
  connect,
  disconnect,
  listCalendars,
  listEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  addICalFeed,
  removeICalFeed,
  toggleICalFeed,
  listICalEvents
};
