import {
  formatCountdown,
  getTodayKey,
  escapeHtml
} from '../utils/dates.js';
import { clampFocusMinutes, calculateFocusCoins } from '../utils/coins.js';

const MODE_LABELS = {
  focus: 'Focus Session',
  shortBreak: 'Short Break',
  longBreak: 'Long Break'
};

export function renderFocusView(container, app) {
  const { data, timer } = app;
  const pomo = data.settings.pomodoro;
  pomo.focus = clampFocusMinutes(pomo.focus);
  const fb = data.settings.focusBlocker || {
    enabled: true,
    silenceNotifications: true,
    dndShortcutOn: '',
    dndShortcutOff: '',
    apps: ['Roblox', 'Risk', 'Messages'],
    websites: ['setwithfriends.com', 'instagram.com', 'tiktok.com', 'snapchat.com']
  };
  if (typeof fb.silenceNotifications !== 'boolean') fb.silenceNotifications = true;
  data.settings.focusBlocker = fb;

  const isFocusingNow = Boolean(timer.running && timer.mode === 'focus');
  const isShieldLocked = Boolean(isFocusingNow && fb.enabled);
  const isSilencedNow = Boolean(isFocusingNow && fb.silenceNotifications);
  const heldCount = (app.heldNotifications || []).length;
  const today = getTodayKey();
  const sessionsToday = (data.focusStats.sessionsByDate && data.focusStats.sessionsByDate[today]) || 0;
  const minutesToday = (data.focusStats.minutesByDate && data.focusStats.minutesByDate[today]) || 0;

  const totalSecs = timer.totalSeconds || pomo.focus * 60;
  const sessionFocusMins = Math.round(totalSecs / 60);
  const sessionFocusCoins = timer.mode === 'focus' ? calculateFocusCoins(sessionFocusMins) : 0;
  const remainingSecs = timer.remainingSeconds;
  const progress = Math.max(0, Math.min(1, 1 - remainingSecs / totalSecs));
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const openTasks = data.tasks.filter((t) => !t.completed);
  const activeTask = data.tasks.find((t) => t.id === timer.activeTaskId);
  const cyclesGoal = pomo.cyclesBeforeLong || 4;
  const completedInCycle = sessionsToday % cyclesGoal;

  const ringColor = timer.mode === 'focus'
    ? 'var(--accent)'
    : timer.mode === 'shortBreak'
      ? '#10b981'
      : '#38bdf8';

  container.innerHTML = `
    <div class="focus-wrap">
      <!-- Mode Selector -->
      <div class="mode-switcher">
        <button class="mode-btn ${timer.mode === 'focus' ? 'active' : ''}" data-mode="focus">
          Focus (${pomo.focus}m)
        </button>
        <button class="mode-btn ${timer.mode === 'shortBreak' ? 'active' : ''}" data-mode="shortBreak">
          Short (${pomo.shortBreak}m)
        </button>
        <button class="mode-btn ${timer.mode === 'longBreak' ? 'active' : ''}" data-mode="longBreak">
          Long (${pomo.longBreak}m)
        </button>
      </div>

      <!-- Circular Progress Ring -->
      <div class="ring-container">
        <svg class="ring-svg" width="196" height="196" viewBox="0 0 196 196">
          <circle class="ring-track" cx="98" cy="98" r="${radius}"></circle>
          <circle
            id="focus-ring-progress"
            class="ring-progress"
            cx="98"
            cy="98"
            r="${radius}"
            style="stroke: ${ringColor}; stroke-dasharray: ${circumference}; stroke-dashoffset: ${dashOffset};"
          ></circle>
        </svg>

        <div class="ring-center">
          <div id="focus-digits" class="timer-digits">${formatCountdown(remainingSecs)}</div>
          <div class="timer-mode-label">${MODE_LABELS[timer.mode]}</div>
          ${timer.mode === 'focus' && sessionFocusCoins > 0 ? `
            <div class="focus-reward-pill" title="Scales linearly: 15🪙 per 25m focus (min 5m)">+${sessionFocusCoins}🪙</div>
          ` : ''}
          <div class="cycle-dots" title="${completedInCycle}/${cyclesGoal} focus sessions in current cycle">
            ${Array.from({ length: cyclesGoal }, (_, idx) => `
              <span class="cycle-dot ${idx < completedInCycle ? 'filled' : ''}"></span>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Controls -->
      <div class="focus-controls">
        <button id="focus-reset" class="btn" title="Reset timer">↺ Reset</button>
        <button id="focus-toggle" class="btn btn-primary focus-main-btn">
          ${timer.running ? '⏸ Pause' : '▶ Start Focus'}
        </button>
        <button id="focus-skip" class="btn" title="Skip to next phase">⏭ Skip</button>
      </div>

      <!-- Focus Shield (App, Website & Notification Quiet Mode) -->
      <div class="shield-card ${isShieldLocked || isSilencedNow ? 'locked' : ''}">
        <div class="shield-header">
          <div class="shield-title-wrap">
            <span>🛡️</span>
            <span class="shield-title">Focus Shield</span>
            <span class="shield-pill ${isShieldLocked || isSilencedNow ? 'locked' : (fb.enabled || fb.silenceNotifications) ? 'armed' : 'off'}">
              ${isShieldLocked || isSilencedNow ? 'ACTIVE' : (fb.enabled || fb.silenceNotifications) ? 'Ready' : 'Off'}
            </span>
          </div>
          <div style="display:flex; align-items:center; gap:7px;">
            <button id="btn-edit-shield" class="btn btn-sm" style="padding:2px 8px; font-size:11px;">Edit</button>
            <label class="switch" title="Lock distracting apps & sites during Focus">
              <input id="shield-toggle" type="checkbox" ${fb.enabled ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
        </div>

        <div class="shield-chips">
          <button
            type="button"
            id="btn-quick-silence"
            class="shield-chip"
            style="cursor:pointer; ${fb.silenceNotifications ? 'border-color:rgba(16,185,129,0.4); color:#34d399;' : ''}"
            title="Silence Mac notification pings (keeps Spotify playing!) & hold planner reminders until Focus ends"
          >
            ${fb.silenceNotifications
              ? (isSilencedNow ? `🔕 Alerts Silenced${heldCount > 0 ? ` (${heldCount} held)` : ''}` : '🔕 Silence Alerts')
              : '🔔 Alerts On'}
          </button>
          ${(fb.apps || []).map((a) => `
            <span class="shield-chip app">🔒 ${escapeHtml(a)}</span>
          `).join('')}
          ${(fb.websites || []).map((w) => `
            <span class="shield-chip site">🌐 ${escapeHtml(w)}</span>
          `).join('')}
        </div>
      </div>

      <!-- Active Task Picker -->
      <div class="focus-task-card">
        <div class="focus-task-header">
          <span>Focusing On</span>
          ${activeTask && !activeTask.completed ? `
            <button id="focus-complete-task" class="btn btn-sm" style="padding:2px 7px; font-size:10.5px;">✓ Done</button>
          ` : ''}
        </div>
        <select id="focus-task-select" class="select">
          <option value="">— Free Focus (no linked task) —</option>
          ${openTasks.map((t) => `
            <option value="${escapeHtml(t.id)}" ${t.id === timer.activeTaskId ? 'selected' : ''}>
              ${escapeHtml(t.title)}
            </option>
          `).join('')}
        </select>
      </div>

      <!-- Daily Stats -->
      <div class="focus-stats-grid">
        <div class="stat-card">
          <div class="stat-value">${sessionsToday}</div>
          <div class="stat-label">Sessions Today</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${minutesToday}m</div>
          <div class="stat-label">Focused Today</div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.setTimerMode(btn.dataset.mode);
    });
  });

  container.querySelector('#focus-toggle').addEventListener('click', () => {
    app.toggleTimer();
  });

  container.querySelector('#focus-reset').addEventListener('click', () => {
    app.resetTimer();
  });

  container.querySelector('#focus-skip').addEventListener('click', () => {
    app.skipTimerPhase();
  });

  container.querySelector('#shield-toggle').addEventListener('change', (e) => {
    fb.enabled = e.target.checked;
    app.syncFocusBlocker();
    app.saveAndRender();
    app.showToast(fb.enabled ? 'Focus Shield armed' : 'App/site lock disabled');
  });

  container.querySelector('#btn-quick-silence')?.addEventListener('click', () => {
    fb.silenceNotifications = !fb.silenceNotifications;
    app.syncFocusBlocker();
    app.saveAndRender();
    app.showToast(fb.silenceNotifications ? '🔕 Notifications will silence during Focus' : '🔔 Notifications left on');
  });

  container.querySelector('#btn-edit-shield').addEventListener('click', () => {
    openFocusShieldModal(app);
  });

  container.querySelector('#focus-task-select').addEventListener('change', (e) => {
    timer.activeTaskId = e.target.value || null;
    app.render();
  });

  const doneBtn = container.querySelector('#focus-complete-task');
  if (doneBtn && activeTask) {
    doneBtn.addEventListener('click', () => {
      app.toggleTaskComplete(activeTask);
      timer.activeTaskId = null;
      app.render();
    });
  }
}

function normalizeSiteInput(str) {
  let clean = String(str || '').trim().toLowerCase();
  clean = clean.replace(/^https?:\/\//, '').replace(/^www\./, '');
  clean = clean.split('/')[0].split('?')[0].split('#')[0].replace(/:\d+$/, '');
  if (clean && !clean.includes('.')) clean = `${clean}.com`;
  return clean;
}

export function openFocusShieldModal(app) {
  const fb = app.data.settings.focusBlocker;

  const renderModal = () => {
    const html = `
      <div style="display:flex; flex-direction:column; gap:12px;">
        <div style="font-size:11.5px; color:var(--text-secondary); line-height:1.45;">
          Apps and websites below are automatically locked while a <strong>Focus</strong> Pomodoro is running, and unlock on breaks or pause.
        </div>

        <!-- Quiet Mode / Notification Silencing -->
        <div class="settings-group" style="margin-bottom:0;">
          <div class="settings-row" style="padding-top:0;">
            <div>
              <div class="settings-label">🔕 Silence Notifications During Focus</div>
              <div class="settings-desc">Mutes Mac alert pings (Spotify stays on!) & holds planner reminders until break</div>
            </div>
            <label class="switch">
              <input id="fb-silence-toggle" type="checkbox" ${fb.silenceNotifications !== false ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <details style="margin-top:6px;">
            <summary style="cursor:pointer; font-size:11px; color:var(--text-secondary); font-weight:600;">
              Optional: Also hide visual Mac banners via Apple Shortcuts
            </summary>
            <div style="margin-top:7px; display:flex; flex-direction:column; gap:6px; font-size:11px; color:var(--text-muted);">
              <div>In the macOS <strong>Shortcuts</strong> app, make two 1-action shortcuts using <em>Set Focus</em> (Turn Do Not Disturb On / Off) and enter their names below:</div>
              <div class="form-grid-2">
                <input id="fb-dnd-on" class="input" type="text" placeholder="On shortcut (e.g. Focus On)" value="${escapeHtml(fb.dndShortcutOn || '')}" />
                <input id="fb-dnd-off" class="input" type="text" placeholder="Off shortcut (e.g. Focus Off)" value="${escapeHtml(fb.dndShortcutOff || '')}" />
              </div>
            </div>
          </details>
        </div>

        <!-- Blocked Apps -->
        <div class="form-field">
          <label>Locked Apps</label>
          <div style="display:flex; gap:6px;">
            <input id="fb-add-app-input" class="input" type="text" placeholder="App name (e.g. Discord, Steam)" />
            <button type="button" id="fb-add-app-btn" class="btn btn-primary btn-sm">Add</button>
          </div>
          <div class="shield-chips" style="margin-top:6px;">
            ${fb.apps.length === 0
              ? `<span style="font-size:11px; color:var(--text-muted);">No apps blocked</span>`
              : fb.apps.map((a, idx) => `
                  <span class="shield-chip app removable">
                    🔒 ${escapeHtml(a)}
                    <button type="button" class="chip-x" data-rm-app="${idx}" title="Remove">✕</button>
                  </span>
                `).join('')}
          </div>
        </div>

        <!-- Blocked Websites -->
        <div class="form-field">
          <label>Locked Websites (Chrome, Safari, Arc, Edge)</label>
          <div style="display:flex; gap:6px;">
            <input id="fb-add-site-input" class="input" type="text" placeholder="Domain (e.g. youtube.com, reddit.com)" />
            <button type="button" id="fb-add-site-btn" class="btn btn-primary btn-sm">Add</button>
          </div>
          <div class="shield-chips" style="margin-top:6px;">
            ${fb.websites.length === 0
              ? `<span style="font-size:11px; color:var(--text-muted);">No websites blocked</span>`
              : fb.websites.map((w, idx) => `
                  <span class="shield-chip site removable">
                    🌐 ${escapeHtml(w)}
                    <button type="button" class="chip-x" data-rm-site="${idx}" title="Remove">✕</button>
                  </span>
                `).join('')}
          </div>
        </div>

        <div class="modal-footer">
          <span></span>
          <button type="button" id="fb-done-btn" class="btn btn-primary">Done</button>
        </div>
      </div>
    `;

    app.openModal('Edit Focus Shield Blocklist', html, (body) => {
      const addApp = () => {
        const input = body.querySelector('#fb-add-app-input');
        const val = input.value.trim().replace(/\.app$/i, '');
        if (!val) return;
        if (!fb.apps.some((a) => a.toLowerCase() === val.toLowerCase())) {
          fb.apps.push(val);
          app.saveOnly();
          app.syncFocusBlocker();
        }
        renderModal();
      };

      const addSite = () => {
        const input = body.querySelector('#fb-add-site-input');
        const val = normalizeSiteInput(input.value);
        if (!val) return;
        if (!fb.websites.includes(val)) {
          fb.websites.push(val);
          app.saveOnly();
          app.syncFocusBlocker();
        }
        renderModal();
      };

      body.querySelector('#fb-add-app-btn').addEventListener('click', addApp);
      body.querySelector('#fb-add-app-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addApp(); }
      });

      body.querySelector('#fb-add-site-btn').addEventListener('click', addSite);
      body.querySelector('#fb-add-site-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addSite(); }
      });

      body.querySelectorAll('[data-rm-app]').forEach((btn) => {
        btn.addEventListener('click', () => {
          fb.apps.splice(Number(btn.dataset.rmApp), 1);
          app.saveOnly();
          app.syncFocusBlocker();
          renderModal();
        });
      });

      body.querySelectorAll('[data-rm-site]').forEach((btn) => {
        btn.addEventListener('click', () => {
          fb.websites.splice(Number(btn.dataset.rmSite), 1);
          app.saveOnly();
          app.syncFocusBlocker();
          renderModal();
        });
      });

      body.querySelector('#fb-silence-toggle')?.addEventListener('change', (e) => {
        fb.silenceNotifications = e.target.checked;
        app.saveOnly();
        app.syncFocusBlocker();
      });

      const saveShortcuts = () => {
        fb.dndShortcutOn = body.querySelector('#fb-dnd-on')?.value.trim() || '';
        fb.dndShortcutOff = body.querySelector('#fb-dnd-off')?.value.trim() || '';
        app.saveOnly();
        app.syncFocusBlocker();
      };
      body.querySelector('#fb-dnd-on')?.addEventListener('change', saveShortcuts);
      body.querySelector('#fb-dnd-off')?.addEventListener('change', saveShortcuts);

      body.querySelector('#fb-done-btn').addEventListener('click', () => {
        saveShortcuts();
        app.closeModal();
        app.render();
      });
    });
  };

  renderModal();
}

export function patchFocusTimerUI(container, timer) {
  const digits = container.querySelector('#focus-digits');
  const ring = container.querySelector('#focus-ring-progress');
  if (!digits || !ring) return;

  digits.textContent = formatCountdown(timer.remainingSeconds);
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, 1 - timer.remainingSeconds / (timer.totalSeconds || 1)));
  ring.style.strokeDashoffset = String(circumference * (1 - progress));
}
