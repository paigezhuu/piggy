import {
  getTodayKey,
  shiftDateKey,
  parseDateKey,
  formatHeaderDate,
  formatFriendlyDate,
  formatCountdown,
  minutesToTimeStr,
  hexToRgba,
  escapeHtml,
  uid,
  computeNextRecurrenceDate,
  isWeekdayDateKey,
  getRecurrenceLabel
} from './utils/dates.js';
import { playChime } from './utils/sound.js';
import { renderTasksView } from './views/tasks.js';
import { renderScheduleView, openBlockModal } from './views/schedule.js';
import { renderFocusView, patchFocusTimerUI } from './views/focus.js';
import { renderNotesView } from './views/notes.js';
import { renderSettingsView } from './views/settings.js';
import { renderPiggyView } from './views/piggy.js';
import { renderBudgetView } from './views/budget.js';
import {
  calculateTaskCoins,
  clampFocusMinutes,
  calculateFocusCoins,
  MIN_FOCUS_MINUTES
} from './utils/coins.js';
import { renderPigSVG } from './utils/pigCostumes.js';

const DEFAULT_VISIBLE_TABS = ['piggy', 'tasks', 'schedule', 'focus', 'budget', 'notes'];

const SHORTCUT_DISPLAY = {
  'CommandOrControl+Shift+P': '⌘⇧P',
  'CommandOrControl+Shift+Space': '⌘⇧Space',
  'Alt+Space': '⌥Space',
  'CommandOrControl+Alt+P': '⌘⌥P',
  none: 'Click menu bar'
};

class TopPlannerApp {
  constructor() {
    this.data = null;
    this.systemTheme = 'dark';
    this.toastTimer = null;
    this.tickInterval = null;
    this.reminderInterval = null;
    this.gcalSyncInterval = null;

    this.gcal = {
      status: {
        connected: false,
        hasCredentials: false,
        clientId: '',
        hasClientSecret: false,
        userEmail: '',
        selectedCalendarIds: ['primary'],
        defaultCalendarId: 'primary',
        icalFeeds: []
      },
      calendars: [],
      oauthEvents: [],
      icalEvents: [],
      loading: false,
      error: null,
      lastSynced: 0,
      windowStart: null,
      windowEnd: null,
      remindedEventIds: new Set()
    };

    this.ui = {
      activeTab: 'tasks',
      showingSettings: false,
      settingsSection: null,
      isPinned: false,
      spotifyDrawerOpen: false,
      piggyCelebrateUntil: 0,
      piggyLastMessage: '',
      budgetMonth: getTodayKey().slice(0, 7),
      budgetFilter: 'all',
      budgetDraftType: 'expense',
      budgetCategoryFilter: 'all',
      budgetChartTab: 'donut',
      budgetDonutMode: 'expense',
      selectedProject: 'all',
      taskFilter: 'today',
      expandedTaskId: null,
      scheduleDate: getTodayKey(),
      scrollScheduleToNow: true,
      noteSearch: ''
    };

    this.dndStatus = { supported: true, ready: false, hasOn: false, hasOff: false, onName: '', offName: '' };
    this.heldNotifications = [];
    this.wasFocusSilencing = false;
    this.cloudSyncTimer = null;
    this.christmasPopupDismissedThisSession = false;
    this.christmasPopupOpen = false;

    this.cloud = {
      status: {
        configured: true,
        projectId: '',
        databaseId: '',
        signedIn: false,
        user: null,
        leaderboardOptIn: true,
        lastSyncedAt: 0,
        lastCloudUpdatedAt: 0,
        syncing: false,
        lastError: null
      },
      leaderboard: {
        sortBy: 'level',
        loading: false,
        error: null,
        entries: [],
        myEntry: null,
        fetchedAt: 0
      }
    };

    this.updateState = {
      currentVersion: '1.0.0',
      bundledVersion: '1.0.0',
      otaActive: false,
      latestVersion: '1.0.0',
      updateAvailable: false,
      canOtaUpdate: false,
      otaSizeFormatted: '',
      downloadUrl: 'https://piggy-planner-cmtwl.web.app',
      pageUrl: 'https://piggy-planner-cmtwl.web.app',
      releaseNotesUrl: '',
      sizeFormatted: '',
      checkedAt: 0,
      checking: false,
      installing: false,
      installStage: '',
      error: null
    };
    this.dismissedUpdateVersion = null;

    this.spotifyState = {
      running: false,
      isPlaying: false,
      title: '',
      artist: '',
      album: '',
      albumArt: '',
      position: 0,
      duration: 0,
      volume: 50,
      shuffling: false,
      repeating: false
    };
    this.isScrubbingSpotify = false;

    this.timer = {
      mode: 'focus', // 'focus' | 'shortBreak' | 'longBreak'
      running: false,
      totalSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      endTimestamp: null,
      activeTaskId: null
    };

    this.els = {
      arrow: document.getElementById('popover-arrow'),
      headerDate: document.getElementById('header-date'),
      headerProgress: document.getElementById('header-progress'),
      headerSubtitle: document.getElementById('header-subtitle'),
      miniTimerPill: document.getElementById('mini-timer-pill'),
      miniTimerText: document.getElementById('mini-timer-text'),
      headerCoinPill: document.getElementById('header-coin-pill'),
      headerCoinCount: document.getElementById('header-coin-count'),
      btnMusic: document.getElementById('btn-music'),
      btnPin: document.getElementById('btn-pin'),
      btnTheme: document.getElementById('btn-theme'),
      iconSun: document.getElementById('icon-sun'),
      iconMoon: document.getElementById('icon-moon'),
      btnSettings: document.getElementById('btn-settings'),
      tabBtns: document.querySelectorAll('.tab-btn'),
      tabTasksBadge: document.getElementById('tab-tasks-badge'),
      updateBanner: document.getElementById('update-banner'),
      updateBannerLabel: document.getElementById('update-banner-label'),
      btnUpdateDownload: document.getElementById('btn-update-download'),
      btnUpdateDismiss: document.getElementById('btn-update-dismiss'),
      viewContainer: document.getElementById('view-container'),
      spotifyDrawer: document.getElementById('spotify-drawer'),
      spotifyDrawerBody: document.getElementById('spotify-drawer-body'),
      miniMusicBar: document.getElementById('mini-music-bar'),
      miniMusicInfo: document.getElementById('mini-music-info'),
      miniMusicArt: document.getElementById('mini-music-art'),
      miniMusicArtFallback: document.getElementById('mini-music-art-fallback'),
      miniMusicTitle: document.getElementById('mini-music-title'),
      miniMusicArtist: document.getElementById('mini-music-artist'),
      miniMusicPrev: document.getElementById('mini-music-prev'),
      miniMusicPlay: document.getElementById('mini-music-play'),
      miniMusicNext: document.getElementById('mini-music-next'),
      miniMusicExpand: document.getElementById('mini-music-expand'),
      miniMusicProgressFill: document.getElementById('mini-music-progress-fill'),
      footerHint: document.getElementById('footer-hint'),
      footerStats: document.getElementById('footer-stats'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalClose: document.getElementById('modal-close'),
      toast: document.getElementById('toast')
    };
  }

  async init() {
    this.systemTheme = await window.plannerAPI.getSystemTheme();
    this.data = await window.plannerAPI.loadData();
    this.gcal.status = await window.plannerAPI.gcal.getStatus();
    this.spotifyState = await window.plannerAPI.spotify.getState();
    if (window.plannerAPI.cloud) {
      this.cloud.status = await window.plannerAPI.cloud.getStatus();
    }
    if (window.plannerAPI.updater) {
      this.updateState = await window.plannerAPI.updater.getState();
    }

    this.timer.totalSeconds = this.getModeDurationSeconds('focus');
    this.timer.remainingSeconds = this.timer.totalSeconds;

    this.rollOverRecurringTasks(false);
    this.applyTheme();
    this.bindEvents();
    this.bindIPC();
    this.updateFooterHint();
    this.syncFocusBlocker();
    this.refreshDndStatus();
    this.render();
    this.startBackgroundLoops();

    if (this.hasLiveGoogleSync()) {
      this.syncGoogleCalendar(true);
    }
    if (this.cloud.status?.signedIn) {
      await this.runCloudSmartSync(true);
    }
    this.maybeShowChristmasGiftPopup(false);
  }

  hasLiveGoogleSync() {
    const feeds = this.gcal.status?.icalFeeds || [];
    return Boolean(this.gcal.status?.connected || feeds.some((f) => f.enabled !== false && f.hasUrl));
  }

  getAllGoogleEvents() {
    // Combine OAuth events, live iCal feed events, and merged local syncedEvents (deduplicated)
    const live = [...(this.gcal.oauthEvents || []), ...(this.gcal.icalEvents || [])];
    const seen = new Set(live.map((e) => `${e.date}|${e.startMinutes}|${(e.title || '').toLowerCase()}`));
    const merged = [...live];
    for (const ev of (this.data?.syncedEvents || [])) {
      const sig = `${ev.date}|${ev.startMinutes}|${(ev.title || '').toLowerCase()}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        merged.push(ev);
      }
    }
    return merged;
  }

  bindEvents() {
    // Tab navigation
    this.els.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.switchTab(btn.dataset.tab);
      });
    });

    // Spotify header button & mini Now-Playing dock controls
    this.els.btnMusic.addEventListener('click', () => {
      this.toggleSpotifyDrawer();
    });
    this.els.miniMusicInfo.addEventListener('click', () => {
      this.toggleSpotifyDrawer();
    });
    this.els.miniMusicExpand.addEventListener('click', () => {
      this.toggleSpotifyDrawer();
    });
    this.els.miniMusicPrev.addEventListener('click', () => {
      window.plannerAPI.spotify.control('prev');
    });
    this.els.miniMusicPlay.addEventListener('click', () => {
      window.plannerAPI.spotify.control('playPause');
    });
    this.els.miniMusicNext.addEventListener('click', () => {
      window.plannerAPI.spotify.control('next');
    });

    // Pin button
    this.els.btnPin.addEventListener('click', () => {
      this.ui.isPinned = !this.ui.isPinned;
      window.plannerAPI.setPinned(this.ui.isPinned);
      this.els.btnPin.classList.toggle('active', this.ui.isPinned);
      this.showToast(this.ui.isPinned ? 'Popup pinned open' : 'Auto-hide enabled');
    });

    // Quick theme toggle
    this.els.btnTheme.addEventListener('click', () => {
      const effective = this.getEffectiveTheme();
      this.data.settings.theme = effective === 'dark' ? 'light' : 'dark';
      this.applyTheme();
      this.saveOnly();
      if (this.ui.showingSettings) this.render();
    });

    // Settings button
    this.els.btnSettings.addEventListener('click', () => {
      this.ui.showingSettings = !this.ui.showingSettings;
      if (this.ui.showingSettings) this.ui.settingsSection = null;
      this.render();
    });

    // Mini timer pill click -> jump to Focus tab
    this.els.miniTimerPill.addEventListener('click', () => {
      this.switchTab('focus');
    });

    // Header coin pill -> toggle Piggy Bank & Reward Store
    this.els.headerCoinPill.addEventListener('click', () => {
      this.openPiggyStore();
    });

    // Update banner buttons
    this.els.btnUpdateDownload?.addEventListener('click', () => {
      if (this.updateState?.canOtaUpdate && window.plannerAPI.updater?.installOta) {
        this.installOtaUpdate();
      } else {
        const url = this.updateState?.downloadUrl || this.updateState?.pageUrl || 'https://piggy-planner-cmtwl.web.app';
        window.plannerAPI.openExternal(url);
        this.showToast(`Downloading Piggy v${this.updateState?.latestVersion || ''}…`);
      }
    });
    this.els.btnUpdateDismiss?.addEventListener('click', () => {
      if (this.updateState?.installing) return;
      this.dismissedUpdateVersion = this.updateState?.latestVersion || null;
      this.updateBannerUI();
    });

    // Modal closing
    this.els.modalClose.addEventListener('click', () => this.closeModal());
    this.els.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.els.modalBackdrop) this.closeModal();
    });

    // Keyboard shortcuts inside popover
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.els.modalBackdrop.classList.contains('hidden')) {
          this.closeModal();
        } else if (this.ui.spotifyDrawerOpen) {
          this.ui.spotifyDrawerOpen = false;
          this.updateSpotifyUI();
        } else if (this.ui.showingSettings && this.ui.settingsSection) {
          this.ui.settingsSection = null;
          this.render();
        } else if (this.ui.showingSettings) {
          this.ui.showingSettings = false;
          this.render();
        } else if (!this.ui.isPinned) {
          window.plannerAPI.hideWindow();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey) {
        const visibleTabs = this.getVisibleTabs();
        if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
          const targetTab = visibleTabs[Number(e.key) - 1];
          if (targetTab) {
            e.preventDefault();
            this.switchTab(targetTab);
          }
        } else if (e.key === ',') {
          e.preventDefault();
          this.ui.showingSettings = !this.ui.showingSettings;
          if (this.ui.showingSettings) this.ui.settingsSection = null;
          this.render();
        }
      }
    });
  }

  bindIPC() {
    window.plannerAPI.onWindowShown(async ({ arrowOffset } = {}) => {
      if (typeof arrowOffset === 'number') {
        this.els.arrow.style.left = `${arrowOffset}px`;
      }
      // Pick up any external updates to planner-data.json (e.g., calendar syncs)
      try {
        const fresh = await window.plannerAPI.loadData();
        if (fresh) {
          this.data = fresh;
          this.applyTheme();
        }
      } catch (_) {}

      this.rollOverRecurringTasks(true);
      this.updateHeader();
      if (this.hasLiveGoogleSync() && Date.now() - this.gcal.lastSynced > 60_000) {
        this.syncGoogleCalendar(true);
      }
      if (!this.ui.showingSettings) {
        this.render();
      }
      this.maybeShowChristmasGiftPopup(false);
    });

    window.plannerAPI.spotify.onState((state) => {
      this.spotifyState = state;
      this.updateSpotifyUI();
    });

    window.plannerAPI.blocker.onBlocked(({ target }) => {
      this.showToast(`🛡 Blocked ${target}`);
    });

    window.plannerAPI.onQuickAction((action) => {
      if (action === 'quick-add-task') {
        this.switchTab('tasks');
        setTimeout(() => {
          const input = document.getElementById('quick-task-input');
          if (input) input.focus();
        }, 40);
      } else if (action === 'toggle-focus') {
        this.switchTab('focus');
        this.toggleTimer();
        this.render();
      }
    });

    window.plannerAPI.onThemeChanged((theme) => {
      this.systemTheme = theme;
      if (this.data && this.data.settings.theme === 'system') {
        this.applyTheme();
      }
    });

    window.plannerAPI.onPinnedChanged((pinned) => {
      this.ui.isPinned = Boolean(pinned);
      this.els.btnPin.classList.toggle('active', this.ui.isPinned);
    });

    if (window.plannerAPI.cloud?.onStatus) {
      window.plannerAPI.cloud.onStatus((status) => {
        this.cloud.status = status;
        if (this.ui.showingSettings && this.ui.settingsSection === 'cloud') {
          this.render();
        } else if (this.ui.activeTab === 'piggy' && !this.ui.showingSettings && this.ui.piggyShopTab === 'leaderboard') {
          this.render();
        }
      });
    }

    if (window.plannerAPI.updater?.onStatus) {
      window.plannerAPI.updater.onStatus((state) => {
        this.updateState = state;
        this.updateBannerUI();
        if (this.ui.showingSettings && (!this.ui.settingsSection || this.ui.settingsSection === 'data')) {
          this.render();
        }
      });
    }
  }

  getEffectiveTheme() {
    const pref = this.data?.settings?.theme || 'system';
    return pref === 'system' ? this.systemTheme : pref;
  }

  applyTheme() {
    const theme = this.getEffectiveTheme();
    document.documentElement.setAttribute('data-theme', theme);

    const accent = this.data?.settings?.accent || '#6366f1';
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-hover', accent);
    document.documentElement.style.setProperty('--accent-soft', hexToRgba(accent, theme === 'dark' ? 0.18 : 0.14));

    this.els.iconSun.classList.toggle('hidden', theme !== 'dark');
    this.els.iconMoon.classList.toggle('hidden', theme === 'dark');
  }

  getVisibleTabs() {
    const raw = this.data?.settings?.visibleTabs;
    if (!Array.isArray(raw) || raw.length === 0) return [...DEFAULT_VISIBLE_TABS];
    const allowed = new Set(DEFAULT_VISIBLE_TABS);
    const cleaned = DEFAULT_VISIBLE_TABS.filter((id) => raw.includes(id) && allowed.has(id));
    return cleaned.length > 0 ? cleaned : [...DEFAULT_VISIBLE_TABS];
  }

  updateFooterHint() {
    const key = this.data?.settings?.shortcut || 'CommandOrControl+Shift+P';
    const label = SHORTCUT_DISPLAY[key] || key;
    const count = this.getVisibleTabs().length;
    const tabHint = count > 1 ? `⌘1–${count} tabs · ` : '';
    this.els.footerHint.textContent = `${label} toggle · ${tabHint}Esc close`;
  }

  switchTab(tab) {
    this.ui.showingSettings = false;
    this.ui.activeTab = tab;
    if (tab === 'schedule') {
      this.ui.scrollScheduleToNow = true;
    }
    this.render();
  }

  openPiggyStore() {
    this.switchTab('piggy');
  }

  toggleSpotifyDrawer() {
    this.ui.spotifyDrawerOpen = !this.ui.spotifyDrawerOpen;
    this.updateSpotifyUI();
    this.updateBannerUI();
  }

  getUpdateStageLabel(stage) {
    if (stage === 'downloading') return 'Downloading…';
    if (stage === 'verifying') return 'Verifying…';
    if (stage === 'extracting') return 'Installing…';
    if (stage === 'restarting') return 'Restarting…';
    return 'Updating…';
  }

  updateBannerUI() {
    const banner = this.els.updateBanner;
    if (!banner) return;
    const u = this.updateState || {};
    const show = Boolean(
      u.updateAvailable &&
      u.latestVersion &&
      (u.installing || this.dismissedUpdateVersion !== u.latestVersion)
    );
    banner.classList.toggle('hidden', !show);
    if (show && this.els.updateBannerLabel) {
      const sizeStr = u.canOtaUpdate
        ? (u.otaSizeFormatted ? ` (${u.otaSizeFormatted})` : '')
        : (u.sizeFormatted ? ` (${u.sizeFormatted})` : '');
      this.els.updateBannerLabel.textContent = u.installing
        ? `Updating Piggy to v${u.latestVersion}…`
        : `Piggy v${u.latestVersion} is out!${sizeStr}`;
    }
    if (show && this.els.btnUpdateDownload) {
      this.els.btnUpdateDownload.disabled = Boolean(u.installing);
      this.els.btnUpdateDownload.textContent = u.installing
        ? this.getUpdateStageLabel(u.installStage)
        : (u.canOtaUpdate ? '⚡ Update & Restart' : '⬇ Download');
    }
    if (show && this.els.btnUpdateDismiss) {
      this.els.btnUpdateDismiss.classList.toggle('hidden', Boolean(u.installing));
    }
  }

  async checkForUpdatesManual() {
    if (!window.plannerAPI.updater) return;
    this.updateState = { ...this.updateState, checking: true, error: null };
    if (this.ui.showingSettings && this.ui.settingsSection === 'data') this.render();
    const state = await window.plannerAPI.updater.checkNow();
    this.updateState = state;
    this.dismissedUpdateVersion = null;
    this.updateBannerUI();
    if (this.ui.showingSettings && this.ui.settingsSection === 'data') this.render();
    if (state.error) {
      this.showToast(`Update check failed: ${state.error}`);
    } else if (state.updateAvailable) {
      this.showToast(
        state.canOtaUpdate
          ? `⚡ Piggy v${state.latestVersion} ready for instant update!`
          : `✨ Piggy v${state.latestVersion} is available!`
      );
    } else {
      this.showToast(`✓ You’re on the latest version (v${state.currentVersion})`);
    }
  }

  async installOtaUpdate() {
    if (!window.plannerAPI.updater?.installOta) return;
    if (this.updateState?.installing) return;

    this.updateState = {
      ...this.updateState,
      installing: true,
      installStage: 'downloading',
      error: null
    };
    this.updateBannerUI();
    if (this.ui.showingSettings && this.ui.settingsSection === 'data') this.render();
    this.showToast(`⚡ Downloading Piggy v${this.updateState?.latestVersion || ''}…`);

    const res = await window.plannerAPI.updater.installOta();
    if (res && res.state) {
      this.updateState = res.state;
      this.updateBannerUI();
      if (this.ui.showingSettings && this.ui.settingsSection === 'data') this.render();
    }

    if (res && res.ok) {
      this.showToast(`✨ Updated to v${res.version} — restarting Piggy…`);
    } else if (res && res.fallbackToDmg) {
      const url = this.updateState?.downloadUrl || this.updateState?.pageUrl || 'https://piggy-planner-cmtwl.web.app';
      window.plannerAPI.openExternal(url);
      this.showToast('This release needs a full .dmg install — opening download…');
    } else {
      this.showToast((res && res.error) || 'Update failed — try again or download the .dmg');
    }
  }

  formatTrackTime(secs) {
    const total = Math.max(0, Math.floor(Number(secs) || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  updateSpotifyUI() {
    const sp = this.spotifyState || {};
    this.els.btnMusic.classList.toggle('spotify-active', Boolean(sp.isPlaying));
    this.els.btnMusic.classList.toggle('active', Boolean(this.ui.spotifyDrawerOpen && !sp.isPlaying));

    const hasTrack = Boolean(sp.running && sp.title);
    const showMini = hasTrack && !this.ui.spotifyDrawerOpen;
    this.els.miniMusicBar.classList.toggle('hidden', !showMini);

    if (showMini) {
      this.els.miniMusicTitle.textContent = sp.title || 'Spotify';
      this.els.miniMusicArtist.textContent = sp.artist || (sp.isPlaying ? 'Playing' : 'Paused');
      this.els.miniMusicPlay.textContent = sp.isPlaying ? '⏸' : '▶';
      const pct = sp.duration > 0 ? Math.min(100, (sp.position / sp.duration) * 100) : 0;
      this.els.miniMusicProgressFill.style.width = `${pct.toFixed(1)}%`;

      if (sp.albumArt) {
        this.els.miniMusicArt.src = sp.albumArt;
        this.els.miniMusicArt.classList.remove('hidden');
        this.els.miniMusicArtFallback.classList.add('hidden');
      } else {
        this.els.miniMusicArt.classList.add('hidden');
        this.els.miniMusicArtFallback.classList.remove('hidden');
      }
    }

    this.els.spotifyDrawer.classList.toggle('hidden', !this.ui.spotifyDrawerOpen);
    if (this.ui.spotifyDrawerOpen && !this.isScrubbingSpotify) {
      this.renderSpotifyDrawer();
    }
  }

  renderSpotifyDrawer() {
    const sp = this.spotifyState || {};
    const body = this.els.spotifyDrawerBody;

    if (!sp.running) {
      body.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <div style="display:flex; align-items:center; gap:9px;">
            <div class="mini-music-art-fallback" style="width:36px; height:36px;">♫</div>
            <div>
              <div style="font-size:12.5px; font-weight:700;">Spotify Not Running</div>
              <div style="font-size:11px; color:var(--text-muted);">Open Spotify to see Now Playing & skip tracks</div>
            </div>
          </div>
          <div style="display:flex; gap:5px;">
            <button id="sp-launch" class="btn btn-primary btn-sm" style="background:#1db954; border-color:#1db954; color:#0b1410;">Open</button>
            <button id="sp-close-drawer" class="btn btn-sm">✕</button>
          </div>
        </div>
      `;
      body.querySelector('#sp-launch').addEventListener('click', () => {
        window.plannerAPI.spotify.control('open');
      });
      body.querySelector('#sp-close-drawer').addEventListener('click', () => {
        this.ui.spotifyDrawerOpen = false;
        this.updateSpotifyUI();
      });
      return;
    }

    const dur = Math.max(1, Math.floor(sp.duration || 0));
    const pos = Math.min(dur, Math.floor(sp.position || 0));

    body.innerHTML = `
      <div class="sp-drawer-top">
        ${sp.albumArt
          ? `<img class="sp-drawer-art" src="${escapeHtml(sp.albumArt)}" alt="" />`
          : `<div class="sp-drawer-art-fallback">♫</div>`}
        <div class="sp-drawer-meta">
          <div class="sp-drawer-title">${escapeHtml(sp.title || 'Nothing Playing')}</div>
          <div class="sp-drawer-artist">${escapeHtml(sp.artist || 'Spotify')}</div>
          ${sp.album ? `<div class="sp-drawer-album">${escapeHtml(sp.album)}</div>` : ''}
        </div>
        <button id="sp-close-drawer" class="icon-btn" title="Collapse">▾</button>
      </div>

      <div class="sp-scrub-row">
        <span id="sp-pos-label" class="sp-time">${this.formatTrackTime(pos)}</span>
        <input id="sp-scrub" class="sp-range" type="range" min="0" max="${dur}" value="${pos}" />
        <span class="sp-time" style="text-align:right;">${this.formatTrackTime(sp.duration)}</span>
      </div>

      <div class="sp-controls-row">
        <button id="sp-shuffle" class="sp-ctrl-btn ${sp.shuffling ? 'active' : ''}" title="Shuffle">⇄</button>
        <button id="sp-prev" class="sp-ctrl-btn" title="Previous">⏮</button>
        <button id="sp-play" class="sp-play-circle" title="${sp.isPlaying ? 'Pause' : 'Play'}">${sp.isPlaying ? '⏸' : '▶'}</button>
        <button id="sp-next" class="sp-ctrl-btn" title="Next">⏭</button>
        <button id="sp-repeat" class="sp-ctrl-btn ${sp.repeating ? 'active' : ''}" title="Repeat">↻</button>
      </div>

      <div class="sp-bottom-row">
        <div class="sp-vol-wrap">
          <span>🔈</span>
          <input id="sp-vol" class="sp-range" type="range" min="0" max="100" value="${sp.volume}" title="Spotify volume" />
          <span>🔊</span>
        </div>
        <button id="sp-open-app" class="btn btn-sm" style="padding:3px 8px; font-size:11px;">↗ Spotify</button>
      </div>
    `;

    body.querySelector('#sp-close-drawer').addEventListener('click', () => {
      this.ui.spotifyDrawerOpen = false;
      this.updateSpotifyUI();
    });
    body.querySelector('#sp-shuffle').addEventListener('click', () => window.plannerAPI.spotify.control('toggleShuffle'));
    body.querySelector('#sp-prev').addEventListener('click', () => window.plannerAPI.spotify.control('prev'));
    body.querySelector('#sp-play').addEventListener('click', () => window.plannerAPI.spotify.control('playPause'));
    body.querySelector('#sp-next').addEventListener('click', () => window.plannerAPI.spotify.control('next'));
    body.querySelector('#sp-repeat').addEventListener('click', () => window.plannerAPI.spotify.control('toggleRepeat'));
    body.querySelector('#sp-open-app').addEventListener('click', () => window.plannerAPI.spotify.control('open'));

    const scrub = body.querySelector('#sp-scrub');
    const posLabel = body.querySelector('#sp-pos-label');
    scrub.addEventListener('mousedown', () => { this.isScrubbingSpotify = true; });
    scrub.addEventListener('input', () => {
      posLabel.textContent = this.formatTrackTime(scrub.value);
    });
    scrub.addEventListener('change', () => {
      this.isScrubbingSpotify = false;
      window.plannerAPI.spotify.control('seek', Number(scrub.value));
    });

    const vol = body.querySelector('#sp-vol');
    vol.addEventListener('mousedown', () => { this.isScrubbingSpotify = true; });
    vol.addEventListener('change', () => {
      this.isScrubbingSpotify = false;
      window.plannerAPI.spotify.control('volume', Number(vol.value));
    });
  }

  updateHeader() {
    const today = getTodayKey();
    this.els.headerDate.textContent = formatHeaderDate(new Date());

    const activeTasks = this.data.tasks.filter((t) => {
      if (t.completed) return false;
      if (t.recurrence) {
        const sched = t.recurrenceDate || t.dueDate || '';
        return !sched || sched <= today;
      }
      return true;
    });
    const openToday = activeTasks.filter((t) => {
      const effDate = t.recurrence ? (t.recurrenceDate || t.dueDate) : t.dueDate;
      return !effDate || effDate <= today;
    }).length;
    const doneToday = Number(this.data.gamification?.completedCountByDate?.[today]) || 0;
    const pendingAll = activeTasks.length;

    this.els.headerProgress.textContent = `${doneToday}/${doneToday + openToday}`;
    this.els.tabTasksBadge.textContent = String(pendingAll);

    const todayBlocks = this.data.blocks.filter((b) => b.date === today && !b.completed).length;
    const todayGcalCount = this.getAllGoogleEvents().filter((ev) => ev.date === today).length;
    const totalTodayEvents = todayBlocks + todayGcalCount;
    const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
    const nextGcalEvent = this.getAllGoogleEvents()
      .filter((ev) => ev.date === today && !ev.isAllDay && ev.startMinutes >= nowMins - 5)
      .sort((a, b) => a.startMinutes - b.startMinutes)[0];

    if (nextGcalEvent) {
      this.els.headerSubtitle.textContent = `Next: ${nextGcalEvent.title} · ${minutesToTimeStr(nextGcalEvent.startMinutes)}`;
    } else if (pendingAll === 0 && totalTodayEvents === 0) {
      this.els.headerSubtitle.textContent = 'All caught up for today';
    } else if (totalTodayEvents === 0) {
      this.els.headerSubtitle.textContent = `${pendingAll} open task${pendingAll === 1 ? '' : 's'} · Clear schedule today`;
    } else {
      this.els.headerSubtitle.textContent = `${pendingAll} open task${pendingAll === 1 ? '' : 's'} · ${totalTodayEvents} event${totalTodayEvents === 1 ? '' : 's'} today`;
    }

    const minsFocused = (this.data.focusStats.minutesByDate && this.data.focusStats.minutesByDate[today]) || 0;
    this.els.footerStats.textContent = `${minsFocused}m focused today`;

    const coins = (this.data.gamification && this.data.gamification.coins) || 0;
    if (this.els.headerCoinCount) {
      this.els.headerCoinCount.textContent = String(coins);
    }

    this.syncTrayStatus();
  }

  syncTrayStatus() {
    if (!this.data) return;
    const today = getTodayKey();
    const pendingCount = this.data.tasks.filter((t) => {
      if (t.completed) return false;
      if (t.recurrence) {
        const sched = t.recurrenceDate || t.dueDate || '';
        return !sched || sched <= today;
      }
      return true;
    }).length;

    if (this.timer.running) {
      const clock = formatCountdown(this.timer.remainingSeconds);
      const prefix = this.timer.mode === 'focus' ? ' ' : ' ☕ ';
      window.plannerAPI.setTrayStatus({
        title: `${prefix}${clock}`,
        tooltip: `Top Planner — ${this.timer.mode === 'focus' ? 'Focus' : 'Break'}: ${clock}`
      });
      this.els.miniTimerPill.classList.remove('hidden');
      this.els.miniTimerText.textContent = clock;
    } else {
      const showCount = this.data.settings.showTrayCount;
      window.plannerAPI.setTrayStatus({
        title: showCount && pendingCount > 0 ? ` ${pendingCount}` : '',
        tooltip: `Top Planner — ${pendingCount} open task${pendingCount === 1 ? '' : 's'}`
      });
      this.els.miniTimerPill.classList.add('hidden');
    }
  }

  render() {
    if (!this.data) return;

    this.updateHeader();

    const visibleTabs = this.getVisibleTabs();
    const visibleSet = new Set(visibleTabs);
    // Keep current tab visible (allow 'piggy' if opened directly from the header coin pill)
    if (!visibleSet.has(this.ui.activeTab) && this.ui.activeTab !== 'piggy') {
      this.ui.activeTab = visibleTabs[0] || 'tasks';
    }

    // Update tab visibility and active tab styling
    this.els.tabBtns.forEach((btn) => {
      const tabId = btn.dataset.tab;
      const isVisible = visibleSet.has(tabId);
      btn.classList.toggle('hidden', !isVisible);
      const isActive = !this.ui.showingSettings && tabId === this.ui.activeTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    this.els.btnSettings.classList.toggle('active', this.ui.showingSettings);

    const container = this.els.viewContainer;
    if (this.ui.showingSettings) {
      renderSettingsView(container, this);
    } else if (this.ui.activeTab === 'piggy') {
      renderPiggyView(container, this);
    } else if (this.ui.activeTab === 'tasks') {
      renderTasksView(container, this);
    } else if (this.ui.activeTab === 'schedule') {
      renderScheduleView(container, this);
    } else if (this.ui.activeTab === 'focus') {
      renderFocusView(container, this);
    } else if (this.ui.activeTab === 'budget') {
      renderBudgetView(container, this);
    } else if (this.ui.activeTab === 'notes') {
      renderNotesView(container, this);
    }

    this.updateSpotifyUI();
    this.updateBannerUI();
  }

  saveOnly() {
    if (this.data) {
      this.data.cloudUpdatedAt = Date.now();
    }
    window.plannerAPI.saveData(this.data);
    this.scheduleCloudPush();
  }

  saveAndRender() {
    this.saveOnly();
    this.render();
  }

  // =========================================================================
  // Firebase Cloud Sync & Global Leaderboards
  // =========================================================================
  openCloudSettings() {
    this.ui.showingSettings = true;
    this.ui.settingsSection = 'cloud';
    this.render();
  }

  openLeaderboards() {
    this.ui.showingSettings = false;
    this.ui.activeTab = 'piggy';
    this.ui.piggyShopTab = 'leaderboard';
    this.render();
    if (this.cloud.status?.signedIn) {
      this.loadGlobalLeaderboard(this.cloud.leaderboard.sortBy, true);
    }
  }

  scheduleCloudPush() {
    if (!window.plannerAPI.cloud || !this.cloud?.status?.signedIn || !this.data) return;
    clearTimeout(this.cloudSyncTimer);
    this.cloudSyncTimer = setTimeout(async () => {
      if (!this.cloud?.status?.signedIn || !this.data) return;
      const res = await window.plannerAPI.cloud.pushSync({
        plannerData: this.data,
        updatedAt: this.data.cloudUpdatedAt || Date.now()
      });
      if (res && res.status) {
        this.cloud.status = res.status;
      }
    }, 2200);
  }

  async runCloudSmartSync(silent = false, { preferCloud = false } = {}) {
    if (!window.plannerAPI.cloud || !this.cloud?.status?.signedIn) return { ok: false };
    clearTimeout(this.cloudSyncTimer);
    const res = await window.plannerAPI.cloud.smartSync({
      plannerData: this.data,
      preferCloud
    });
    if (res && res.status) {
      this.cloud.status = res.status;
    }
    if (res && res.ok) {
      if (res.action === 'pulled' && res.data) {
        this.data = res.data;
        this.data.cloudUpdatedAt = res.updatedAt || Date.now();
        this.rollOverRecurringTasks(false);
        this.applyTheme();
        this.render();
        if (!silent) this.showToast('☁️ Pulled latest backup from cloud');
      } else {
        if (!silent) this.showToast('☁️ Synced to Firebase');
        if (this.ui.showingSettings && this.ui.settingsSection === 'cloud') this.render();
      }
      this.maybeShowChristmasGiftPopup(false);
    } else if (!silent) {
      this.showToast(res?.error || 'Cloud sync failed');
    }
    return res;
  }

  async pushCloudNow(silent = false) {
    if (!window.plannerAPI.cloud || !this.cloud?.status?.signedIn) return { ok: false };
    clearTimeout(this.cloudSyncTimer);
    const now = Date.now();
    this.data.cloudUpdatedAt = now;
    window.plannerAPI.saveData(this.data);
    const res = await window.plannerAPI.cloud.pushSync({
      plannerData: this.data,
      updatedAt: now
    });
    if (res && res.status) this.cloud.status = res.status;
    if (res && res.ok) {
      if (!silent) this.showToast('☁️ Uploaded local data to cloud');
    } else if (!silent) {
      this.showToast(res?.error || 'Upload failed');
    }
    if (this.ui.showingSettings && this.ui.settingsSection === 'cloud') this.render();
    return res;
  }

  async pullCloudNow(silent = false) {
    if (!window.plannerAPI.cloud || !this.cloud?.status?.signedIn) return { ok: false };
    clearTimeout(this.cloudSyncTimer);
    const res = await window.plannerAPI.cloud.pullSync(this.data);
    if (res && res.status) this.cloud.status = res.status;
    if (res && res.ok) {
      if (res.exists && res.data) {
        this.data = res.data;
        this.data.cloudUpdatedAt = res.updatedAt || Date.now();
        this.applyTheme();
        this.render();
        if (!silent) this.showToast('☁️ Restored backup from cloud');
      } else if (!silent) {
        this.showToast('No cloud backup found yet — push local data first');
      }
    } else if (!silent) {
      this.showToast(res?.error || 'Pull failed');
    }
    return res;
  }

  async loadGlobalLeaderboard(sortBy = null, force = false) {
    if (!window.plannerAPI.cloud || !this.cloud?.status?.signedIn) return;
    const rawMode = sortBy || this.cloud.leaderboard.sortBy || 'level';
    const mode = rawMode === 'netWorth' || rawMode === 'items' ? rawMode : 'level';
    const isFresh =
      !force &&
      this.cloud.leaderboard.sortBy === mode &&
      this.cloud.leaderboard.fetchedAt > 0 &&
      Date.now() - this.cloud.leaderboard.fetchedAt < 15000 &&
      !this.cloud.leaderboard.error;

    this.cloud.leaderboard.sortBy = mode;
    if (isFresh) {
      if (this.ui.activeTab === 'piggy' && !this.ui.showingSettings && this.ui.piggyShopTab === 'leaderboard') this.render();
      return;
    }

    this.cloud.leaderboard.loading = true;
    this.cloud.leaderboard.error = null;
    if (this.ui.activeTab === 'piggy' && !this.ui.showingSettings && this.ui.piggyShopTab === 'leaderboard') this.render();

    const res = await window.plannerAPI.cloud.fetchLeaderboard({ sortBy: mode, limitCount: 50 });
    this.cloud.leaderboard.loading = false;
    if (res && res.ok) {
      this.cloud.leaderboard.entries = res.entries || [];
      this.cloud.leaderboard.myEntry = res.myEntry || null;
      this.cloud.leaderboard.fetchedAt = res.fetchedAt || Date.now();
      this.cloud.leaderboard.error = null;
    } else {
      this.cloud.leaderboard.error = (res && res.error) || 'Could not load leaderboard.';
    }
    if (this.ui.activeTab === 'piggy' && !this.ui.showingSettings && this.ui.piggyShopTab === 'leaderboard') this.render();
  }

  // =========================================================================
  // Holiday Specials (Christmas 100-Coin Gift on Dec 25)
  // =========================================================================
  getActiveChristmasGift(now = new Date()) {
    if (now.getMonth() !== 11 || now.getDate() !== 25) return null;
    const year = now.getFullYear();
    const key = `christmas-${year}`;
    const claimedMap = this.data?.gamification?.claimedHolidayGifts || {};
    return {
      key,
      year,
      coins: 100,
      claimed: Boolean(claimedMap[key])
    };
  }

  maybeShowChristmasGiftPopup(force = false) {
    if (!this.data || !this.data.gamification) return false;
    const gift = this.getActiveChristmasGift();
    if (!gift || gift.claimed) return false;
    if (!force && (this.christmasPopupDismissedThisSession || this.christmasPopupOpen)) return false;
    if (!force && !this.els.modalBackdrop.classList.contains('hidden')) return false;

    const g = this.data.gamification;
    const piggyName = g.piggyName || 'Piggie';
    this.christmasPopupOpen = true;

    const html = `
      <div class="christmas-modal">
        <div class="christmas-sparkles" aria-hidden="true">❄️ ✨ 🎄 ✨ ❄️</div>
        <div class="christmas-piggy-stage">
          ${renderPigSVG('celebrate', g.equipped, 118, 104)}
        </div>
        <div class="christmas-headline">Merry Christmas!</div>
        <div class="christmas-sub">
          ${escapeHtml(piggyName)} wrapped a special Christmas gift just for you today!
        </div>
        <div class="christmas-coin-box">
          <span class="christmas-coin-amount">+${gift.coins} 🪙</span>
          <span class="christmas-coin-note">Bonus coins · Does not count toward your daily task cap</span>
        </div>
        <div class="christmas-actions">
          <button type="button" id="btn-redeem-christmas-gift" class="btn btn-christmas">
            🎁 Redeem ${gift.coins} Coins
          </button>
          <button type="button" id="btn-christmas-later" class="btn btn-sm" style="opacity:0.8;">
            Maybe later
          </button>
        </div>
      </div>
    `;

    this.openModal('🎄 Christmas Special Gift', html, (body) => {
      body.querySelector('#btn-redeem-christmas-gift')?.addEventListener('click', () => {
        this.redeemChristmasGift(gift.key, gift.coins);
      });
      body.querySelector('#btn-christmas-later')?.addEventListener('click', () => {
        this.christmasPopupDismissedThisSession = true;
        this.closeModal();
      });
    });
    return true;
  }

  redeemChristmasGift(giftKey, coins = 100) {
    const g = this.data?.gamification;
    if (!g) return false;
    g.claimedHolidayGifts = g.claimedHolidayGifts || {};
    if (g.claimedHolidayGifts[giftKey]) {
      this.closeModal();
      this.showToast('🎄 You already redeemed this year’s Christmas gift!');
      return false;
    }

    g.claimedHolidayGifts[giftKey] = Date.now();
    this.christmasPopupDismissedThisSession = true;
    this.awardCoins(coins, '🎄 Christmas Special Gift');
    if (this.data.settings.soundEnabled) playChime('mythic');
    this.ui.piggyLastMessage = `🎄 Merry Christmas! +${coins}🪙 gifted!`;
    this.closeModal();
    this.saveAndRender();
    if (this.cloud?.status?.signedIn) {
      this.pushCloudNow(true);
    }
    this.showToast(`🎄 Merry Christmas! +${coins}🪙 added to your Piggy Bank!`);
    return true;
  }

  // =========================================================================
  // Recurring Tasks Rollover & Cleanup (Single-Item In-Place Model)
  // =========================================================================
  rollOverRecurringTasks(shouldSave = true) {
    if (!this.data || !Array.isArray(this.data.tasks)) return false;
    const today = getTodayKey();
    const todayIsWeekday = isWeekdayDateKey(today);
    let changed = false;

    // 1. Clean out legacy completed tasks (tasks now auto-delete when completed)
    const beforeLen = this.data.tasks.length;
    this.data.tasks = this.data.tasks.filter((t) => !t.completed);
    if (this.data.tasks.length !== beforeLen) changed = true;

    // 2. Deduplicate any legacy recurring series duplicates (keep earliest scheduled copy)
    const seenSeries = new Map();
    const deduped = [];
    for (const task of this.data.tasks) {
      if (task.recurrence) {
        if (task.dueDate) {
          if (!task.recurrenceDate) task.recurrenceDate = task.dueDate;
          task.dueDate = '';
          changed = true;
        }
        const seriesKey = task.recurrenceSeriesId || task.id;
        task.recurrenceSeriesId = seriesKey;
        if (seenSeries.has(seriesKey)) {
          const prev = seenSeries.get(seriesKey);
          const prevDate = prev.recurrenceDate || '9999-99-99';
          const curDate = task.recurrenceDate || '9999-99-99';
          if (curDate < prevDate) {
            const idx = deduped.indexOf(prev);
            if (idx !== -1) deduped[idx] = task;
            seenSeries.set(seriesKey, task);
          }
          changed = true;
          continue;
        }
        seenSeries.set(seriesKey, task);

        if (task.recurrenceDate && task.recurrenceDate < today) {
          if (task.recurrence === 'daily' || (task.recurrence === 'weekdays' && todayIsWeekday)) {
            task.recurrenceDate = today;
            task.reminded = false;
            changed = true;
          }
        }
      }
      deduped.push(task);
    }
    this.data.tasks = deduped;

    if (changed && shouldSave) {
      this.saveOnly();
    }
    return changed;
  }

  // =========================================================================
  // Piggy Bank Coins, Streaks & Reward Store
  // =========================================================================
  awardCoins(amount, label) {
    const g = this.data.gamification;
    if (!g || amount <= 0) return;
    const today = getTodayKey();
    const yesterday = shiftDateKey(today, -1);

    g.coins = (g.coins || 0) + amount;
    g.lifetimeCoins = (g.lifetimeCoins || 0) + amount;
    g.dailyEarnedByDate = g.dailyEarnedByDate || {};
    g.dailyEarnedByDate[today] = (g.dailyEarnedByDate[today] || 0) + amount;

    if (g.lastActiveDate !== today) {
      g.streakDays = g.lastActiveDate === yesterday ? (g.streakDays || 0) + 1 : 1;
      g.lastActiveDate = today;
    }

    g.history = g.history || [];
    g.history.unshift({ label, delta: amount, at: Date.now() });
    if (g.history.length > 50) g.history = g.history.slice(0, 50);

    this.ui.piggyCelebrateUntil = Date.now() + 4500;
    this.ui.piggyLastMessage = `+${amount}🪙 from "${label}"!`;

    if (this.els.headerCoinPill) {
      this.els.headerCoinPill.classList.remove('pop');
      void this.els.headerCoinPill.offsetWidth;
      this.els.headerCoinPill.classList.add('pop');
    }
    if (this.data.settings.soundEnabled) playChime('coin');
  }

  getTodayTaskCoinsEarned() {
    const g = this.data?.gamification;
    const today = getTodayKey();
    return Number(g?.dailyTaskCoinsByDate?.[today]) || 0;
  }

  getRecentTaskTitlesToday(excludeTaskId = null) {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const activeTitles = (this.data?.tasks || [])
      .filter((t) => t.id !== excludeTaskId && (t.createdAt || 0) >= cutoff)
      .map((t) => t.title)
      .filter(Boolean);
    const completedTitles = (this.data?.gamification?.recentCompletedTitles || [])
      .filter((entry) => entry && entry.title && (Number(entry.at) || 0) >= cutoff)
      .map((entry) => entry.title);
    return [...activeTitles, ...completedTitles];
  }

  async evaluateTaskWithAI(task) {
    if (!task || !window.plannerAPI.tasks?.evaluate) return;
    task.aiEvaluating = true;
    if (this.ui.activeTab === 'tasks' && !this.ui.showingSettings) {
      this.render();
    }

    const proj = (this.data?.projects || []).find((p) => p.id === task.projectId);
    const res = await window.plannerAPI.tasks.evaluate({
      title: task.title,
      notes: task.notes || '',
      projectName: proj ? proj.name : '',
      dueDate: task.dueDate || '',
      recentTaskTitles: this.getRecentTaskTitlesToday(task.id)
    });

    // Only apply if task still exists and hasn't already been completed
    const liveTask = (this.data?.tasks || []).find((t) => t.id === task.id);
    if (!liveTask) return;
    liveTask.aiEvaluating = false;
    if (!liveTask.completed && res) {
      liveTask.difficulty = res.difficulty || liveTask.difficulty || 'medium';
      liveTask.aiBaseCoins = typeof res.baseCoins === 'number' ? res.baseCoins : liveTask.aiBaseCoins;
      liveTask.aiMinMinutes = typeof res.minMinutes === 'number' ? res.minMinutes : undefined;
      liveTask.aiReason = res.reason || '';
      liveTask.aiSource = res.source || 'local-ai';
      liveTask.aiFlagged = res.flagged || '';
    }
    this.saveOnly();
    if (this.ui.activeTab === 'tasks' && !this.ui.showingSettings) {
      this.render();
    }
  }

  toggleTaskComplete(task) {
    const g = this.data.gamification;
    const today = getTodayKey();
    const earnedTaskToday = this.getTodayTaskCoinsEarned();
    const calc = calculateTaskCoins(task, {
      completedDateKey: today,
      nowMs: Date.now(),
      earnedTaskCoinsToday: earnedTaskToday
    });

    // Snapshot for clean 4-second Undo in case of accidental click
    const taskIndex = this.data.tasks.findIndex((t) => t.id === task.id);
    const undoSnapshot = {
      wasRecurring: Boolean(task.recurrence),
      taskCopy: { ...task },
      taskIndex: taskIndex >= 0 ? taskIndex : 0,
      awardedCoins: calc.coins,
      dateKey: today
    };

    if (calc.coins > 0) {
      g.dailyTaskCoinsByDate = g.dailyTaskCoinsByDate || {};
      g.dailyTaskCoinsByDate[today] = (g.dailyTaskCoinsByDate[today] || 0) + calc.coins;
      this.awardCoins(calc.coins, task.title);
    }

    // Track daily completed count for header progress & 24h anti-cheese history
    g.completedCountByDate = g.completedCountByDate || {};
    g.completedCountByDate[today] = (Number(g.completedCountByDate[today]) || 0) + 1;
    const cDates = Object.keys(g.completedCountByDate).sort();
    if (cDates.length > 14) {
      for (const old of cDates.slice(0, cDates.length - 14)) {
        delete g.completedCountByDate[old];
      }
    }

    const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
    g.recentCompletedTitles = (Array.isArray(g.recentCompletedTitles) ? g.recentCompletedTitles : [])
      .filter((entry) => entry && (Number(entry.at) || 0) >= cutoff24h);
    g.recentCompletedTitles.unshift({ title: task.title, at: Date.now() });
    if (g.recentCompletedTitles.length > 60) {
      g.recentCompletedTitles = g.recentCompletedTitles.slice(0, 60);
    }

    if (this.timer.activeTaskId === task.id) {
      this.timer.activeTaskId = null;
    }

    let nextSuffix = '';
    if (task.recurrence) {
      // Advance recurring task in-place to its next scheduled date (no duplicate ghost copies)
      const prevSched = task.recurrenceDate || task.dueDate || '';
      const baseDate = prevSched && prevSched > today ? prevSched : today;
      const nextDueDate = computeNextRecurrenceDate(
        baseDate,
        task.recurrence,
        task.recurrenceAnchorDay
      );
      task.dueDate = '';
      task.recurrenceDate = nextDueDate || shiftDateKey(today, 1);
      task.recurrenceSeriesId = task.recurrenceSeriesId || task.id;
      task.recurrenceAnchorDay = task.recurrenceAnchorDay || (parseDateKey(baseDate)?.getDate() || null);
      task.lastCompletedDate = today;
      task.completed = false;
      task.earnedCoins = 0;
      task.focusedSeconds = 0;
      task.reminded = false;
      task.createdAt = Date.now();
      nextSuffix = ` · 🔁 Next: ${formatFriendlyDate(task.recurrenceDate)}`;
    } else {
      // Auto-delete one-time task immediately on completion
      this.data.tasks = this.data.tasks.filter((t) => t.id !== task.id);
    }

    this.saveAndRender();

    const undoFn = () => this.undoLastTaskCompletion(undoSnapshot);
    if (calc.difficulty === 'spam' || calc.base === 0) {
      this.showToast(`0🪙 · ${task.aiReason || 'Not eligible for coins'}${nextSuffix}`, { actionLabel: 'Undo', onAction: undoFn, duration: 4000 });
    } else if (calc.coins === 0 && calc.capped) {
      this.showToast(`0🪙 · Daily task cap reached — use Focus 🎯!${nextSuffix}`, { actionLabel: 'Undo', onAction: undoFn, duration: 4000 });
    } else if (calc.isWarmingUp) {
      this.showToast(
        `+${calc.coins}🪙 (quick check-off · full ${calc.fullCoins}🪙 after ${calc.waitMinutesLeft}m)${nextSuffix}`,
        { actionLabel: 'Undo', onAction: undoFn, duration: 4000 }
      );
    } else if (calc.capped && calc.capLabel) {
      this.showToast(`+${calc.coins}🪙 · ${calc.capLabel}${nextSuffix}`, { actionLabel: 'Undo', onAction: undoFn, duration: 4000 });
    } else {
      this.showToast(`+${calc.coins}🪙 · ${calc.earlyLabel}${nextSuffix}`, { actionLabel: 'Undo', onAction: undoFn, duration: 4000 });
    }
  }

  undoLastTaskCompletion(snapshot) {
    if (!snapshot || !this.data) return;
    const g = this.data.gamification;
    const { wasRecurring, taskCopy, taskIndex, awardedCoins, dateKey } = snapshot;

    if (wasRecurring) {
      const existing = this.data.tasks.find((t) => t.id === taskCopy.id);
      if (existing) {
        Object.assign(existing, taskCopy);
      } else {
        this.data.tasks.splice(Math.min(taskIndex, this.data.tasks.length), 0, taskCopy);
      }
    } else if (!this.data.tasks.some((t) => t.id === taskCopy.id)) {
      this.data.tasks.splice(Math.min(taskIndex, this.data.tasks.length), 0, taskCopy);
    }

    if (g) {
      if (g.completedCountByDate && g.completedCountByDate[dateKey]) {
        g.completedCountByDate[dateKey] = Math.max(0, Number(g.completedCountByDate[dateKey]) - 1);
      }
      if (Array.isArray(g.recentCompletedTitles)) {
        const rmIdx = g.recentCompletedTitles.findIndex((e) => e && e.title === taskCopy.title);
        if (rmIdx !== -1) g.recentCompletedTitles.splice(rmIdx, 1);
      }
      if (awardedCoins > 0) {
        g.coins = Math.max(0, (g.coins || 0) - awardedCoins);
        g.lifetimeCoins = Math.max(0, (g.lifetimeCoins || 0) - awardedCoins);
        if (g.dailyEarnedByDate && g.dailyEarnedByDate[dateKey]) {
          g.dailyEarnedByDate[dateKey] = Math.max(0, g.dailyEarnedByDate[dateKey] - awardedCoins);
        }
        if (g.dailyTaskCoinsByDate && g.dailyTaskCoinsByDate[dateKey]) {
          g.dailyTaskCoinsByDate[dateKey] = Math.max(0, g.dailyTaskCoinsByDate[dateKey] - awardedCoins);
        }
        g.history = g.history || [];
        g.history.unshift({ label: `Undid: ${taskCopy.title}`, delta: -awardedCoins, at: Date.now() });
      }
    }

    this.saveAndRender();
    this.showToast(awardedCoins > 0 ? `↩ Restored task (-${awardedCoins}🪙)` : '↩ Restored task');
  }

  // =========================================================================
  // Pomodoro Focus Timer + Focus Shield + Quiet Mode
  // =========================================================================
  isSilencingNotifications() {
    const fb = this.data?.settings?.focusBlocker;
    const silenceOn = fb ? fb.silenceNotifications !== false : true;
    return Boolean(this.timer.running && this.timer.mode === 'focus' && silenceOn);
  }

  deliverOrHoldNotification({ title, body, chimeKind = 'reminder' }) {
    if (this.isSilencingNotifications()) {
      this.heldNotifications.push({ title, body, at: Date.now() });
      if (this.ui.activeTab === 'focus' && !this.ui.showingSettings) {
        this.render();
      }
      return;
    }
    if (this.data.settings.soundEnabled && chimeKind) {
      playChime(chimeKind);
    }
    window.plannerAPI.notify({ title, body, silent: false });
  }

  flushHeldNotifications() {
    if (!this.heldNotifications || this.heldNotifications.length === 0) return;
    const held = [...this.heldNotifications];
    this.heldNotifications = [];
    const summary = held.map((n) => n.body).slice(0, 3).join(' · ');
    const more = held.length > 3 ? ` (+${held.length - 3} more)` : '';
    window.plannerAPI.notify({
      title: `${held.length} Notification${held.length === 1 ? '' : 's'} Held During Focus`,
      body: `${summary}${more}`,
      silent: false
    });
    this.showToast(`🔔 ${held.length} held reminder${held.length === 1 ? '' : 's'} released`);
  }

  async refreshDndStatus() {
    if (!window.plannerAPI.blocker?.getDndStatus || !this.data) return this.dndStatus;
    const fb = this.data.settings?.focusBlocker || {};
    const status = await window.plannerAPI.blocker.getDndStatus({
      dndShortcutOn: fb.dndShortcutOn || '',
      dndShortcutOff: fb.dndShortcutOff || ''
    });
    this.dndStatus = status || this.dndStatus;
    if (status?.hasOn && !fb.dndShortcutOn) fb.dndShortcutOn = status.onName;
    if (status?.hasOff && !fb.dndShortcutOff) fb.dndShortcutOff = status.offName;
    if (this.ui.activeTab === 'focus' && !this.ui.showingSettings) {
      this.render();
    }
    return this.dndStatus;
  }

  syncFocusBlocker() {
    if (!this.data) return;
    const fb = this.data.settings.focusBlocker || {
      enabled: true,
      silenceNotifications: true,
      dndShortcutOn: '',
      dndShortcutOff: '',
      apps: ['Roblox', 'Risk', 'Messages'],
      websites: ['setwithfriends.com', 'instagram.com', 'tiktok.com', 'snapchat.com']
    };
    const isFocusingNow = Boolean(this.timer.running && this.timer.mode === 'focus');
    const isSilencingNow = Boolean(isFocusingNow && fb.silenceNotifications !== false);

    window.plannerAPI.blocker.setState({
      active: isFocusingNow,
      enabled: Boolean(fb.enabled),
      silenceNotifications: fb.silenceNotifications !== false,
      dndShortcutOn: fb.dndShortcutOn || '',
      dndShortcutOff: fb.dndShortcutOff || '',
      apps: fb.apps || [],
      websites: fb.websites || []
    });

    if (this.wasFocusSilencing && !isSilencingNow) {
      this.flushHeldNotifications();
    }
    this.wasFocusSilencing = isSilencingNow;
  }

  getModeDurationSeconds(mode) {
    const p = this.data.settings.pomodoro;
    if (mode === 'shortBreak') return Math.max(1, Number(p.shortBreak) || 5) * 60;
    if (mode === 'longBreak') return Math.max(1, Number(p.longBreak) || 15) * 60;
    p.focus = clampFocusMinutes(p.focus);
    return p.focus * 60;
  }

  setTimerMode(mode) {
    this.timer.mode = mode;
    this.timer.running = false;
    this.timer.endTimestamp = null;
    this.timer.totalSeconds = this.getModeDurationSeconds(mode);
    this.timer.remainingSeconds = this.timer.totalSeconds;
    this.syncFocusBlocker();
    this.syncTrayStatus();
    this.render();
  }

  toggleTimer() {
    if (this.timer.running) {
      this.timer.remainingSeconds = Math.max(0, (this.timer.endTimestamp - Date.now()) / 1000);
      this.timer.running = false;
      this.timer.endTimestamp = null;
    } else {
      if (this.timer.remainingSeconds <= 0) {
        this.timer.totalSeconds = this.getModeDurationSeconds(this.timer.mode);
        this.timer.remainingSeconds = this.timer.totalSeconds;
      }
      this.timer.running = true;
      this.timer.endTimestamp = Date.now() + this.timer.remainingSeconds * 1000;
      if (this.data.settings.soundEnabled) playChime('tick');
    }
    this.syncFocusBlocker();
    this.syncTrayStatus();
    this.render();
  }

  resetTimer(shouldRender = true) {
    this.timer.running = false;
    this.timer.endTimestamp = null;
    this.timer.totalSeconds = this.getModeDurationSeconds(this.timer.mode);
    this.timer.remainingSeconds = this.timer.totalSeconds;
    this.syncFocusBlocker();
    this.syncTrayStatus();
    if (shouldRender) this.render();
  }

  skipTimerPhase() {
    const nextMode = this.timer.mode === 'focus' ? 'shortBreak' : 'focus';
    this.setTimerMode(nextMode);
  }

  startFocusForTask(taskId) {
    this.timer.activeTaskId = taskId;
    this.timer.mode = 'focus';
    this.timer.totalSeconds = this.getModeDurationSeconds('focus');
    this.timer.remainingSeconds = this.timer.totalSeconds;
    this.timer.running = true;
    this.timer.endTimestamp = Date.now() + this.timer.remainingSeconds * 1000;
    this.ui.showingSettings = false;
    this.ui.activeTab = 'focus';
    if (this.data.settings.soundEnabled) playChime('tick');
    this.syncFocusBlocker();
    this.syncTrayStatus();
    this.render();
    this.showToast('Focus session started');
  }

  startFocusForBlock(block) {
    this.timer.activeTaskId = block.taskId || null;
    this.timer.mode = 'focus';
    this.timer.totalSeconds = Math.max(5, Math.min(120, block.durationMinutes || 25)) * 60;
    this.timer.remainingSeconds = this.timer.totalSeconds;
    this.timer.running = true;
    this.timer.endTimestamp = Date.now() + this.timer.remainingSeconds * 1000;
    this.ui.showingSettings = false;
    this.ui.activeTab = 'focus';
    if (this.data.settings.soundEnabled) playChime('tick');
    this.syncFocusBlocker();
    this.syncTrayStatus();
    this.render();
    this.showToast(`Focusing on "${block.title}"`);
  }

  openBlockModalForTask(task) {
    const nextHour = Math.min(Math.max(new Date().getHours() + 1, 6), 22);
    openBlockModal(this, {
      date: task.dueDate || getTodayKey(),
      title: task.title,
      projectId: task.projectId,
      taskId: task.id,
      startMinutes: nextHour * 60,
      durationMinutes: 45
    });
  }

  handleTimerCompleted() {
    const finishedMode = this.timer.mode;
    this.timer.running = false;
    this.timer.endTimestamp = null;

    // Restore alert volume & unlock Focus Shield before ringing completion alert
    this.syncFocusBlocker();

    const today = getTodayKey();
    if (finishedMode === 'focus') {
      const focusMins = Math.round(this.timer.totalSeconds / 60);
      this.data.focusStats.sessionsByDate[today] = (this.data.focusStats.sessionsByDate[today] || 0) + 1;
      this.data.focusStats.minutesByDate[today] = (this.data.focusStats.minutesByDate[today] || 0) + focusMins;
      const pomoCoins = focusMins >= MIN_FOCUS_MINUTES ? calculateFocusCoins(focusMins) : 0;
      if (pomoCoins > 0) {
        this.awardCoins(pomoCoins, `${focusMins}m Focus Session`);
      }
      this.saveOnly();

      const cycles = this.data.settings.pomodoro.cyclesBeforeLong || 4;
      const nextMode = this.data.focusStats.sessionsByDate[today] % cycles === 0
        ? 'longBreak'
        : 'shortBreak';

      this.timer.mode = nextMode;
      this.timer.totalSeconds = this.getModeDurationSeconds(nextMode);
      this.timer.remainingSeconds = this.timer.totalSeconds;

      const activeTask = this.data.tasks.find((t) => t.id === this.timer.activeTaskId);
      const rewardStr = pomoCoins > 0 ? ` (+${pomoCoins}🪙)` : '';
      if (pomoCoins > 0) {
        this.showToast(`🎯 ${focusMins}m Focus complete · +${pomoCoins}🪙!`);
      }
      window.plannerAPI.notify({
        title: `Focus Session Complete!${rewardStr}`,
        body: activeTask
          ? `Nice work on "${activeTask.title}". Time for a ${nextMode === 'longBreak' ? 'long' : 'short'} break!`
          : `You focused for ${focusMins} minutes. Time for a break!`,
        silent: false
      });
    } else {
      this.timer.mode = 'focus';
      this.timer.totalSeconds = this.getModeDurationSeconds('focus');
      this.timer.remainingSeconds = this.timer.totalSeconds;

      window.plannerAPI.notify({
        title: 'Break Finished',
        body: 'Ready for your next focus session?',
        silent: false
      });
    }

    if (this.data.settings.soundEnabled) {
      playChime('complete');
    }
    this.syncTrayStatus();
    this.render();
  }

  // =========================================================================
  // Google Calendar Sync Helpers
  // =========================================================================
  openGoogleCalendarSettings() {
    this.ui.showingSettings = true;
    this.ui.settingsSection = 'gcal';
    this.render();
  }

  async ensureGoogleCalendarDateLoaded(dateKey) {
    if (!this.hasLiveGoogleSync()) return;
    if (
      this.gcal.windowStart &&
      this.gcal.windowEnd &&
      dateKey >= this.gcal.windowStart &&
      dateKey <= this.gcal.windowEnd
    ) {
      return;
    }
    await this.syncGoogleCalendar(true, dateKey);
  }

  async syncGoogleCalendar(silent = false, anchorDateKey = null) {
    if (!this.hasLiveGoogleSync()) return;
    const anchor = anchorDateKey || this.ui.scheduleDate || getTodayKey();
    const startKey = shiftDateKey(anchor, -7);
    const endKey = shiftDateKey(anchor, 21);
    const startDate = parseDateKey(startKey);
    const endDate = parseDateKey(endKey);
    endDate.setHours(23, 59, 59, 999);
    const range = { timeMin: startDate.toISOString(), timeMax: endDate.toISOString() };

    this.gcal.loading = true;
    this.gcal.error = null;
    if (!silent) this.render();

    const errors = [];

    if (this.gcal.status.connected) {
      const res = await window.plannerAPI.gcal.listEvents(range);
      if (res.ok) {
        this.gcal.oauthEvents = res.events || [];
        this.gcal.calendars = res.calendars || [];
      } else {
        errors.push(res.error || 'OAuth sync failed');
      }
    } else {
      this.gcal.oauthEvents = [];
    }

    const enabledFeeds = (this.gcal.status.icalFeeds || []).filter((f) => f.enabled !== false && f.hasUrl);
    if (enabledFeeds.length > 0) {
      const res = await window.plannerAPI.gcal.listICalEvents(range);
      if (res.ok) {
        this.gcal.icalEvents = res.events || [];
        if (res.errors && res.errors.length > 0) {
          errors.push(...res.errors);
        }
      } else {
        errors.push(res.error || 'iCal sync failed');
      }
    } else {
      this.gcal.icalEvents = [];
    }

    this.gcal.loading = false;
    this.gcal.lastSynced = Date.now();
    this.gcal.windowStart = startKey;
    this.gcal.windowEnd = endKey;

    if (errors.length > 0) {
      this.gcal.error = errors[0];
      if (!silent) this.showToast(`Sync issue: ${errors[0]}`);
    } else if (!silent) {
      this.showToast('Google Calendar synced');
    }
    this.render();
  }

  // =========================================================================
  // Background Loops (Timer Tick + Reminders + Calendar Auto-Sync)
  // =========================================================================
  startBackgroundLoops() {
    // 500ms timer tick for snappy, drift-free countdown
    this.tickInterval = setInterval(() => {
      if (!this.timer.running || !this.timer.endTimestamp) return;
      const remaining = (this.timer.endTimestamp - Date.now()) / 1000;
      if (remaining <= 0) {
        this.timer.remainingSeconds = 0;
        this.handleTimerCompleted();
      } else {
        this.timer.remainingSeconds = remaining;
        if (this.timer.mode === 'focus' && this.timer.activeTaskId && this.data?.tasks) {
          const activeTask = this.data.tasks.find((t) => t.id === this.timer.activeTaskId);
          if (activeTask && !activeTask.completed) {
            activeTask.focusedSeconds = (activeTask.focusedSeconds || 0) + 0.5;
          }
        }
        this.syncTrayStatus();
        if (this.ui.activeTab === 'focus' && !this.ui.showingSettings) {
          patchFocusTimerUI(this.els.viewContainer, this.timer);
        }
      }
    }, 500);

    // Check reminders every 15 seconds
    this.reminderInterval = setInterval(() => this.checkReminders(), 15000);
    setTimeout(() => this.checkReminders(), 3000);

    // Auto-refresh Google Calendar every 5 minutes
    this.gcalSyncInterval = setInterval(() => {
      if (this.hasLiveGoogleSync()) {
        this.syncGoogleCalendar(true);
      }
    }, 5 * 60 * 1000);
  }

  checkReminders() {
    if (!this.data) return;
    if (this.rollOverRecurringTasks(true)) {
      if (this.ui.activeTab === 'tasks' && !this.ui.showingSettings) {
        this.render();
      }
    }
    this.maybeShowChristmasGiftPopup(false);
    const now = new Date();
    const today = getTodayKey(now);
    const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    let changed = false;

    // 1. Task reminders
    for (const task of this.data.tasks) {
      if (task.completed || task.reminded || !task.reminderTime) continue;
      const targetDate = (task.recurrence ? (task.recurrenceDate || task.dueDate) : task.dueDate) || today;
      if (targetDate === today && task.reminderTime <= nowHHMM) {
        task.reminded = true;
        changed = true;
        this.deliverOrHoldNotification({
          title: 'Task Reminder',
          body: task.title
        });
      }
    }

    // 2. Schedule time-block start reminders
    for (const block of this.data.blocks) {
      if (block.completed || block.reminded || block.date !== today) continue;
      if (nowMins >= block.startMinutes && nowMins <= block.startMinutes + 2) {
        block.reminded = true;
        changed = true;
        this.deliverOrHoldNotification({
          title: 'Time Block Starting',
          body: block.title
        });
      }
    }

    // 3. Google Calendar upcoming event reminders (5 min before start)
    for (const ev of this.getAllGoogleEvents()) {
      if (ev.isAllDay || ev.date !== today) continue;
      const key = `${ev.id}_${ev.startISO || ev.startMinutes}`;
      if (this.gcal.remindedEventIds.has(key)) continue;
      const diff = ev.startMinutes - nowMins;
      if (diff >= 0 && diff <= 5) {
        this.gcal.remindedEventIds.add(key);
        this.deliverOrHoldNotification({
          title: diff === 0 ? 'Starting Now (Google Calendar)' : `In ${diff} min (Google Calendar)`,
          body: ev.location ? `${ev.title} · ${ev.location}` : ev.title
        });
      }
    }

    if (changed) {
      this.saveOnly();
    }
  }

  // =========================================================================
  // Modal & Toast Helpers
  // =========================================================================
  openModal(title, bodyHtml, onReady) {
    this.els.modalTitle.textContent = title;
    this.els.modalBody.innerHTML = bodyHtml;
    this.els.modalBackdrop.classList.remove('hidden');
    if (typeof onReady === 'function') {
      onReady(this.els.modalBody);
    }
  }

  closeModal() {
    if (this.christmasPopupOpen) {
      this.christmasPopupOpen = false;
      this.christmasPopupDismissedThisSession = true;
    }
    this.els.modalBackdrop.classList.add('hidden');
    this.els.modalBody.innerHTML = '';
  }

  showToast(message, options = {}) {
    const { actionLabel = '', onAction = null, duration = 2200 } = options || {};
    clearTimeout(this.toastTimer);
    if (actionLabel && typeof onAction === 'function') {
      this.els.toast.classList.add('interactive');
      this.els.toast.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button type="button" class="toast-action-btn">${escapeHtml(actionLabel)}</button>
      `;
      this.els.toast.querySelector('.toast-action-btn')?.addEventListener('click', () => {
        clearTimeout(this.toastTimer);
        this.els.toast.classList.add('hidden');
        this.els.toast.classList.remove('interactive');
        onAction();
      });
    } else {
      this.els.toast.classList.remove('interactive');
      this.els.toast.textContent = message;
    }
    this.els.toast.classList.remove('hidden');
    this.toastTimer = setTimeout(() => {
      this.els.toast.classList.add('hidden');
      this.els.toast.classList.remove('interactive');
    }, duration);
  }
}

const app = new TopPlannerApp();
app.init();
