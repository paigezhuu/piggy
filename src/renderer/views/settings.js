import { uid, escapeHtml, formatRelativeTime } from '../utils/dates.js';
import {
  MIN_FOCUS_MINUTES,
  MAX_FOCUS_MINUTES,
  clampFocusMinutes,
  calculateFocusCoins
} from '../utils/coins.js';

const ACCENT_SWATCHES = [
  '#6366f1',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6'
];

const SHORTCUT_OPTIONS = [
  ['CommandOrControl+Shift+P', '⌘⇧P (Default)'],
  ['CommandOrControl+Shift+Space', '⌘⇧Space'],
  ['Alt+Space', '⌥Space'],
  ['CommandOrControl+Alt+P', '⌘⌥P'],
  ['none', 'Disabled']
];

const SHORTCUT_SHORT = {
  'CommandOrControl+Shift+P': '⌘⇧P',
  'CommandOrControl+Shift+Space': '⌘⇧Space',
  'Alt+Space': '⌥Space',
  'CommandOrControl+Alt+P': '⌘⌥P',
  none: 'Off'
};

export function renderSettingsView(container, app) {
  const section = app.ui.settingsSection || null;

  if (!section) {
    renderSettingsMenu(container, app);
    return;
  }

  const TITLES = {
    cloud: '👤 Account & Cloud Sync',
    gcal: '📅 Google Calendar',
    projects: '📁 Projects & Categories',
    appearance: '🎨 Appearance & Top Bar',
    pomodoro: '🍅 Pomodoro & Focus',
    behavior: '⌨️ Behavior & Shortcuts',
    data: '💾 Data & App'
  };

  container.innerHTML = `
    <div class="settings-nav-header">
      <button id="btn-settings-menu-back" class="btn btn-sm">‹ Settings</button>
      <strong style="font-size:13px;">${TITLES[section] || 'Settings'}</strong>
      <span style="width:62px;"></span>
    </div>
    <div id="settings-sub-body"></div>
  `;

  container.querySelector('#btn-settings-menu-back').addEventListener('click', () => {
    app.ui.settingsSection = null;
    app.render();
  });

  const body = container.querySelector('#settings-sub-body');
  if (section === 'cloud') renderCloudSection(body, app);
  else if (section === 'gcal') renderGoogleCalendarSection(body, app);
  else if (section === 'projects') renderProjectsSection(body, app);
  else if (section === 'appearance') renderAppearanceSection(body, app);
  else if (section === 'pomodoro') renderPomodoroSection(body, app);
  else if (section === 'behavior') renderBehaviorSection(body, app);
  else if (section === 'data') renderDataSection(body, app);
}

function renderSettingsMenu(container, app) {
  const { data, gcal } = app;
  const s = data.settings;
  const gStatus = gcal.status || {};
  const icalCount = (gStatus.icalFeeds || []).filter((f) => f.enabled !== false).length;
  const syncedCount = (data.syncedEvents || []).length;

  let gcalSub = 'Not connected';
  if (gStatus.connected) gcalSub = `Live OAuth · ${gStatus.userEmail || 'Connected'}`;
  else if (icalCount > 0) gcalSub = `Live iCal · ${icalCount} calendar${icalCount === 1 ? '' : 's'}`;
  else if (syncedCount > 0) gcalSub = `${syncedCount} events merged`;

  const themeLabel = s.theme ? s.theme.charAt(0).toUpperCase() + s.theme.slice(1) : 'System';
  const visibleTabsCount = app.getVisibleTabs ? app.getVisibleTabs().length : 6;
  const fb = s.focusBlocker || { enabled: true, silenceNotifications: true };
  s.pomodoro.focus = clampFocusMinutes(s.pomodoro.focus);
  const pomoSub = `${s.pomodoro.focus}m / ${s.pomodoro.shortBreak}m / ${s.pomodoro.longBreak}m · +${calculateFocusCoins(s.pomodoro.focus)}🪙`;
  const behaviorSub = `${SHORTCUT_SHORT[s.shortcut] || s.shortcut} · ${s.soundEnabled ? 'Chimes on' : 'Muted'}`;

  const cloudStatus = (app.cloud && app.cloud.status) || {};
  let cloudSub = 'Sign in or create an account for cloud sync & ranks';
  if (cloudStatus.signedIn) {
    const acct = cloudStatus.user?.isAnonymous
      ? 'Guest account'
      : (cloudStatus.user?.email || 'Signed in');
    cloudSub = cloudStatus.syncing
      ? `Syncing… · ${acct}`
      : `${acct} · ${cloudStatus.leaderboardOptIn !== false ? 'Ranks on' : 'Ranks off'}`;
  }

  const uState = app.updateState || {};
  const dataSub = uState.updateAvailable
    ? `✨ Update v${uState.latestVersion} available · Backups`
    : `v${uState.currentVersion || '1.0.0'} · Updates, export, import`;

  const menuItems = [
    { id: 'cloud', icon: '👤', color: '#38bdf8', title: 'Account & Cloud Sync', sub: cloudSub },
    { id: 'gcal', icon: '📅', color: '#4285f4', title: 'Google Calendar', sub: gcalSub },
    { id: 'projects', icon: '📁', color: '#8b5cf6', title: 'Projects & Categories', sub: `${data.projects.length} project${data.projects.length === 1 ? '' : 's'}` },
    { id: 'appearance', icon: '🎨', color: '#ec4899', title: 'Appearance & Top Bar', sub: `${themeLabel} theme · ${visibleTabsCount} tabs shown` },
    { id: 'pomodoro', icon: '🍅', color: '#ef4444', title: 'Pomodoro & Focus', sub: pomoSub },
    { id: 'behavior', icon: '⌨️', color: '#10b981', title: 'Behavior & Shortcuts', sub: behaviorSub },
    { id: 'data', icon: '💾', color: '#f59e0b', title: 'Data & App', sub: dataSub }
  ];

  container.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
      <strong style="font-size:14px;">Settings</strong>
      <button id="btn-close-settings" class="btn btn-sm">Done</button>
    </div>

    <div class="settings-menu-list">
      ${menuItems.map((item) => `
        <button type="button" class="settings-menu-row" data-open-section="${item.id}">
          <span class="settings-menu-icon" style="background:${item.color}22;">${item.icon}</span>
          <div class="settings-menu-text">
            <div class="settings-menu-title">${escapeHtml(item.title)}</div>
            <div class="settings-menu-sub">${escapeHtml(item.sub)}</div>
          </div>
          <span class="settings-chevron">›</span>
        </button>
      `).join('')}
    </div>

    <div style="margin-top:12px;">
      <button id="btn-quit-menu" class="btn btn-danger btn-sm" style="width:100%;">Quit Planner</button>
    </div>
  `;

  container.querySelector('#btn-close-settings').addEventListener('click', () => {
    app.ui.showingSettings = false;
    app.ui.settingsSection = null;
    app.render();
  });

  container.querySelectorAll('[data-open-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.ui.settingsSection = btn.dataset.openSection;
      app.render();
    });
  });

  container.querySelector('#btn-quit-menu').addEventListener('click', () => {
    window.plannerAPI.quitApp();
  });
}

function renderCloudSection(container, app) {
  const status = (app.cloud && app.cloud.status) || {};
  const user = status.user || null;
  const authMode = app.ui.cloudAuthMode || 'signin'; // 'signin' | 'signup'

  if (!status.signedIn) {
    container.innerHTML = `
      <div class="settings-group" style="display:flex; flex-direction:column; gap:9px;">
        <div class="settings-desc">
          Sync your tasks, notes, wardrobe, and coins across devices via Firebase (<code>${escapeHtml(status.projectId || 'piggy-planner-cmtwl')}</code>), and join the Global Piggy Leaderboards.
        </div>

        <div class="mode-switcher" style="grid-template-columns: 1fr 1fr;">
          <button type="button" class="mode-btn ${authMode === 'signin' ? 'active' : ''}" data-cloud-auth-mode="signin">
            Sign In
          </button>
          <button type="button" class="mode-btn ${authMode === 'signup' ? 'active' : ''}" data-cloud-auth-mode="signup">
            Create Account
          </button>
        </div>

        <form id="cloud-auth-form" style="display:flex; flex-direction:column; gap:7px;">
          ${authMode === 'signup' ? `
            <div class="form-field">
              <label>Unique Username</label>
              <input id="cloud-display-name" class="input" type="text" minlength="2" maxlength="24" placeholder="e.g. paige (letters, numbers, . _ -)" required />
            </div>
          ` : ''}
          <div class="form-field">
            <label>Email</label>
            <input id="cloud-email" class="input" type="email" placeholder="you@example.com" required />
          </div>
          <div class="form-field">
            <label>Password</label>
            <input id="cloud-password" class="input" type="password" minlength="6" placeholder="At least 6 characters" required />
          </div>
          <div id="cloud-auth-error" class="hidden" style="font-size:11px; color:#f87171; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.28); border-radius:7px; padding:6px 8px; line-height:1.4;"></div>
          <button type="submit" id="cloud-auth-submit" class="btn btn-primary btn-sm">
            ${authMode === 'signup' ? 'Create Account & Sync' : 'Sign In & Sync'}
          </button>
        </form>

        <div style="display:flex; align-items:center; gap:8px; color:var(--text-muted); font-size:10.5px;">
          <span style="flex:1; height:1px; background:var(--border);"></span>
          <span>or</span>
          <span style="flex:1; height:1px; background:var(--border);"></span>
        </div>

        <button type="button" id="btn-cloud-guest" class="btn btn-gold btn-sm" style="width:100%;">
          🐷 Continue as Guest (Instant Backup & Ranks)
        </button>
      </div>
    `;

    container.querySelectorAll('[data-cloud-auth-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.ui.cloudAuthMode = btn.dataset.cloudAuthMode;
        app.render();
      });
    });

    container.querySelector('#cloud-auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = container.querySelector('#cloud-email').value.trim();
      const password = container.querySelector('#cloud-password').value;
      const displayName = container.querySelector('#cloud-display-name')?.value.trim() || '';
      const errBox = container.querySelector('#cloud-auth-error');
      const submitBtn = container.querySelector('#cloud-auth-submit');

      errBox.classList.add('hidden');
      submitBtn.disabled = true;
      submitBtn.textContent = authMode === 'signup' ? 'Creating account…' : 'Signing in…';

      const res = authMode === 'signup'
        ? await window.plannerAPI.cloud.signUpEmail({ email, password, displayName, plannerData: app.data })
        : await window.plannerAPI.cloud.signInEmail({ email, password });

      if (res && res.ok) {
        app.cloud.status = res.status;
        app.showToast(authMode === 'signup' ? '☁️ Account created — syncing…' : '☁️ Signed in — syncing…');
        await app.runCloudSmartSync(false, { preferCloud: authMode === 'signin' });
        app.render();
      } else {
        submitBtn.disabled = false;
        submitBtn.textContent = authMode === 'signup' ? 'Create Account & Sync' : 'Sign In & Sync';
        errBox.textContent = (res && res.error) || 'Authentication failed.';
        errBox.classList.remove('hidden');
      }
    });

    container.querySelector('#btn-cloud-guest').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Connecting…';
      const res = await window.plannerAPI.cloud.signInAnonymous(app.data);
      if (res && res.ok) {
        app.cloud.status = res.status;
        await app.pushCloudNow(true);
        app.showToast('🐷 Signed in as Guest & backed up!');
        app.render();
      } else {
        btn.disabled = false;
        btn.textContent = '🐷 Continue as Guest (Instant Backup & Ranks)';
        app.showToast((res && res.error) || 'Could not start guest session');
      }
    });
    return;
  }

  // Signed-in state
  const lastSyncText = status.syncing
    ? 'Syncing…'
    : status.lastSyncedAt
      ? `Last synced ${formatRelativeTime(status.lastSyncedAt)}`
      : 'Not synced yet';

  container.innerHTML = `
    <div class="settings-group" style="display:flex; flex-direction:column; gap:8px;">
      <div class="settings-row">
        <div style="min-width:0;">
          <div class="settings-label" style="display:flex; align-items:center; gap:6px;">
            <span class="dot" style="background:#10b981;"></span>
            <span>${user?.isAnonymous ? 'Guest Account' : 'Cloud Account'}</span>
          </div>
          <div class="settings-desc" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            ${escapeHtml(user?.email || (user?.displayName ? `@${user.displayName}` : `ID: ${(user?.uid || '').slice(0, 10)}…`))}
          </div>
        </div>
        <button type="button" id="btn-cloud-signout" class="btn btn-danger btn-sm">Sign Out</button>
      </div>

      ${user?.isAnonymous ? `
        <details class="cloud-upgrade-box">
          <summary style="cursor:pointer; font-size:11.5px; font-weight:600; color:#fbbf24;">
            ✨ Upgrade Guest to Email Account (sync across Macs)
          </summary>
          <form id="cloud-upgrade-form" style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
            <input id="up-name" class="input" type="text" maxlength="24" placeholder="Unique username (2–24 chars, optional)" value="${escapeHtml(user?.displayName || '')}" />
            <input id="up-email" class="input" type="email" placeholder="you@example.com" required />
            <input id="up-pass" class="input" type="password" minlength="6" placeholder="Create password (6+ chars)" required />
            <div id="up-err" class="hidden" style="font-size:11px; color:#f87171;"></div>
            <button type="submit" id="up-submit" class="btn btn-gold btn-sm">Link Email & Keep My Piggy</button>
          </form>
        </details>
      ` : ''}

      <div class="settings-row" style="padding-top:6px; border-top:1px solid var(--border);">
        <div style="min-width:0;">
          <div class="settings-label">Auto Cloud Sync</div>
          <div class="settings-desc">${escapeHtml(lastSyncText)} · <code>${escapeHtml(status.projectId || 'piggy-planner-cmtwl')}</code></div>
        </div>
        <button type="button" id="btn-cloud-sync-now" class="btn btn-primary btn-sm" ${status.syncing ? 'disabled' : ''}>
          ${status.syncing ? 'Syncing…' : '↻ Sync Now'}
        </button>
      </div>

      <div style="display:flex; gap:6px;">
        <button type="button" id="btn-cloud-push" class="btn btn-sm" style="flex:1;" ${status.syncing ? 'disabled' : ''}>
          ↑ Push Local
        </button>
        <button type="button" id="btn-cloud-pull" class="btn btn-sm" style="flex:1;" ${status.syncing ? 'disabled' : ''}>
          ↓ Pull Cloud
        </button>
      </div>
    </div>

    <div class="section-label">Global Leaderboards</div>
    <div class="settings-group" style="display:flex; flex-direction:column; gap:8px;">
      <div class="settings-row">
        <div>
          <div class="settings-label">Show on Global Leaderboards</div>
          <div class="settings-desc">Ranks your Coin Net Worth & Piggy Level publicly</div>
        </div>
        <label class="switch">
          <input id="set-lb-optin" type="checkbox" ${status.leaderboardOptIn !== false ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>

      <form id="cloud-profile-form" style="display:flex; flex-direction:column; gap:6px;">
        <div style="display:flex; gap:6px; align-items:flex-end;">
          <div class="form-field" style="flex:1;">
            <label>Unique Username / Handle</label>
            <input id="set-cloud-handle" class="input" type="text" maxlength="24" placeholder="e.g. paige (2–24 chars)" value="${escapeHtml(user?.displayName || '')}" />
          </div>
          <button type="submit" id="btn-save-cloud-handle" class="btn btn-sm" style="height:32px;">Save</button>
        </div>
        <div id="cloud-handle-error" class="hidden" style="font-size:11px; color:#f87171; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.28); border-radius:7px; padding:5px 8px; line-height:1.35;"></div>
      </form>

      <button type="button" id="btn-open-lb-from-settings" class="btn btn-gold btn-sm" style="width:100%;">
        🏆 View Global Leaderboards
      </button>
    </div>
  `;

  container.querySelector('#btn-cloud-signout').addEventListener('click', async () => {
    const res = await window.plannerAPI.cloud.signOut();
    if (res && res.ok) {
      app.cloud.status = res.status;
      app.cloud.leaderboard.entries = [];
      app.cloud.leaderboard.myEntry = null;
      app.showToast('Signed out of Firebase Cloud Sync');
      app.render();
    } else {
      app.showToast((res && res.error) || 'Could not sign out');
    }
  });

  container.querySelector('#cloud-upgrade-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = container.querySelector('#up-name').value.trim();
    const email = container.querySelector('#up-email').value.trim();
    const password = container.querySelector('#up-pass').value;
    const errEl = container.querySelector('#up-err');
    const submitBtn = container.querySelector('#up-submit');
    errEl.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Linking…';

    const res = await window.plannerAPI.cloud.upgradeGuest({
      email,
      password,
      displayName,
      plannerData: app.data
    });
    if (res && res.ok) {
      app.cloud.status = res.status;
      app.showToast('✨ Guest upgraded to Email account!');
      app.render();
    } else {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Link Email & Keep My Piggy';
      errEl.textContent = (res && res.error) || 'Could not link email.';
      errEl.classList.remove('hidden');
    }
  });

  container.querySelector('#btn-cloud-sync-now').addEventListener('click', () => {
    app.runCloudSmartSync(false);
  });

  container.querySelector('#btn-cloud-push').addEventListener('click', () => {
    app.pushCloudNow(false);
  });

  container.querySelector('#btn-cloud-pull').addEventListener('click', () => {
    app.pullCloudNow(false);
  });

  container.querySelector('#set-lb-optin').addEventListener('change', async (e) => {
    const optIn = e.target.checked;
    const res = await window.plannerAPI.cloud.updatePrefs({
      leaderboardOptIn: optIn,
      plannerData: app.data
    });
    if (res && res.ok) {
      app.cloud.status = res.status;
      app.showToast(optIn ? '🏆 Joined Global Leaderboards' : 'Removed from Global Leaderboards');
    } else {
      e.target.checked = !optIn;
      app.showToast((res && res.error) || 'Could not update leaderboard visibility');
    }
  });

  container.querySelector('#cloud-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = container.querySelector('#set-cloud-handle').value.trim();
    const errEl = container.querySelector('#cloud-handle-error');
    const saveBtn = container.querySelector('#btn-save-cloud-handle');
    errEl?.classList.add('hidden');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Checking…';
    }
    const res = await window.plannerAPI.cloud.updatePrefs({
      displayName,
      plannerData: app.data
    });
    if (res && res.ok) {
      app.cloud.status = res.status;
      app.showToast(displayName ? `Username set to @${res.status?.user?.displayName || displayName}` : 'Username cleared');
      app.render();
    } else {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save';
      }
      const msg = (res && res.error) || 'Could not update username';
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.remove('hidden');
      }
      app.showToast(msg);
    }
  });

  container.querySelector('#btn-open-lb-from-settings').addEventListener('click', () => {
    app.openLeaderboards();
  });
}

function renderGoogleCalendarSection(container, app) {
  const { data, gcal } = app;
  const gStatus = gcal.status || {};
  const icalFeeds = gStatus.icalFeeds || [];
  const syncedMeta = data.syncedCalendarMeta || {};
  const syncedCount = (data.syncedEvents || []).length;
  const writableCalendars = (gcal.calendars || []).filter((c) => c.writable);

  container.innerHTML = `
    <div class="settings-group">
      ${syncedCount > 0 ? `
        <div class="settings-row">
          <div style="min-width:0;">
            <div class="settings-label" style="display:flex; align-items:center; gap:6px;">
              <span class="dot" style="background:#10b981;"></span>
              <span>Merged Calendar Events</span>
            </div>
            <div class="settings-desc">
              ${escapeHtml(syncedMeta.accountEmail || 'Google Calendar')} · ${syncedCount} events loaded
            </div>
          </div>
          <button id="btn-open-gcal-web" class="btn btn-sm">↗ Open</button>
        </div>
      ` : ''}

      <div style="padding-top:${syncedCount > 0 ? '8px' : '2px'};">
        <div class="settings-label" style="margin-bottom:4px;">Live Auto-Sync via Private iCal Link</div>
        <div class="setup-steps">
          <div>1. Open Google Calendar Settings → click a calendar on the left.</div>
          <div>2. Scroll to <strong>Integrate calendar</strong> → copy <strong>Secret address in iCal format</strong> (contains <code>/private-...</code>, <em>not</em> Public address).</div>
          <div>3. Paste the <code>.ics</code> link below — auto-syncs every 5 min!</div>
          <div style="padding-top:3px;">
            <button type="button" id="btn-open-gcal-settings" class="btn btn-sm" style="width:100%;">
              ↗ Open Google Calendar Settings
            </button>
          </div>
        </div>

        ${icalFeeds.length > 0 ? `
          <div style="margin-bottom:8px;">
            ${icalFeeds.map((f) => `
              <div class="cal-check-row">
                <label class="cal-check-label">
                  <input type="checkbox" class="ical-feed-toggle" data-feed-id="${escapeHtml(f.id)}" ${f.enabled ? 'checked' : ''} />
                  <span class="dot" style="background:${escapeHtml(f.color)}"></span>
                  <span class="cal-check-name">${escapeHtml(f.name)}</span>
                </label>
                <button class="tiny-btn danger ical-feed-remove" data-feed-id="${escapeHtml(f.id)}" title="Remove feed">✕</button>
              </div>
            `).join('')}
            <div style="padding-top:6px;">
              <button type="button" id="btn-sync-ical-now" class="btn btn-sm" style="width:100%;" ${gcal.loading ? 'disabled' : ''}>
                ${gcal.loading ? 'Syncing…' : '↻ Sync iCal Feeds Now'}
              </button>
            </div>
          </div>
        ` : ''}

        <form id="ical-add-form" style="display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; gap:6px;">
            <input id="ical-name" class="input" type="text" placeholder="Calendar name (e.g. School)" style="flex:1;" required />
            <input id="ical-color" class="input" type="color" value="#4986e7" style="width:42px; height:32px; padding:2px;" title="Calendar color" />
          </div>
          <input id="ical-url" class="input" type="url" placeholder="https://calendar.google.com/calendar/ical/.../private-.../basic.ics" required />
          <div id="ical-error-msg" class="hidden" style="font-size:11px; color:#f87171; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.28); border-radius:7px; padding:6px 8px; line-height:1.4;"></div>
          <button type="submit" id="ical-add-submit" class="btn btn-primary btn-sm">+ Add Live Calendar Link</button>
        </form>
      </div>

      <details style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border);" ${gStatus.connected ? 'open' : ''}>
        <summary style="cursor:pointer; font-size:11.5px; font-weight:600; color:var(--text-secondary);">
          Advanced: Direct Two-Way API (Google Cloud OAuth)
        </summary>
        <div style="margin-top:8px;">
          ${gStatus.connected ? `
            <div class="settings-row">
              <div style="min-width:0;">
                <div class="settings-label" style="display:flex; align-items:center; gap:6px;">
                  <span class="dot" style="background:#10b981;"></span>
                  <span>OAuth Connected</span>
                </div>
                <div class="settings-desc" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                  ${escapeHtml(gStatus.userEmail || 'Google Account')}
                </div>
              </div>
              <div style="display:flex; gap:5px;">
                <button id="btn-set-gcal-sync" class="btn btn-sm" ${gcal.loading ? 'disabled' : ''}>↻ Sync</button>
                <button id="btn-set-gcal-disconnect" class="btn btn-danger btn-sm">Disconnect</button>
              </div>
            </div>

            ${gcal.calendars && gcal.calendars.length > 0 ? `
              <div style="padding-top:8px;">
                <div class="settings-desc" style="margin-bottom:4px; font-weight:600;">Visible Calendars</div>
                ${gcal.calendars.map((c) => {
                  const checked = (gStatus.selectedCalendarIds || []).includes(c.id)
                    || (c.primary && (gStatus.selectedCalendarIds || []).includes('primary'));
                  return `
                    <div class="cal-check-row">
                      <label class="cal-check-label">
                        <input type="checkbox" class="gcal-cal-toggle" data-cal-id="${escapeHtml(c.id)}" ${checked ? 'checked' : ''} />
                        <span class="dot" style="background:${escapeHtml(c.backgroundColor)}"></span>
                        <span class="cal-check-name">${escapeHtml(c.summary)}</span>
                      </label>
                      ${!c.writable ? `<span style="font-size:10px; color:var(--text-muted);">read-only</span>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>

              ${writableCalendars.length > 0 ? `
                <div class="settings-row" style="margin-top:4px;">
                  <div class="settings-label">Default Calendar</div>
                  <select id="set-gcal-default" class="mini-select" style="max-width:170px;">
                    ${writableCalendars.map((c) => `
                      <option value="${escapeHtml(c.id)}" ${gStatus.defaultCalendarId === c.id || (gStatus.defaultCalendarId === 'primary' && c.primary) ? 'selected' : ''}>
                        ${escapeHtml(c.summary)}
                      </option>
                    `).join('')}
                  </select>
                </div>
              ` : ''}
            ` : ''}
          ` : `
            <div style="display:flex; flex-direction:column; gap:7px;">
              <div style="display:flex; gap:6px;">
                <button type="button" id="btn-open-gcloud" class="btn btn-sm" style="flex:1;">↗ Cloud Console</button>
                <button type="button" id="btn-import-gcal-json" class="btn btn-sm" style="flex:1;">📄 Import JSON</button>
              </div>

              <div class="form-field">
                <label>OAuth Client ID</label>
                <input id="set-gcal-client-id" class="input" type="text" placeholder="xxxx.apps.googleusercontent.com" value="${escapeHtml(gStatus.clientId || '')}" />
              </div>

              <div class="form-field">
                <label>OAuth Client Secret ${gStatus.hasClientSecret ? '(saved)' : ''}</label>
                <input id="set-gcal-client-secret" class="input" type="password" placeholder="${gStatus.hasClientSecret ? '••••••••••••' : 'GOCSPX-...'}" />
              </div>

              <div style="display:flex; gap:6px;">
                <button type="button" id="btn-save-gcal-creds" class="btn btn-sm" style="flex:1;">Save Keys</button>
                <button type="button" id="btn-connect-gcal" class="btn btn-primary btn-sm" style="flex:1.4;">Sign in with Google</button>
              </div>
            </div>
          `}
        </div>
      </details>
    </div>
  `;

  container.querySelector('#btn-open-gcal-web')?.addEventListener('click', () => {
    window.plannerAPI.openExternal('https://calendar.google.com');
  });
  container.querySelector('#btn-open-gcal-settings')?.addEventListener('click', () => {
    window.plannerAPI.openExternal('https://calendar.google.com/calendar/u/0/r/settings');
  });
  container.querySelector('#btn-sync-ical-now')?.addEventListener('click', () => {
    app.syncGoogleCalendar(false);
  });

  container.querySelector('#ical-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = container.querySelector('#ical-name').value.trim();
    const color = container.querySelector('#ical-color').value || '#4986e7';
    const url = container.querySelector('#ical-url').value.trim();
    const errBox = container.querySelector('#ical-error-msg');
    const submitBtn = container.querySelector('#ical-add-submit');

    errBox.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Checking link…';

    const res = await window.plannerAPI.gcal.addICalFeed({ name, url, color });
    if (res.ok) {
      app.gcal.status = res.status;
      app.showToast(`Added "${name}" — syncing…`);
      await app.syncGoogleCalendar(false);
    } else {
      submitBtn.disabled = false;
      submitBtn.textContent = '+ Add Live Calendar Link';
      errBox.textContent = res.error || 'Could not add calendar link';
      errBox.classList.remove('hidden');
    }
  });

  container.querySelectorAll('.ical-feed-toggle').forEach((cb) => {
    cb.addEventListener('change', async () => {
      app.gcal.status = await window.plannerAPI.gcal.toggleICalFeed({
        id: cb.dataset.feedId,
        enabled: cb.checked
      });
      app.syncGoogleCalendar(true);
    });
  });

  container.querySelectorAll('.ical-feed-remove').forEach((btn) => {
    btn.addEventListener('click', async () => {
      app.gcal.status = await window.plannerAPI.gcal.removeICalFeed(btn.dataset.feedId);
      app.showToast('Calendar link removed');
      app.syncGoogleCalendar(true);
      app.render();
    });
  });

  if (gStatus.connected) {
    container.querySelector('#btn-set-gcal-sync')?.addEventListener('click', () => app.syncGoogleCalendar(false));
    container.querySelector('#btn-set-gcal-disconnect')?.addEventListener('click', async () => {
      app.gcal.status = await window.plannerAPI.gcal.disconnect();
      app.gcal.oauthEvents = [];
      app.gcal.calendars = [];
      app.gcal.windowStart = null;
      app.gcal.windowEnd = null;
      app.render();
      app.showToast('Google Calendar disconnected');
    });
    container.querySelectorAll('.gcal-cal-toggle').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const checkedIds = [...container.querySelectorAll('.gcal-cal-toggle')]
          .filter((el) => el.checked)
          .map((el) => el.dataset.calId);
        if (checkedIds.length === 0) {
          cb.checked = true;
          app.showToast('Keep at least one calendar enabled');
          return;
        }
        app.gcal.status = await window.plannerAPI.gcal.updatePrefs({ selectedCalendarIds: checkedIds });
        app.syncGoogleCalendar(true);
      });
    });
    container.querySelector('#set-gcal-default')?.addEventListener('change', async (e) => {
      app.gcal.status = await window.plannerAPI.gcal.updatePrefs({ defaultCalendarId: e.target.value });
      app.showToast('Default calendar updated');
    });
  } else {
    container.querySelector('#btn-open-gcloud')?.addEventListener('click', () => {
      window.plannerAPI.openExternal('https://console.cloud.google.com/apis/credentials');
    });
    container.querySelector('#btn-import-gcal-json')?.addEventListener('click', async () => {
      const res = await window.plannerAPI.gcal.importCredentials();
      if (res.canceled) return;
      if (res.error) app.showToast(res.error);
      else if (res.status) {
        app.gcal.status = res.status;
        app.render();
        app.showToast('Credentials imported — click Sign in with Google');
      }
    });
    const saveCredsFromInputs = async () => {
      const clientId = container.querySelector('#set-gcal-client-id')?.value.trim() || '';
      const clientSecret = container.querySelector('#set-gcal-client-secret')?.value.trim() || '';
      app.gcal.status = await window.plannerAPI.gcal.saveCredentials({ clientId, clientSecret });
      return app.gcal.status;
    };
    container.querySelector('#btn-save-gcal-creds')?.addEventListener('click', async () => {
      const status = await saveCredsFromInputs();
      if (!status.hasCredentials) app.showToast('Enter a valid Google OAuth Client ID');
      else {
        app.render();
        app.showToast('Google credentials saved');
      }
    });
    container.querySelector('#btn-connect-gcal')?.addEventListener('click', async () => {
      const btn = container.querySelector('#btn-connect-gcal');
      const status = await saveCredsFromInputs();
      if (!status.hasCredentials) {
        app.showToast('Import client_secret.json or paste Client ID first');
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Waiting for browser…';
      const res = await window.plannerAPI.gcal.connect();
      if (res.ok) {
        app.gcal.status = res.status;
        app.showToast('Connected to Google Calendar!');
        await app.syncGoogleCalendar(true);
      } else {
        btn.disabled = false;
        btn.textContent = 'Sign in with Google';
        app.showToast(res.error || 'Could not connect');
      }
    });
  }
}

function renderProjectsSection(container, app) {
  const { data } = app;
  container.innerHTML = `
    <div class="settings-group">
      ${data.projects.map((p) => `
        <div class="project-row" data-proj-id="${escapeHtml(p.id)}">
          <div class="project-info">
            <span class="dot" style="width:10px; height:10px; background:${escapeHtml(p.color)}"></span>
            <span>${escapeHtml(p.icon || '📁')}</span>
            <span style="font-weight:600;">${escapeHtml(p.name)}</span>
          </div>
          <div style="display:flex; gap:3px;">
            <button class="tiny-btn" data-proj-action="edit" title="Edit project">✎</button>
            ${data.projects.length > 1 ? `
              <button class="tiny-btn danger" data-proj-action="delete" title="Delete project">✕</button>
            ` : ''}
          </div>
        </div>
      `).join('')}

      <div style="padding-top:8px;">
        <button id="btn-add-project" class="btn btn-primary btn-sm" style="width:100%;">+ Add Project / Category</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-add-project').addEventListener('click', () => openProjectModal(app, null));
  container.querySelectorAll('.project-row').forEach((row) => {
    const proj = data.projects.find((p) => p.id === row.dataset.projId);
    if (!proj) return;
    row.querySelectorAll('[data-proj-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.projAction;
        if (act === 'edit') {
          openProjectModal(app, proj);
        } else if (act === 'delete') {
          const fallbackId = data.projects.find((p) => p.id !== proj.id)?.id || '';
          data.tasks.forEach((t) => { if (t.projectId === proj.id) t.projectId = fallbackId; });
          data.blocks.forEach((b) => { if (b.projectId === proj.id) b.projectId = fallbackId; });
          data.projects = data.projects.filter((p) => p.id !== proj.id);
          if (app.ui.selectedProject === proj.id) app.ui.selectedProject = 'all';
          app.saveAndRender();
          app.showToast('Project removed');
        }
      });
    });
  });
}

function renderAppearanceSection(container, app) {
  const s = app.data.settings;
  const visibleTabs = app.getVisibleTabs ? app.getVisibleTabs() : ['piggy', 'tasks', 'schedule', 'focus', 'budget', 'notes'];
  const visibleSet = new Set(visibleTabs);
  const TAB_META = [
    { id: 'piggy', icon: '👤', name: 'Piggy Profile', desc: 'Shop, Daily Deals, Closet, Ranks & Coins' },
    { id: 'tasks', icon: '✓', name: 'Tasks', desc: 'Daily to-dos, AI coins & recurring habits' },
    { id: 'schedule', icon: '📅', name: 'Schedule', desc: 'Time blocks & Google Calendar timeline' },
    { id: 'focus', icon: '⏱', name: 'Focus', desc: 'Pomodoro timer & Focus Shield' },
    { id: 'budget', icon: '💵', name: 'Budget', desc: 'Monthly spending & transactions' },
    { id: 'notes', icon: '📝', name: 'Notes', desc: 'Quick scratchpad & saved notes' }
  ];

  container.innerHTML = `
    <div class="section-label" style="margin-top:0;">Theme & Accent</div>
    <div class="settings-group">
      <div class="settings-row">
        <div>
          <div class="settings-label">Theme</div>
          <div class="settings-desc">Match macOS or force Dark / Light</div>
        </div>
        <select id="set-theme" class="mini-select">
          <option value="system" ${s.theme === 'system' ? 'selected' : ''}>System</option>
          <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark</option>
          <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light</option>
        </select>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Accent Color</div>
          <div class="settings-desc">Highlights buttons & active tabs</div>
        </div>
        <div class="swatch-row">
          ${ACCENT_SWATCHES.map((hex) => `
            <button
              class="swatch ${s.accent === hex ? 'active' : ''}"
              style="background:${hex}"
              data-accent="${hex}"
              title="${hex}"
            ></button>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="section-label">Top Navigation Bar</div>
    <div class="settings-group">
      <div class="settings-desc" style="margin-bottom:6px;">
        Choose which tabs appear in the top bar (at least one must stay visible).
      </div>
      ${TAB_META.map((tab) => `
        <div class="settings-row">
          <div>
            <div class="settings-label">${tab.icon} ${escapeHtml(tab.name)}</div>
            <div class="settings-desc">${escapeHtml(tab.desc)}</div>
          </div>
          <label class="switch">
            <input type="checkbox" class="set-visible-tab" data-tab-toggle="${tab.id}" ${visibleSet.has(tab.id) ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
      `).join('')}
    </div>
  `;

  container.querySelector('#set-theme').addEventListener('change', (e) => {
    s.theme = e.target.value;
    app.applyTheme();
    app.saveOnly();
  });

  container.querySelectorAll('[data-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      s.accent = btn.dataset.accent;
      app.applyTheme();
      app.saveAndRender();
    });
  });

  container.querySelectorAll('.set-visible-tab').forEach((cb) => {
    cb.addEventListener('change', () => {
      const checkedTabs = [...container.querySelectorAll('.set-visible-tab')]
        .filter((el) => el.checked)
        .map((el) => el.dataset.tabToggle);
      if (checkedTabs.length === 0) {
        cb.checked = true;
        app.showToast('Keep at least one tab in the top bar');
        return;
      }
      s.visibleTabs = checkedTabs;
      if (!checkedTabs.includes(app.ui.activeTab)) {
        app.ui.activeTab = checkedTabs[0];
      }
      app.updateFooterHint();
      app.saveAndRender();
    });
  });
}

function renderPomodoroSection(container, app) {
  const s = app.data.settings;
  s.pomodoro.focus = clampFocusMinutes(s.pomodoro.focus);
  const fb = s.focusBlocker || { enabled: true, silenceNotifications: true };
  s.focusBlocker = fb;
  const focusReward = calculateFocusCoins(s.pomodoro.focus);

  container.innerHTML = `
    <div class="section-label" style="margin-top:0;">Timer Durations (minutes)</div>
    <div class="settings-group">
      <div class="form-grid-2" style="grid-template-columns: repeat(3, 1fr); gap:8px;">
        <div class="form-field">
          <label>Focus (min ${MIN_FOCUS_MINUTES}m)</label>
          <input id="set-pomo-focus" class="input" type="number" min="${MIN_FOCUS_MINUTES}" max="${MAX_FOCUS_MINUTES}" value="${s.pomodoro.focus}" />
        </div>
        <div class="form-field">
          <label>Short Break</label>
          <input id="set-pomo-short" class="input" type="number" min="1" max="60" value="${s.pomodoro.shortBreak}" />
        </div>
        <div class="form-field">
          <label>Long Break</label>
          <input id="set-pomo-long" class="input" type="number" min="1" max="90" value="${s.pomodoro.longBreak}" />
        </div>
      </div>
      <div id="pomo-reward-preview" style="margin-top:8px; font-size:11px; color:var(--text-secondary); display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <span>Focus reward scales linearly (15🪙 / 25m)</span>
        <strong style="color:#fbbf24; font-family:var(--font-mono);">+${focusReward}🪙 / ${s.pomodoro.focus}m</strong>
      </div>
    </div>

    <div class="section-label">Focus Shield & Quiet Mode</div>
    <div class="settings-group">
      <div class="settings-row">
        <div>
          <div class="settings-label">Lock Distracting Apps & Sites</div>
          <div class="settings-desc">${(fb.apps || []).length} apps · ${(fb.websites || []).length} sites</div>
        </div>
        <label class="switch">
          <input id="set-fb-enabled" type="checkbox" ${fb.enabled ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Silence Notifications During Focus</div>
          <div class="settings-desc">Mutes Mac alert pings (Spotify keeps playing)</div>
        </div>
        <label class="switch">
          <input id="set-fb-silence" type="checkbox" ${fb.silenceNotifications !== false ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>
    </div>
  `;

  const updatePomo = () => {
    const focusInput = container.querySelector('#set-pomo-focus');
    const shortInput = container.querySelector('#set-pomo-short');
    const longInput = container.querySelector('#set-pomo-long');
    const rawFocus = Number(focusInput.value);
    const clampedFocus = clampFocusMinutes(Number.isFinite(rawFocus) && focusInput.value !== '' ? rawFocus : 25);
    if (focusInput.value !== '' && rawFocus < MIN_FOCUS_MINUTES) {
      app.showToast(`Minimum focus session is ${MIN_FOCUS_MINUTES} minutes`);
    }
    s.pomodoro.focus = clampedFocus;
    s.pomodoro.shortBreak = Math.max(1, Math.min(60, Math.round(Number(shortInput.value)) || 5));
    s.pomodoro.longBreak = Math.max(1, Math.min(90, Math.round(Number(longInput.value)) || 15));
    focusInput.value = String(s.pomodoro.focus);
    shortInput.value = String(s.pomodoro.shortBreak);
    longInput.value = String(s.pomodoro.longBreak);

    const preview = container.querySelector('#pomo-reward-preview strong');
    if (preview) {
      preview.textContent = `+${calculateFocusCoins(s.pomodoro.focus)}🪙 / ${s.pomodoro.focus}m`;
    }
    if (!app.timer.running) app.resetTimer(false);
    app.saveOnly();
  };
  ['#set-pomo-focus', '#set-pomo-short', '#set-pomo-long'].forEach((id) => {
    container.querySelector(id).addEventListener('change', updatePomo);
  });

  container.querySelector('#set-fb-enabled').addEventListener('change', (e) => {
    fb.enabled = e.target.checked;
    app.syncFocusBlocker();
    app.saveOnly();
  });

  container.querySelector('#set-fb-silence').addEventListener('change', (e) => {
    fb.silenceNotifications = e.target.checked;
    app.syncFocusBlocker();
    app.saveOnly();
  });
}

function renderBehaviorSection(container, app) {
  const s = app.data.settings;
  container.innerHTML = `
    <div class="settings-group">
      <div class="settings-row">
        <div>
          <div class="settings-label">Global Toggle Shortcut</div>
          <div class="settings-desc">Open or hide popup from anywhere</div>
        </div>
        <select id="set-shortcut" class="mini-select">
          ${SHORTCUT_OPTIONS.map(([val, label]) => `
            <option value="${val}" ${s.shortcut === val ? 'selected' : ''}>${label}</option>
          `).join('')}
        </select>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Show Task Count in Menu Bar</div>
          <div class="settings-desc">Display open task number next to icon</div>
        </div>
        <label class="switch">
          <input id="set-tray-count" type="checkbox" ${s.showTrayCount ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Sound Chimes</div>
          <div class="settings-desc">Play gentle chimes on coins, timers & alerts</div>
        </div>
        <label class="switch">
          <input id="set-sound" type="checkbox" ${s.soundEnabled ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>

      <div class="settings-row">
        <div>
          <div class="settings-label">Launch at Login</div>
          <div class="settings-desc">Start in menu bar when your Mac boots</div>
        </div>
        <label class="switch">
          <input id="set-login" type="checkbox" ${s.launchAtLogin ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>
    </div>
  `;

  container.querySelector('#set-shortcut').addEventListener('change', async (e) => {
    const accel = e.target.value;
    const res = await window.plannerAPI.setShortcut(accel);
    if (res.ok) {
      s.shortcut = accel;
      app.saveOnly();
      app.updateFooterHint();
      app.showToast('Shortcut updated');
    } else {
      app.showToast(res.error || 'Could not register shortcut');
      e.target.value = s.shortcut;
    }
  });

  container.querySelector('#set-tray-count').addEventListener('change', (e) => {
    s.showTrayCount = e.target.checked;
    app.saveOnly();
    app.syncTrayStatus();
  });

  container.querySelector('#set-sound').addEventListener('change', (e) => {
    s.soundEnabled = e.target.checked;
    app.saveOnly();
  });

  container.querySelector('#set-login').addEventListener('change', async (e) => {
    s.launchAtLogin = e.target.checked;
    await window.plannerAPI.setLaunchAtLogin(s.launchAtLogin);
    app.saveOnly();
    app.showToast(s.launchAtLogin ? 'Will launch at login' : 'Launch at login disabled');
  });
}

function renderDataSection(container, app) {
  const { data } = app;
  const u = app.updateState || {};
  const installLabel = app.getUpdateStageLabel ? app.getUpdateStageLabel(u.installStage) : 'Updating…';
  const checkedText = u.installing
    ? `${installLabel} (v${u.latestVersion})`
    : u.checking
      ? 'Checking for updates…'
      : u.error
        ? `Check failed: ${u.error}`
        : u.updateAvailable
          ? (u.canOtaUpdate
              ? `⚡ Instant update v${u.latestVersion} ready${u.otaSizeFormatted ? ` (${u.otaSizeFormatted})` : ''} — no .dmg needed!`
              : `✨ Piggy v${u.latestVersion} is ready to download${u.sizeFormatted ? ` (${u.sizeFormatted})` : ''}!`)
          : u.checkedAt
            ? `Up to date · Checked ${formatRelativeTime(u.checkedAt)}`
            : 'Checks automatically when Piggy launches';

  container.innerHTML = `
    <div class="section-label" style="margin-top:0;">App Updates</div>
    <div class="settings-group" style="display:flex; flex-direction:column; gap:8px;">
      <div class="settings-row">
        <div style="min-width:0;">
          <div class="settings-label">Piggy v${escapeHtml(u.currentVersion || '1.0.0')}${u.otaActive ? ' <span style="font-size:10px; color:#34d399; font-weight:700;">· ⚡ OTA</span>' : ''}</div>
          <div class="settings-desc">${escapeHtml(checkedText)}</div>
        </div>
        <button id="btn-check-updates" class="btn btn-sm" ${(u.checking || u.installing) ? 'disabled' : ''}>
          ${u.checking ? 'Checking…' : '↻ Check'}
        </button>
      </div>
      ${u.updateAvailable ? `
        <div style="display:flex; gap:6px;">
          ${u.canOtaUpdate ? `
            <button id="btn-install-ota" class="btn btn-gold btn-sm" style="flex:1.5;" ${u.installing ? 'disabled' : ''}>
              ${u.installing ? escapeHtml(installLabel) : `⚡ Update & Restart (v${escapeHtml(u.latestVersion)})`}
            </button>
          ` : `
            <button id="btn-download-update" class="btn btn-gold btn-sm" style="flex:1.4;">
              ⬇ Download v${escapeHtml(u.latestVersion)} (.dmg)
            </button>
          `}
          <button id="btn-update-page" class="btn btn-sm" style="flex:1;" ${u.installing ? 'disabled' : ''}>
            ↗ Release Notes
          </button>
        </div>
      ` : ''}
    </div>

    <div class="section-label">Local Backup</div>
    <div class="settings-group" style="display:flex; flex-direction:column; gap:8px;">
      <div class="settings-desc">
        All your tasks, notes, pig wardrobe, and budget transactions are saved locally on your Mac.
      </div>
      <div style="display:flex; gap:6px;">
        <button id="btn-export" class="btn btn-sm" style="flex:1;">↓ Export Backup (JSON)</button>
        <button id="btn-import" class="btn btn-sm" style="flex:1;">↑ Import Backup</button>
      </div>
      <div style="display:flex; gap:6px; padding-top:4px; border-top:1px solid var(--border);">
        <button id="btn-quit-app" class="btn btn-danger btn-sm" style="width:100%;">Quit Planner</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-check-updates')?.addEventListener('click', () => {
    app.checkForUpdatesManual();
  });

  container.querySelector('#btn-install-ota')?.addEventListener('click', () => {
    app.installOtaUpdate();
  });

  container.querySelector('#btn-download-update')?.addEventListener('click', () => {
    window.plannerAPI.openExternal(u.downloadUrl || u.pageUrl || 'https://piggy-planner-cmtwl.web.app');
    app.showToast(`Downloading Piggy v${u.latestVersion}…`);
  });

  container.querySelector('#btn-update-page')?.addEventListener('click', () => {
    window.plannerAPI.openExternal(u.releaseNotesUrl || u.pageUrl || 'https://piggy-planner-cmtwl.web.app');
  });

  container.querySelector('#btn-export').addEventListener('click', async () => {
    const res = await window.plannerAPI.exportData(data);
    if (!res.canceled) app.showToast('Backup exported');
  });

  container.querySelector('#btn-import').addEventListener('click', async () => {
    const res = await window.plannerAPI.importData();
    if (!res.canceled && res.data) {
      app.data = res.data;
      app.applyTheme();
      app.render();
      app.showToast('Backup imported');
    }
  });

  container.querySelector('#btn-quit-app').addEventListener('click', () => {
    window.plannerAPI.quitApp();
  });
}

function openProjectModal(app, existing) {
  const { data } = app;
  const isEditing = Boolean(existing);
  const proj = existing || { name: '', icon: '📁', color: '#6366f1' };

  const html = `
    <form id="proj-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-field">
        <label>Project Name</label>
        <input id="pf-name" class="input" type="text" placeholder="e.g. Side Project, Fitness, Errands" value="${escapeHtml(proj.name)}" required />
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label>Emoji / Icon</label>
          <input id="pf-icon" class="input" type="text" maxlength="4" value="${escapeHtml(proj.icon)}" />
        </div>
        <div class="form-field">
          <label>Color</label>
          <input id="pf-color" class="input" type="color" style="height:33px; padding:2px;" value="${escapeHtml(proj.color)}" />
        </div>
      </div>

      <div class="modal-footer">
        <span></span>
        <div style="display:flex; gap:6px;">
          <button type="button" id="pf-cancel" class="btn">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEditing ? 'Save' : 'Create'}</button>
        </div>
      </div>
    </form>
  `;

  app.openModal(isEditing ? 'Edit Project' : 'New Project', html, (body) => {
    body.querySelector('#pf-name').focus();
    body.querySelector('#pf-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#proj-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = body.querySelector('#pf-name').value.trim();
      if (!name) return;
      const icon = body.querySelector('#pf-icon').value.trim() || '📁';
      const color = body.querySelector('#pf-color').value || '#6366f1';

      if (isEditing) {
        existing.name = name;
        existing.icon = icon;
        existing.color = color;
      } else {
        data.projects.push({ id: uid('proj'), name, icon, color });
      }

      app.closeModal();
      app.saveAndRender();
      app.showToast(isEditing ? 'Project updated' : 'Project added');
    });
  });
}
