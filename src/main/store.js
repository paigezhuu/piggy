const fs = require('fs');
const path = require('path');
const { app, dialog } = require('electron');

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createDefaultData() {
  const today = getTodayKey();
  const nowHour = Math.min(Math.max(new Date().getHours(), 8), 20);
  const nextHour = Math.min(nowHour + 1, 22);

  return {
    version: 1,
    projects: [
      { id: 'proj_work', name: 'Work', color: '#6366f1', icon: '💼' },
      { id: 'proj_personal', name: 'Personal', color: '#10b981', icon: '🌿' },
      { id: 'proj_school', name: 'School', color: '#f59e0b', icon: '📚' },
      { id: 'proj_health', name: 'Health', color: '#ec4899', icon: '⚡' }
    ],
    tasks: [
      {
        id: 'task_welcome_1',
        title: 'Plan today’s top 3 priorities',
        notes: 'Click any task to expand notes, schedule a time block, or launch a Pomodoro focus session.',
        priority: 'high',
        difficulty: 'medium',
        projectId: 'proj_personal',
        dueDate: today,
        reminderTime: '',
        reminded: false,
        completed: false,
        earnedCoins: 0,
        createdAt: Date.now() - 3600000
      },
      {
        id: 'task_welcome_2',
        title: 'Try a 25-minute Focus Timer session',
        notes: 'Your countdown shows right in the macOS menu bar while you work.',
        priority: 'medium',
        difficulty: 'easy',
        projectId: 'proj_work',
        dueDate: today,
        reminderTime: '',
        reminded: false,
        completed: false,
        earnedCoins: 0,
        createdAt: Date.now() - 1800000
      },
      {
        id: 'task_welcome_3',
        title: 'Press ⌘⇧P anytime to pop open Planner',
        notes: 'You can customize the shortcut, projects, and theme inside Settings.',
        priority: 'low',
        difficulty: 'easy',
        projectId: 'proj_school',
        dueDate: today,
        reminderTime: '',
        reminded: false,
        completed: false,
        earnedCoins: 0,
        createdAt: Date.now() - 900000
      }
    ],
    blocks: [
      {
        id: 'block_welcome_1',
        date: today,
        title: 'Deep Focus Block',
        startMinutes: nowHour * 60,
        durationMinutes: 60,
        projectId: 'proj_work',
        taskId: 'task_welcome_2',
        completed: false,
        reminded: false
      },
      {
        id: 'block_welcome_2',
        date: today,
        title: 'Quick Reset & Walk',
        startMinutes: nextHour * 60 + 30,
        durationMinutes: 30,
        projectId: 'proj_health',
        taskId: null,
        completed: false,
        reminded: false
      }
    ],
    scratchpad: 'Quick scratchpad — jot down ideas, links, or reminders here. Everything auto-saves locally.',
    notes: [
      {
        id: 'note_welcome_1',
        title: 'Getting Started',
        content: '• Pin the popup using the pin icon in the top-right to keep it floating while you work.\n• Right-click the menu bar icon for quick actions.\n• Add custom projects & colors in Settings.',
        projectId: 'proj_personal',
        pinned: true,
        updatedAt: Date.now()
      }
    ],
    focusStats: {
      sessionsByDate: {},
      minutesByDate: {}
    },
    gamification: {
      piggyName: 'Piggie',
      coins: 25,
      lifetimeCoins: 25,
      streakDays: 0,
      lastActiveDate: '',
      dailyEarnedByDate: {},
      dailyTaskCoinsByDate: {},
      claimedHolidayGifts: {},
      unlockedItems: ['color_pink'],
      itemCounts: { color_pink: 1 },
      duplicateSellPrices: {},
      dailyShopPurchasedByDate: {},
      recentPackPulls: {},
      equipped: {
        hat: '',
        face: '',
        accessory: '',
        color: 'color_pink',
        aura: ''
      },
      storeItems: [
        {
          id: 'item_boba',
          name: 'Boba Tea or Iced Coffee',
          icon: '🧋',
          priceUsd: 7,
          coins: 65,
          repeatable: true,
          redeemedCount: 0,
          tier: 'Quick Treat',
          reasoning: 'At $7.00, 65 coins is ~1 productive day — a sweet daily reward!'
        },
        {
          id: 'item_game',
          name: '45 Min Guilt-Free Gaming',
          icon: '🎮',
          priceUsd: 0,
          coins: 50,
          repeatable: true,
          redeemedCount: 0,
          tier: 'Quick Treat',
          reasoning: 'Earnable after finishing 2–3 solid tasks.'
        },
        {
          id: 'item_book',
          name: 'New Book or Vinyl',
          icon: '📖',
          priceUsd: 22,
          coins: 190,
          repeatable: false,
          redeemedCount: 0,
          tier: 'Mid Reward',
          reasoning: 'At $22.00, 190 coins takes ~2.5 days of consistent progress.'
        }
      ],
      history: []
    },
    budget: {
      monthlyLimit: 200,
      autoLogRewards: true,
      transactions: []
    },
    syncedEvents: [],
    syncedCalendarMeta: {
      accountEmail: '',
      lastSyncedAt: 0,
      calendars: []
    },
    settings: {
      theme: 'system', // 'system' | 'dark' | 'light'
      accent: '#6366f1',
      shortcut: 'CommandOrControl+Shift+P',
      showTrayCount: false,
      soundEnabled: true,
      launchAtLogin: false,
      pomodoro: {
        focus: 25,
        shortBreak: 5,
        longBreak: 15,
        cyclesBeforeLong: 4
      },
      focusBlocker: {
        enabled: true,
        silenceNotifications: true,
        dndShortcutOn: '',
        dndShortcutOff: '',
        apps: ['Roblox', 'Risk', 'Messages'],
        websites: ['setwithfriends.com', 'instagram.com', 'tiktok.com', 'snapchat.com']
      }
    }
  };
}

function getDataFilePath() {
  return path.join(app.getPath('userData'), 'planner-data.json');
}

function mergeWithDefaults(parsed) {
  const defaults = createDefaultData();
  return {
    ...defaults,
    ...parsed,
    projects: Array.isArray(parsed.projects) && parsed.projects.length > 0 ? parsed.projects : defaults.projects,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : defaults.scratchpad,
    focusStats: {
      sessionsByDate: (parsed.focusStats && parsed.focusStats.sessionsByDate) || {},
      minutesByDate: (parsed.focusStats && parsed.focusStats.minutesByDate) || {}
    },
    gamification: {
      ...defaults.gamification,
      ...(parsed.gamification || {}),
      dailyEarnedByDate: (parsed.gamification && parsed.gamification.dailyEarnedByDate) || {},
      dailyTaskCoinsByDate: (parsed.gamification && parsed.gamification.dailyTaskCoinsByDate) || {},
      claimedHolidayGifts: (parsed.gamification && parsed.gamification.claimedHolidayGifts && typeof parsed.gamification.claimedHolidayGifts === 'object')
        ? parsed.gamification.claimedHolidayGifts
        : {},
      unlockedItems: Array.isArray(parsed.gamification && parsed.gamification.unlockedItems)
        ? parsed.gamification.unlockedItems
        : defaults.gamification.unlockedItems,
      itemCounts: (parsed.gamification && parsed.gamification.itemCounts && typeof parsed.gamification.itemCounts === 'object')
        ? parsed.gamification.itemCounts
        : defaults.gamification.itemCounts,
      duplicateSellPrices: (parsed.gamification && parsed.gamification.duplicateSellPrices && typeof parsed.gamification.duplicateSellPrices === 'object')
        ? parsed.gamification.duplicateSellPrices
        : {},
      dailyShopPurchasedByDate: (parsed.gamification && parsed.gamification.dailyShopPurchasedByDate && typeof parsed.gamification.dailyShopPurchasedByDate === 'object')
        ? parsed.gamification.dailyShopPurchasedByDate
        : {},
      recentPackPulls: (parsed.gamification && parsed.gamification.recentPackPulls && typeof parsed.gamification.recentPackPulls === 'object')
        ? parsed.gamification.recentPackPulls
        : {},
      equipped: {
        ...defaults.gamification.equipped,
        ...((parsed.gamification && parsed.gamification.equipped) || {})
      },
      storeItems: Array.isArray(parsed.gamification && parsed.gamification.storeItems)
        ? parsed.gamification.storeItems
        : defaults.gamification.storeItems,
      history: Array.isArray(parsed.gamification && parsed.gamification.history)
        ? parsed.gamification.history
        : []
    },
    budget: {
      monthlyLimit: typeof (parsed.budget && parsed.budget.monthlyLimit) === 'number'
        ? parsed.budget.monthlyLimit
        : defaults.budget.monthlyLimit,
      autoLogRewards: typeof (parsed.budget && parsed.budget.autoLogRewards) === 'boolean'
        ? parsed.budget.autoLogRewards
        : defaults.budget.autoLogRewards,
      transactions: Array.isArray(parsed.budget && parsed.budget.transactions)
        ? parsed.budget.transactions
        : []
    },
    syncedEvents: Array.isArray(parsed.syncedEvents) ? parsed.syncedEvents : [],
    syncedCalendarMeta: {
      accountEmail: (parsed.syncedCalendarMeta && parsed.syncedCalendarMeta.accountEmail) || '',
      lastSyncedAt: (parsed.syncedCalendarMeta && parsed.syncedCalendarMeta.lastSyncedAt) || 0,
      calendars: Array.isArray(parsed.syncedCalendarMeta && parsed.syncedCalendarMeta.calendars)
        ? parsed.syncedCalendarMeta.calendars
        : []
    },
    settings: {
      ...defaults.settings,
      ...(parsed.settings || {}),
      pomodoro: {
        ...defaults.settings.pomodoro,
        ...((parsed.settings && parsed.settings.pomodoro) || {}),
        focus: Math.max(
          5,
          Math.min(
            120,
            Math.round(Number(parsed.settings?.pomodoro?.focus) || defaults.settings.pomodoro.focus)
          )
        )
      },
      focusBlocker: {
        ...defaults.settings.focusBlocker,
        ...((parsed.settings && parsed.settings.focusBlocker) || {}),
        silenceNotifications: typeof parsed.settings?.focusBlocker?.silenceNotifications === 'boolean'
          ? parsed.settings.focusBlocker.silenceNotifications
          : defaults.settings.focusBlocker.silenceNotifications,
        apps: Array.isArray(parsed.settings?.focusBlocker?.apps)
          ? parsed.settings.focusBlocker.apps
          : defaults.settings.focusBlocker.apps,
        websites: Array.isArray(parsed.settings?.focusBlocker?.websites)
          ? parsed.settings.focusBlocker.websites
          : defaults.settings.focusBlocker.websites
      }
    }
  };
}

function loadData() {
  const filePath = getDataFilePath();
  try {
    if (!fs.existsSync(filePath)) {
      const initial = createDefaultData();
      saveData(initial);
      return initial;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    return mergeWithDefaults(JSON.parse(raw));
  } catch (err) {
    console.error('Failed to load planner data, using defaults:', err);
    return createDefaultData();
  }
}

function saveData(data) {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return true;
}

async function exportData(parentWin, data) {
  const result = await dialog.showSaveDialog(parentWin, {
    title: 'Export Planner Backup',
    defaultPath: `planner-backup-${getTodayKey()}.json`,
    filters: [{ name: 'JSON Files', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }
  fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { canceled: false, filePath: result.filePath };
}

async function importData(parentWin) {
  const result = await dialog.showOpenDialog(parentWin, {
    title: 'Import Planner Backup',
    properties: ['openFile'],
    filters: [{ name: 'JSON Files', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePaths || !result.filePaths[0]) {
    return { canceled: true };
  }
  const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
  const parsed = mergeWithDefaults(JSON.parse(raw));
  saveData(parsed);
  return { canceled: false, data: parsed };
}

module.exports = {
  loadData,
  saveData,
  exportData,
  importData,
  createDefaultData,
  mergeWithDefaults,
  getDataFilePath
};
