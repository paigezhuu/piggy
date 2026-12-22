const RELEASE_MANIFEST_URL = 'https://piggy-planner-cmtwl.web.app/release.json';
const DOWNLOAD_PAGE_URL = 'https://piggy-planner-cmtwl.web.app';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

function parseSemver(v) {
  const clean = String(v || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0];
  const parts = clean.split('.').map((n) => parseInt(n, 10));
  return [
    Number.isFinite(parts[0]) ? parts[0] : 0,
    Number.isFinite(parts[1]) ? parts[1] : 0,
    Number.isFinite(parts[2]) ? parts[2] : 0
  ];
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

class UpdateChecker {
  constructor({ currentVersion, manifestUrl = RELEASE_MANIFEST_URL, onStatusChanged } = {}) {
    this.manifestUrl = manifestUrl;
    this.onStatusChanged = typeof onStatusChanged === 'function' ? onStatusChanged : () => {};
    this.timer = null;
    this.state = {
      currentVersion: String(currentVersion || '1.0.0'),
      latestVersion: String(currentVersion || '1.0.0'),
      updateAvailable: false,
      downloadUrl: DOWNLOAD_PAGE_URL,
      pageUrl: DOWNLOAD_PAGE_URL,
      releaseNotesUrl: '',
      sizeFormatted: '',
      builtAt: '',
      checkedAt: 0,
      checking: false,
      error: null
    };
  }

  getState() {
    return { ...this.state };
  }

  emit() {
    this.onStatusChanged(this.getState());
  }

  start() {
    this.stop();
    // Initial background check a few seconds after launch
    this.initialTimeout = setTimeout(() => {
      this.checkNow({ silent: true }).catch(() => {});
    }, 4000);
    this.timer = setInterval(() => {
      this.checkNow({ silent: true }).catch(() => {});
    }, CHECK_INTERVAL_MS);
  }

  stop() {
    if (this.initialTimeout) {
      clearTimeout(this.initialTimeout);
      this.initialTimeout = null;
    }
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async checkNow({ silent = false } = {}) {
    if (this.state.checking) return this.getState();
    this.state.checking = true;
    this.state.error = null;
    if (!silent) this.emit();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
      const sep = this.manifestUrl.includes('?') ? '&' : '?';
      const url = `${this.manifestUrl}${sep}t=${Date.now()}`;
      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });

      if (!res.ok) {
        throw new Error(`Update server returned HTTP ${res.status}`);
      }

      const meta = await res.json();
      const latestVersion = String(meta.version || this.state.currentVersion).trim();
      const updateAvailable = compareSemver(latestVersion, this.state.currentVersion) > 0;
      const safeDownload =
        typeof meta.downloadUrl === 'string' && /^https:\/\//i.test(meta.downloadUrl)
          ? meta.downloadUrl
          : DOWNLOAD_PAGE_URL;
      const safeNotes =
        typeof meta.releaseNotesUrl === 'string' && /^https:\/\//i.test(meta.releaseNotesUrl)
          ? meta.releaseNotesUrl
          : DOWNLOAD_PAGE_URL;

      this.state = {
        ...this.state,
        latestVersion,
        updateAvailable,
        downloadUrl: safeDownload,
        pageUrl: DOWNLOAD_PAGE_URL,
        releaseNotesUrl: safeNotes,
        sizeFormatted: String(meta.sizeFormatted || ''),
        builtAt: String(meta.builtAt || ''),
        checkedAt: Date.now(),
        checking: false,
        error: null
      };
    } catch (err) {
      this.state = {
        ...this.state,
        checking: false,
        checkedAt: Date.now(),
        error: err && err.name === 'AbortError'
          ? 'Update check timed out.'
          : (err && err.message) || 'Could not check for updates.'
      };
    } finally {
      clearTimeout(timeoutId);
    }

    this.emit();
    return this.getState();
  }
}

module.exports = {
  UpdateChecker,
  compareSemver,
  parseSemver,
  RELEASE_MANIFEST_URL,
  DOWNLOAD_PAGE_URL
};
