const fs = require('fs');
const path = require('path');
const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  screen,
  globalShortcut,
  Notification,
  nativeTheme,
  shell,
  safeStorage
} = require('electron');
const { createTrayIcon } = require('./trayIcon');
const store = require('./store');
const gcal = require('./gcal');
const { SpotifyController } = require('./spotify');
const { FocusBlocker } = require('./focusBlocker');
const coinBalancer = require('./coinBalancer');
const { FirebaseSyncService } = require('./firebaseSync');
const { UpdateChecker, markOtaBootHealthy } = require('./updater');
const { TaskValuator } = require('./taskValuator');

function getActiveVersion() {
  if (process.env.PIGGY_ACTIVE_VERSION) return process.env.PIGGY_ACTIVE_VERSION;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../../package.json'), 'utf8'));
    if (pkg && pkg.version) return String(pkg.version).trim();
  } catch (_) {}
  return app.getVersion();
}

function getBundledVersion() {
  return process.env.PIGGY_BUNDLED_VERSION || app.getVersion();
}

const WINDOW_WIDTH = 428;
const WINDOW_HEIGHT = 640;

let tray = null;
let mainWindow = null;
let spotify = null;
let focusBlocker = null;
let firebaseSync = null;
let updateChecker = null;
let taskValuator = null;
let isPinned = false;
let isQuitting = false;
let lastBlurTime = 0;
let currentShortcut = null;
let isDialogOpen = false;

// Ensure single instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showPopover();
  });
}

function getPopoverPosition() {
  const trayBounds = tray ? tray.getBounds() : { x: 0, y: 0, width: 0, height: 0 };
  const display = trayBounds.width > 0
    ? screen.getDisplayMatching(trayBounds)
    : screen.getPrimaryDisplay();
  const workArea = display.workArea;

  let x;
  let y;
  let arrowOffset = WINDOW_WIDTH / 2;

  if (trayBounds.width > 0) {
    const trayCenterX = Math.round(trayBounds.x + trayBounds.width / 2);
    x = Math.round(trayCenterX - WINDOW_WIDTH / 2);
    const minX = workArea.x + 10;
    const maxX = workArea.x + workArea.width - WINDOW_WIDTH - 10;
    x = Math.max(minX, Math.min(maxX, x));
    arrowOffset = Math.max(26, Math.min(WINDOW_WIDTH - 26, trayCenterX - x));
    y = Math.round(Math.max(workArea.y + 4, trayBounds.y + trayBounds.height + 4));
  } else {
    // Fallback to top-center of primary display
    x = Math.round(workArea.x + (workArea.width - WINDOW_WIDTH) / 2);
    y = Math.round(workArea.y + 8);
  }

  return { x, y, arrowOffset };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    fullscreenable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (process.platform === 'darwin') {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    mainWindow.setAlwaysOnTop(true, 'pop-up-menu');
  }

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  spotify = new SpotifyController(() => mainWindow);
  focusBlocker = new FocusBlocker((evt) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('blocker:blocked', evt);
    }
  });

  mainWindow.on('show', () => {
    if (spotify) spotify.startPolling();
  });

  mainWindow.on('hide', () => {
    if (spotify) spotify.stopPolling();
  });

  mainWindow.on('blur', () => {
    lastBlurTime = Date.now();
    if (!isPinned && !isDialogOpen && mainWindow && mainWindow.isVisible()) {
      mainWindow.hide();
    }
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }
}

function showPopover(quickAction = null) {
  if (!mainWindow) return;
  const { x, y, arrowOffset } = getPopoverPosition();
  mainWindow.setPosition(x, y, false);
  mainWindow.show();
  mainWindow.focus();
  mainWindow.webContents.send('planner:shown', { arrowOffset });
  if (quickAction) {
    mainWindow.webContents.send('planner:quick-action', quickAction);
  }
}

function togglePopover() {
  if (!mainWindow) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    // Avoid immediate re-open if clicking the tray icon just blurred/hid the window
    if (Date.now() - lastBlurTime < 180) {
      return;
    }
    showPopover();
  }
}

function buildTrayContextMenu() {
  const spState = spotify ? spotify.getState() : { running: false, isPlaying: false };
  return Menu.buildFromTemplate([
    {
      label: 'Open Planner',
      accelerator: currentShortcut || undefined,
      click: () => showPopover()
    },
    {
      label: 'Quick Add Task',
      click: () => showPopover('quick-add-task')
    },
    {
      label: 'Start / Pause Focus Timer',
      click: () => showPopover('toggle-focus')
    },
    { type: 'separator' },
    {
      label: spState.running
        ? (spState.isPlaying ? 'Pause Spotify' : 'Play Spotify')
        : 'Open Spotify',
      click: () => {
        if (spState.running && spotify) {
          spotify.runControl('playPause');
        } else if (spotify) {
          spotify.runControl('open');
        }
      }
    },
    ...(spState.running ? [
      { label: 'Next Track', click: () => spotify && spotify.runControl('next') },
      { label: 'Previous Track', click: () => spotify && spotify.runControl('prev') }
    ] : []),
    { type: 'separator' },
    {
      label: 'Pin Popup Open',
      type: 'checkbox',
      checked: isPinned,
      click: (item) => {
        isPinned = item.checked;
        if (mainWindow) {
          mainWindow.webContents.send('planner:pinned-changed', isPinned);
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit Planner',
      accelerator: 'CommandOrControl+Q',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
}

function createTray() {
  const icon = createTrayIcon();
  tray = new Tray(icon);
  tray.setToolTip('Top Planner — Click to open');

  tray.on('click', () => {
    togglePopover();
  });

  tray.on('right-click', () => {
    tray.popUpContextMenu(buildTrayContextMenu());
  });
}

function registerShortcut(accelerator) {
  if (currentShortcut) {
    try {
      globalShortcut.unregister(currentShortcut);
    } catch (_) {}
    currentShortcut = null;
  }

  if (!accelerator || accelerator === 'none') {
    return { ok: true, accelerator: 'none' };
  }

  try {
    const ok = globalShortcut.register(accelerator, () => {
      togglePopover();
    });
    if (ok) {
      currentShortcut = accelerator;
      return { ok: true, accelerator };
    }
    return { ok: false, error: 'Shortcut is already in use by another app.' };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function setupIPC() {
  ipcMain.handle('planner:load', () => store.loadData());

  ipcMain.handle('planner:save', (_event, data) => {
    store.saveData(data);
    return { ok: true };
  });

  ipcMain.handle('planner:export', async (_event, data) => {
    isDialogOpen = true;
    try {
      return await store.exportData(mainWindow, data);
    } finally {
      isDialogOpen = false;
      if (mainWindow && isPinned) mainWindow.focus();
    }
  });

  ipcMain.handle('planner:import', async () => {
    isDialogOpen = true;
    try {
      return await store.importData(mainWindow);
    } finally {
      isDialogOpen = false;
      if (mainWindow) mainWindow.focus();
    }
  });

  ipcMain.handle('planner:reset', () => {
    const fresh = store.createDefaultData();
    store.saveData(fresh);
    return fresh;
  });

  ipcMain.handle('planner:data-path', () => store.getDataFilePath());

  ipcMain.handle('planner:notify', (_event, { title, body, silent }) => {
    if (!Notification.isSupported()) return { ok: false };
    const notif = new Notification({
      title: title || 'Top Planner',
      body: body || '',
      silent: Boolean(silent)
    });
    notif.on('click', () => {
      showPopover();
    });
    notif.show();
    return { ok: true };
  });

  ipcMain.on('planner:tray-status', (_event, { title, tooltip }) => {
    if (!tray) return;
    if (typeof title === 'string') {
      tray.setTitle(title, { fontType: 'monospacedDigit' });
    }
    if (typeof tooltip === 'string') {
      tray.setToolTip(tooltip);
    }
  });

  ipcMain.on('planner:set-pinned', (_event, pinned) => {
    isPinned = Boolean(pinned);
  });

  ipcMain.on('planner:hide', () => {
    if (mainWindow) mainWindow.hide();
  });

  ipcMain.handle('planner:set-shortcut', (_event, accelerator) => {
    return registerShortcut(accelerator);
  });

  ipcMain.handle('planner:set-login-item', (_event, enabled) => {
    try {
      app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('planner:system-theme', () => {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  });

  ipcMain.handle('planner:open-external', (_event, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      shell.openExternal(url);
      return { ok: true };
    }
    return { ok: false };
  });

  // Google Calendar two-way sync IPC
  ipcMain.handle('gcal:status', () => gcal.getPublicStatus());

  ipcMain.handle('gcal:save-credentials', (_event, creds) => {
    return gcal.saveCredentials(creds || {});
  });

  ipcMain.handle('gcal:import-credentials', async () => {
    isDialogOpen = true;
    try {
      return await gcal.importCredentialsFile(mainWindow);
    } finally {
      isDialogOpen = false;
      if (mainWindow) mainWindow.focus();
    }
  });

  ipcMain.handle('gcal:connect', async () => {
    try {
      const status = await gcal.connect(() => {
        showPopover();
      });
      return { ok: true, status };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:disconnect', () => {
    return gcal.disconnect();
  });

  ipcMain.handle('gcal:update-prefs', (_event, prefs) => {
    return gcal.updateCalendarPrefs(prefs || {});
  });

  ipcMain.handle('gcal:list-calendars', async () => {
    try {
      const calendars = await gcal.listCalendars();
      return { ok: true, calendars };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:list-events', async (_event, range) => {
    try {
      const res = await gcal.listEvents(range);
      return { ok: true, ...res };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:create-event', async (_event, payload) => {
    try {
      const created = await gcal.createEvent(payload);
      return { ok: true, event: created };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:update-event', async (_event, payload) => {
    try {
      const updated = await gcal.updateEvent(payload);
      return { ok: true, event: updated };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:delete-event', async (_event, payload) => {
    try {
      await gcal.deleteEvent(payload);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:add-ical', async (_event, payload) => {
    try {
      const status = await gcal.addICalFeed(payload || {});
      return { ok: true, status };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('gcal:remove-ical', (_event, feedId) => {
    return gcal.removeICalFeed(feedId);
  });

  ipcMain.handle('gcal:toggle-ical', (_event, { id, enabled }) => {
    return gcal.toggleICalFeed(id, enabled);
  });

  ipcMain.handle('gcal:list-ical-events', async (_event, range) => {
    try {
      const res = await gcal.listICalEvents(range);
      return { ok: true, ...res };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  // Spotify native macOS Now Playing IPC
  ipcMain.handle('spotify:get-state', async () => {
    return spotify ? await spotify.pollNow() : { running: false, isPlaying: false };
  });

  ipcMain.handle('spotify:control', async (_event, { action, value }) => {
    if (!spotify) return { ok: false };
    return await spotify.runControl(action, value);
  });

  // Pomodoro Focus Shield (App & Website Blocker) IPC
  ipcMain.handle('blocker:set-state', (_event, payload) => {
    if (!focusBlocker) return { active: false };
    return focusBlocker.updateState(payload || {});
  });

  ipcMain.handle('blocker:get-state', () => {
    return focusBlocker ? focusBlocker.getStatus() : { active: false };
  });

  ipcMain.handle('blocker:dnd-status', async (_event, payload) => {
    if (!focusBlocker) return { supported: false, ready: false, hasOn: false, hasOff: false };
    return await focusBlocker.getDndShortcutsStatus(payload || {});
  });

  ipcMain.handle('blocker:install-dnd-shortcut', async (_event, { which } = {}) => {
    if (!focusBlocker) return { ok: false, error: 'Focus Shield not ready.' };
    return await focusBlocker.installDndShortcut(which);
  });

  // Piggy Bank Reward Store AI Price Balancer IPC
  ipcMain.handle('rewards:ai-status', () => coinBalancer.getAIConfigStatus());

  ipcMain.handle('rewards:save-ai-key', (_event, { apiKey }) => {
    return coinBalancer.saveAIConfig({ geminiApiKey: apiKey });
  });

  ipcMain.handle('rewards:balance-item', async (_event, payload) => {
    return await coinBalancer.balanceRewardItem(payload || {});
  });

  ipcMain.handle('tasks:evaluate', async (_event, payload) => {
    if (!taskValuator) return { difficulty: 'medium', baseCoins: 20, minMinutes: 10, reason: 'Standard task', source: 'local-ai' };
    return await taskValuator.evaluateTask(payload || {});
  });

  // Firebase Cloud Sync & Global Leaderboards IPC
  ipcMain.handle('cloud:get-status', async () => {
    if (!firebaseSync) return { configured: false, signedIn: false };
    return await firebaseSync.init();
  });

  ipcMain.handle('cloud:sign-in-anon', async (_event, plannerData) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.signInAnonymous(plannerData || store.loadData());
  });

  ipcMain.handle('cloud:sign-up-email', async (_event, { email, password, displayName, plannerData }) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.signUpEmail({ email, password, displayName }, plannerData || store.loadData());
  });

  ipcMain.handle('cloud:sign-in-email', async (_event, { email, password }) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.signInEmail({ email, password });
  });

  ipcMain.handle('cloud:upgrade-guest', async (_event, { email, password, displayName, plannerData }) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.upgradeGuestToEmail({ email, password, displayName }, plannerData || store.loadData());
  });

  ipcMain.handle('cloud:sign-out', async () => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.signOutUser();
  });

  ipcMain.handle('cloud:update-prefs', async (_event, { displayName, leaderboardOptIn, plannerData }) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.updatePreferences(
      { displayName, leaderboardOptIn },
      plannerData || store.loadData()
    );
  });

  ipcMain.handle('cloud:push-sync', async (_event, { plannerData, updatedAt } = {}) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.pushSync(plannerData || store.loadData(), { updatedAt });
  });

  ipcMain.handle('cloud:pull-sync', async (_event, existingLocalData) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    const res = await firebaseSync.pullSync(existingLocalData || store.loadData());
    if (res.ok && res.exists && res.data) {
      store.saveData(res.data);
    }
    return res;
  });

  ipcMain.handle('cloud:smart-sync', async (_event, { plannerData, preferCloud } = {}) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    const res = await firebaseSync.smartSync(plannerData || store.loadData(), { preferCloud });
    if (res.ok && res.action === 'pulled' && res.data) {
      store.saveData(res.data);
    }
    return res;
  });

  ipcMain.handle('cloud:leaderboard', async (_event, opts) => {
    if (!firebaseSync) return { ok: false, error: 'Cloud service not ready.' };
    return await firebaseSync.fetchLeaderboard(opts || {});
  });

  // App Update Checker & Instant OTA Updater IPC
  ipcMain.handle('updater:get-state', () => {
    return updateChecker
      ? updateChecker.getState()
      : { currentVersion: getActiveVersion(), updateAvailable: false };
  });

  ipcMain.handle('updater:check-now', async () => {
    if (!updateChecker) return { currentVersion: getActiveVersion(), updateAvailable: false };
    return await updateChecker.checkNow({ silent: false });
  });

  ipcMain.handle('updater:install-ota', async () => {
    if (!updateChecker) return { ok: false, error: 'Updater not ready.' };
    return await updateChecker.installOtaUpdate();
  });

  ipcMain.on('planner:quit', () => {
    isQuitting = true;
    app.quit();
  });
}

app.whenReady().then(() => {
  markOtaBootHealthy();

  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide();
  }

  firebaseSync = new FirebaseSyncService({
    userDataDir: app.getPath('userData'),
    safeStorageRef: safeStorage,
    mergeData: store.mergeWithDefaults,
    onStatusChanged: (status) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('cloud:status', status);
      }
    }
  });
  firebaseSync.init().catch(() => {});
  taskValuator = new TaskValuator({ firebaseApp: firebaseSync.firebaseApp });

  updateChecker = new UpdateChecker({
    currentVersion: getActiveVersion(),
    bundledVersion: getBundledVersion(),
    otaActive: process.env.PIGGY_OTA_ACTIVE === '1',
    userDataDir: app.getPath('userData'),
    onStatusChanged: (state) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('updater:status', state);
      }
    },
    onRequestRelaunch: () => {
      isQuitting = true;
      if (spotify) spotify.destroy();
      if (focusBlocker) focusBlocker.destroy();
      if (updateChecker) updateChecker.stop();
      globalShortcut.unregisterAll();
      app.relaunch();
      app.exit(0);
    }
  });
  updateChecker.start();

  setupIPC();
  createTray();
  createWindow();

  const initialData = store.loadData();
  const shortcut = (initialData.settings && initialData.settings.shortcut) || 'CommandOrControl+Shift+P';
  registerShortcut(shortcut);

  nativeTheme.on('updated', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(
        'planner:theme-changed',
        nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
      );
    }
  });

  // Open briefly on first launch so the user immediately sees where the popup lives
  mainWindow.once('ready-to-show', () => {
    showPopover();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  if (spotify) spotify.destroy();
  if (focusBlocker) focusBlocker.destroy();
  if (updateChecker) updateChecker.stop();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', (e) => {
  // Keep running in the menu bar
  e.preventDefault();
});
