const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('plannerAPI', {
  loadData: () => ipcRenderer.invoke('planner:load'),
  saveData: (data) => ipcRenderer.invoke('planner:save', data),
  exportData: (data) => ipcRenderer.invoke('planner:export', data),
  importData: () => ipcRenderer.invoke('planner:import'),
  resetData: () => ipcRenderer.invoke('planner:reset'),
  getDataPath: () => ipcRenderer.invoke('planner:data-path'),

  notify: (payload) => ipcRenderer.invoke('planner:notify', payload),
  setTrayStatus: (payload) => ipcRenderer.send('planner:tray-status', payload),
  setPinned: (pinned) => ipcRenderer.send('planner:set-pinned', pinned),
  hideWindow: () => ipcRenderer.send('planner:hide'),
  setShortcut: (accelerator) => ipcRenderer.invoke('planner:set-shortcut', accelerator),
  setLaunchAtLogin: (enabled) => ipcRenderer.invoke('planner:set-login-item', enabled),
  getSystemTheme: () => ipcRenderer.invoke('planner:system-theme'),
  openExternal: (url) => ipcRenderer.invoke('planner:open-external', url),
  quitApp: () => ipcRenderer.send('planner:quit'),

  spotify: {
    getState: () => ipcRenderer.invoke('spotify:get-state'),
    control: (action, value) => ipcRenderer.invoke('spotify:control', { action, value }),
    onState: (cb) => ipcRenderer.on('spotify:state', (_e, state) => cb(state))
  },

  blocker: {
    setState: (payload) => ipcRenderer.invoke('blocker:set-state', payload),
    getState: () => ipcRenderer.invoke('blocker:get-state'),
    getDndStatus: (payload) => ipcRenderer.invoke('blocker:dnd-status', payload),
    installDndShortcut: (which) => ipcRenderer.invoke('blocker:install-dnd-shortcut', { which }),
    onBlocked: (cb) => ipcRenderer.on('blocker:blocked', (_e, evt) => cb(evt))
  },

  rewards: {
    getAIStatus: () => ipcRenderer.invoke('rewards:ai-status'),
    saveAIKey: (apiKey) => ipcRenderer.invoke('rewards:save-ai-key', { apiKey }),
    balanceItem: (payload) => ipcRenderer.invoke('rewards:balance-item', payload)
  },

  tasks: {
    evaluate: (payload) => ipcRenderer.invoke('tasks:evaluate', payload)
  },

  cloud: {
    getStatus: () => ipcRenderer.invoke('cloud:get-status'),
    signInAnonymous: (plannerData) => ipcRenderer.invoke('cloud:sign-in-anon', plannerData),
    signUpEmail: (payload) => ipcRenderer.invoke('cloud:sign-up-email', payload),
    signInEmail: (payload) => ipcRenderer.invoke('cloud:sign-in-email', payload),
    upgradeGuest: (payload) => ipcRenderer.invoke('cloud:upgrade-guest', payload),
    signOut: () => ipcRenderer.invoke('cloud:sign-out'),
    updatePrefs: (payload) => ipcRenderer.invoke('cloud:update-prefs', payload),
    pushSync: (payload) => ipcRenderer.invoke('cloud:push-sync', payload),
    pullSync: (existingLocalData) => ipcRenderer.invoke('cloud:pull-sync', existingLocalData),
    smartSync: (payload) => ipcRenderer.invoke('cloud:smart-sync', payload),
    fetchLeaderboard: (opts) => ipcRenderer.invoke('cloud:leaderboard', opts),
    onStatus: (cb) => ipcRenderer.on('cloud:status', (_e, status) => cb(status))
  },

  updater: {
    getState: () => ipcRenderer.invoke('updater:get-state'),
    checkNow: () => ipcRenderer.invoke('updater:check-now'),
    installOta: () => ipcRenderer.invoke('updater:install-ota'),
    onStatus: (cb) => ipcRenderer.on('updater:status', (_e, state) => cb(state))
  },

  gcal: {
    getStatus: () => ipcRenderer.invoke('gcal:status'),
    saveCredentials: (creds) => ipcRenderer.invoke('gcal:save-credentials', creds),
    importCredentials: () => ipcRenderer.invoke('gcal:import-credentials'),
    connect: () => ipcRenderer.invoke('gcal:connect'),
    disconnect: () => ipcRenderer.invoke('gcal:disconnect'),
    updatePrefs: (prefs) => ipcRenderer.invoke('gcal:update-prefs', prefs),
    listCalendars: () => ipcRenderer.invoke('gcal:list-calendars'),
    listEvents: (range) => ipcRenderer.invoke('gcal:list-events', range),
    createEvent: (payload) => ipcRenderer.invoke('gcal:create-event', payload),
    updateEvent: (payload) => ipcRenderer.invoke('gcal:update-event', payload),
    deleteEvent: (payload) => ipcRenderer.invoke('gcal:delete-event', payload),
    addICalFeed: (payload) => ipcRenderer.invoke('gcal:add-ical', payload),
    removeICalFeed: (feedId) => ipcRenderer.invoke('gcal:remove-ical', feedId),
    toggleICalFeed: (payload) => ipcRenderer.invoke('gcal:toggle-ical', payload),
    listICalEvents: (range) => ipcRenderer.invoke('gcal:list-ical-events', range)
  },

  onWindowShown: (cb) => ipcRenderer.on('planner:shown', (_e, meta) => cb(meta)),
  onQuickAction: (cb) => ipcRenderer.on('planner:quick-action', (_e, action) => cb(action)),
  onThemeChanged: (cb) => ipcRenderer.on('planner:theme-changed', (_e, theme) => cb(theme)),
  onPinnedChanged: (cb) => ipcRenderer.on('planner:pinned-changed', (_e, pinned) => cb(pinned))
});
