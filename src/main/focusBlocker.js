const path = require('path');
const { pathToFileURL } = require('url');
const { execFile, execFileSync } = require('child_process');
const { Notification } = require('electron');

const CHROMIUM_BROWSERS = ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Vivaldi', 'Opera'];

function execFileAsync(cmd, args, timeout = 3000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout }, (err, stdout, stderr) => {
      if (err) reject(new Error((stderr || err.message || '').trim()));
      else resolve((stdout || '').trim());
    });
  });
}

function normalizeDomain(input) {
  let clean = String(input || '').trim().toLowerCase();
  if (!clean) return '';
  clean = clean.replace(/^https?:\/\//, '');
  clean = clean.replace(/^www\./, '');
  clean = clean.split('/')[0].split('?')[0].split('#')[0];
  clean = clean.replace(/:\d+$/, '');
  if (clean && !clean.includes('.')) {
    clean = `${clean}.com`;
  }
  return clean;
}

function normalizeAppName(input) {
  return String(input || '').trim().replace(/\.app$/i, '');
}

function urlMatchesBlockedDomains(rawUrl, domains) {
  if (!rawUrl || !domains || domains.length === 0) return null;
  if (!/^https?:\/\//i.test(rawUrl)) return null;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    for (const domain of domains) {
      if (!domain) continue;
      if (host === domain || host.endsWith(`.${domain}`)) {
        return domain;
      }
    }
  } catch (_) {}
  return null;
}

function processMatchesBlockedApp(commPath, appRules) {
  if (!commPath || !appRules || appRules.length === 0) return null;

  // Never touch system daemons or helper paths outside /Applications, /System/Applications, ~/Applications, Steam
  const lowerPath = commPath.toLowerCase();
  if (
    lowerPath.startsWith('/usr/') ||
    lowerPath.startsWith('/sbin/') ||
    lowerPath.startsWith('/bin/') ||
    lowerPath.startsWith('/system/library/')
  ) {
    return null;
  }

  // Extract .app bundle name if present (e.g. "/Applications/RISK Global Domination.app/Contents/MacOS/RISK")
  const appMatches = [...commPath.matchAll(/\/([^/]+)\.app\//gi)];
  const bundleNames = appMatches.map((m) => m[1].toLowerCase());
  const execBase = path.basename(commPath).toLowerCase();

  for (const rawRule of appRules) {
    const rule = normalizeAppName(rawRule).toLowerCase();
    if (!rule) continue;

    // Match bundle name cleanly (exact or word-prefix like "risk" -> "risk global domination")
    for (const bName of bundleNames) {
      if (
        bName === rule ||
        bName.startsWith(`${rule} `) ||
        bName.startsWith(`${rule}-`) ||
        bName.startsWith(`${rule}:`)
      ) {
        return { rule: rawRule, displayName: appMatches[0]?.[1] || rawRule };
      }
    }

    // Match executable basename cleanly (e.g. "RobloxPlayer", "Messages", "RISK")
    if (
      execBase === rule ||
      execBase === `${rule}player` ||
      execBase.startsWith(`${rule} `) ||
      execBase.startsWith(`${rule}-`)
    ) {
      return { rule: rawRule, displayName: path.basename(commPath) };
    }
  }

  return null;
}

class FocusBlocker {
  constructor(onBlockedEvent) {
    this.onBlockedEvent = onBlockedEvent;
    this.active = false;
    this.notificationsSilenced = false;
    this.savedAlertVolume = null;
    this.dndShortcutActive = false;
    this.config = {
      enabled: true,
      silenceNotifications: true,
      dndShortcutOn: '',
      dndShortcutOff: '',
      apps: ['Roblox', 'Risk', 'Messages'],
      websites: ['setwithfriends.com', 'instagram.com', 'tiktok.com', 'snapchat.com']
    };
    this.timer = null;
    this.checking = false;
    this.lastNotified = new Map();
    const blockedHtmlPath = path
      .join(__dirname, '../renderer/blocked.html')
      .replace(/app\.asar([/\\])/, 'app.asar.unpacked$1');
    this.blockedPageBaseUrl = pathToFileURL(blockedHtmlPath).toString();
  }

  getStatus() {
    return {
      active: this.active,
      notificationsSilenced: this.notificationsSilenced,
      enabled: this.config.enabled,
      silenceNotifications: this.config.silenceNotifications,
      apps: [...this.config.apps],
      websites: [...this.config.websites]
    };
  }

  updateState({ active, enabled, silenceNotifications, dndShortcutOn, dndShortcutOff, apps, websites }) {
    if (typeof enabled === 'boolean') this.config.enabled = enabled;
    if (typeof silenceNotifications === 'boolean') this.config.silenceNotifications = silenceNotifications;
    if (typeof dndShortcutOn === 'string') this.config.dndShortcutOn = dndShortcutOn.trim();
    if (typeof dndShortcutOff === 'string') this.config.dndShortcutOff = dndShortcutOff.trim();
    if (Array.isArray(apps)) {
      this.config.apps = apps.map(normalizeAppName).filter(Boolean);
    }
    if (Array.isArray(websites)) {
      this.config.websites = [...new Set(websites.map(normalizeDomain).filter(Boolean))];
    }

    const shouldBlock = Boolean(active && this.config.enabled);
    if (shouldBlock && !this.active) {
      this.active = true;
      this.startLoop();
    } else if (!shouldBlock && this.active) {
      this.active = false;
      this.stopLoop();
    } else if (shouldBlock && this.active) {
      this.enforceNow();
    }

    // Independently manage macOS notification silencing during active Focus sessions
    const shouldSilence = Boolean(active && this.config.silenceNotifications);
    if (shouldSilence && !this.notificationsSilenced) {
      this.enableNotificationSilence();
    } else if (!shouldSilence && this.notificationsSilenced) {
      this.disableNotificationSilence(false);
    }

    return this.getStatus();
  }

  async enableNotificationSilence() {
    if (process.platform !== 'darwin' || this.notificationsSilenced) return;
    this.notificationsSilenced = true;

    try {
      // Save current macOS alert volume (notification pings only — Spotify/media volume stays untouched!)
      const cur = await execFileAsync('osascript', ['-e', 'alert volume of (get volume settings)'], 2000);
      const parsed = Number(cur);
      this.savedAlertVolume = Number.isFinite(parsed) ? Math.max(0, Math.min(100, Math.round(parsed))) : 50;
      await execFileAsync('osascript', ['-e', 'set volume alert volume 0'], 2000);
    } catch (_) {}

    // Optional Apple Shortcut for full macOS Do Not Disturb banner suppression
    if (this.config.dndShortcutOn) {
      try {
        await execFileAsync('/usr/bin/shortcuts', ['run', this.config.dndShortcutOn], 5000);
        this.dndShortcutActive = true;
      } catch (_) {}
    }
  }

  disableNotificationSilence(sync = false) {
    if (process.platform !== 'darwin' || !this.notificationsSilenced) return;
    this.notificationsSilenced = false;

    const restoreVol = this.savedAlertVolume !== null ? this.savedAlertVolume : 50;
    this.savedAlertVolume = null;

    if (sync) {
      try {
        execFileSync('osascript', ['-e', `set volume alert volume ${restoreVol}`], { timeout: 2000 });
      } catch (_) {}
      if (this.dndShortcutActive && this.config.dndShortcutOff) {
        try {
          execFileSync('/usr/bin/shortcuts', ['run', this.config.dndShortcutOff], { timeout: 3000 });
        } catch (_) {}
      }
      this.dndShortcutActive = false;
      return;
    }

    execFileAsync('osascript', ['-e', `set volume alert volume ${restoreVol}`], 2000).catch(() => {});
    if (this.dndShortcutActive && this.config.dndShortcutOff) {
      this.dndShortcutActive = false;
      execFileAsync('/usr/bin/shortcuts', ['run', this.config.dndShortcutOff], 5000).catch(() => {});
    }
  }

  startLoop() {
    this.stopLoop();
    this.enforceNow();
    this.timer = setInterval(() => this.enforceNow(), 1500);
  }

  stopLoop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  notifyBlocked(kind, target) {
    const key = `${kind}:${target.toLowerCase()}`;
    const now = Date.now();
    if (now - (this.lastNotified.get(key) || 0) < 8000) return;
    this.lastNotified.set(key, now);

    if (!this.notificationsSilenced && Notification.isSupported()) {
      const n = new Notification({
        title: 'Focus Shield Active',
        body: kind === 'app'
          ? `Blocked ${target} during your Pomodoro focus session.`
          : `Blocked ${target} during your Pomodoro focus session.`,
        silent: true
      });
      n.show();
    }
    if (typeof this.onBlockedEvent === 'function') {
      this.onBlockedEvent({ kind, target });
    }
  }

  async enforceNow() {
    if (!this.active || this.checking || process.platform !== 'darwin') return;
    this.checking = true;
    try {
      await Promise.all([
        this.enforceBlockedApps(),
        this.enforceBlockedWebsites()
      ]);
    } catch (_) {
      // Never crash main process on transient OS errors
    } finally {
      this.checking = false;
    }
  }

  async enforceBlockedApps() {
    if (!this.config.apps || this.config.apps.length === 0) return;

    let psOut = '';
    try {
      psOut = await execFileAsync('ps', ['-axo', 'pid=,comm='], 2000);
    } catch (_) {
      return;
    }

    const myPid = process.pid;
    const toTerminate = [];

    for (const line of psOut.split('\n')) {
      const m = line.trim().match(/^(\d+)\s+(.+)$/);
      if (!m) continue;
      const pid = Number(m[1]);
      const comm = m[2].trim();
      if (!pid || pid === myPid) continue;

      const hit = processMatchesBlockedApp(comm, this.config.apps);
      if (hit) {
        toTerminate.push({ pid, comm, ...hit });
      }
    }

    if (toTerminate.length === 0) return;

    const handledRules = new Set();
    for (const proc of toTerminate) {
      // First try graceful AppleScript quit for standard macOS apps like Messages
      const appNameForQuit = proc.displayName;
      if (!handledRules.has(proc.rule.toLowerCase())) {
        handledRules.add(proc.rule.toLowerCase());
        this.notifyBlocked('app', proc.rule);
        if (proc.rule.toLowerCase() === 'messages') {
          try {
            await execFileAsync('osascript', ['-e', 'tell application "Messages" to quit'], 1500);
            continue;
          } catch (_) {}
        }
      }

      try {
        process.kill(proc.pid, 'SIGTERM');
      } catch (_) {}

      // Follow up with SIGKILL for games (RobloxPlayer / Unity games) that ignore SIGTERM
      setTimeout(() => {
        if (!this.active) return;
        try {
          process.kill(proc.pid, 0); // Throws if already exited
          process.kill(proc.pid, 'SIGKILL');
        } catch (_) {}
      }, 600);
    }
  }

  async enforceBlockedWebsites() {
    const domains = this.config.websites;
    if (!domains || domains.length === 0) return;

    // Quickly check which supported browsers are actually running via ps (zero AppleScript launch risk)
    let psOut = '';
    try {
      psOut = await execFileAsync('ps', ['-axo', 'comm='], 2000);
    } catch (_) {
      return;
    }

    const runningBrowsers = [];
    for (const b of CHROMIUM_BROWSERS) {
      if (psOut.includes(`/${b}.app/`)) runningBrowsers.push({ type: 'chromium', name: b });
    }
    if (psOut.includes('/Safari.app/')) runningBrowsers.push({ type: 'safari', name: 'Safari' });
    if (psOut.includes('/Arc.app/')) runningBrowsers.push({ type: 'arc', name: 'Arc' });

    if (runningBrowsers.length === 0) return;

    const domainListAS = domains
      .map((d) => `"${d.replace(/["\\]/g, '')}"`)
      .join(', ');
    const baseBlockedUrl = this.blockedPageBaseUrl.replace(/["\\]/g, '');

    await Promise.all(runningBrowsers.map(async (browser) => {
      const script = this.buildBrowserCheckScript(browser, domainListAS, baseBlockedUrl);
      try {
        const blockedSites = await execFileAsync('osascript', ['-e', script], 2500);
        if (blockedSites) {
          for (const site of blockedSites.split('\n').map((s) => s.trim()).filter(Boolean)) {
            this.notifyBlocked('website', site);
          }
        }
      } catch (_) {
        // Ignore if user hasn't granted Automation permission for a particular browser yet
      }
    }));
  }

  buildBrowserCheckScript(browser, domainListAS, baseBlockedUrl) {
    // Helper function in AppleScript to extract hostname and check against blocked domains
    const helper = `
      on matchBlocked(u, blockedList)
        if u does not start with "http://" and u does not start with "https://" then return ""
        set restStr to u
        if restStr starts with "https://" then
          set restStr to text 9 thru -1 of restStr
        else if restStr starts with "http://" then
          set restStr to text 8 thru -1 of restStr
        end if
        set AppleScript's text item delimiters to "/"
        set hostPart to text item 1 of restStr
        set AppleScript's text item delimiters to "?"
        set hostPart to text item 1 of hostPart
        set AppleScript's text item delimiters to "#"
        set hostPart to text item 1 of hostPart
        set AppleScript's text item delimiters to ":"
        set hostPart to text item 1 of hostPart
        set AppleScript's text item delimiters to ""
        repeat with d in blockedList
          set dom to contents of d
          if hostPart is dom or hostPart ends with ("." & dom) then
            return dom
          end if
        end repeat
        return ""
      end matchBlocked
    `;

    if (browser.type === 'arc') {
      return `
        ${helper}
        set blockedList to {${domainListAS}}
        set hits to {}
        if application "Arc" is running then
          tell application "Arc"
            repeat with w in windows
              repeat with t in tabs of w
                try
                  set u to URL of t
                  set matched to my matchBlocked(u, blockedList)
                  if matched is not "" then
                    try
                      set URL of t to "${baseBlockedUrl}?site=" & matched
                    on error
                      close t
                    end try
                    set end of hits to matched
                  end if
                end try
              end repeat
            end repeat
          end tell
        end if
        set AppleScript's text item delimiters to linefeed
        return hits as string
      `;
    }

    // Chromium browsers (Chrome, Edge, Brave, Vivaldi, Opera) and Safari share the exact same windows/tabs/URL interface
    return `
      ${helper}
      set blockedList to {${domainListAS}}
      set hits to {}
      if application "${browser.name}" is running then
        tell application "${browser.name}"
          repeat with w in windows
            repeat with t in tabs of w
              try
                set u to URL of t
                set matched to my matchBlocked(u, blockedList)
                if matched is not "" then
                  try
                    set URL of t to "${baseBlockedUrl}?site=" & matched
                  on error
                    close t
                  end try
                  set end of hits to matched
                end if
              end try
            end repeat
          end repeat
        end tell
      end if
      set AppleScript's text item delimiters to linefeed
      return hits as string
    `;
  }

  destroy() {
    this.active = false;
    this.stopLoop();
    this.disableNotificationSilence(true);
  }
}

module.exports = {
  FocusBlocker,
  normalizeDomain,
  normalizeAppName,
  processMatchesBlockedApp,
  urlMatchesBlockedDomains
};
