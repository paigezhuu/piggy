const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const RELEASE_MANIFEST_URL = 'https://piggy-planner-cmtwl.web.app/release.json';
const DOWNLOAD_PAGE_URL = 'https://piggy-planner-cmtwl.web.app';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_OTA_BYTES = 10 * 1024 * 1024; // 10 MB safety ceiling

const ALLOWED_OTA_HOSTS = new Set([
  'piggy-planner-cmtwl.web.app',
  'piggy-planner-cmtwl.firebaseapp.com',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com'
]);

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

function isAllowedOtaUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    return parsed.protocol === 'https:' && ALLOWED_OTA_HOSTS.has(parsed.hostname.toLowerCase());
  } catch (_) {
    return false;
  }
}

function isSafeRelativeBundlePath(relPath) {
  if (typeof relPath !== 'string' || !relPath) return false;
  if (relPath.includes('\0') || relPath.includes('\\')) return false;
  if (relPath.startsWith('/') || relPath.startsWith('.')) return false;
  const parts = relPath.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return false;
  return relPath === 'package.json' || relPath.startsWith('src/');
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function markOtaBootHealthy() {
  const activeFile = process.env.PIGGY_OTA_ACTIVE_FILE;
  if (!activeFile || process.env.PIGGY_OTA_ACTIVE !== '1') return;
  try {
    if (!fs.existsSync(activeFile)) return;
    const active = JSON.parse(fs.readFileSync(activeFile, 'utf8'));
    if (active && active.bootAttempts !== 0) {
      active.bootAttempts = 0;
      active.healthyAt = Date.now();
      const tmp = `${activeFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(active, null, 2), 'utf8');
      fs.renameSync(tmp, activeFile);
    }
  } catch (_) {}
}

function extractOtaBundleToDir(bundleBuffer, { expectedSha256, expectedVersion, targetDir }) {
  if (!Buffer.isBuffer(bundleBuffer) || bundleBuffer.length === 0) {
    throw new Error('Downloaded update bundle is empty.');
  }
  if (bundleBuffer.length > MAX_OTA_BYTES) {
    throw new Error('Downloaded update bundle exceeds size limit.');
  }

  const actualSha = crypto.createHash('sha256').update(bundleBuffer).digest('hex');
  if (expectedSha256 && actualSha !== String(expectedSha256).toLowerCase()) {
    throw new Error('Update integrity check failed (SHA-256 mismatch).');
  }

  let rawJson;
  try {
    rawJson = zlib.gunzipSync(bundleBuffer).toString('utf8');
  } catch (_) {
    throw new Error('Could not decompress update bundle.');
  }

  let bundle;
  try {
    bundle = JSON.parse(rawJson);
  } catch (_) {
    throw new Error('Update bundle is malformed.');
  }

  if (!bundle || bundle.format !== 1 || !bundle.files || typeof bundle.files !== 'object') {
    throw new Error('Unsupported update bundle format.');
  }

  if (expectedVersion && bundle.version && String(bundle.version).trim() !== String(expectedVersion).trim()) {
    throw new Error(`Bundle version mismatch (${bundle.version} vs ${expectedVersion}).`);
  }

  const entries = Object.entries(bundle.files);
  if (entries.length < 5) {
    throw new Error('Update bundle appears incomplete.');
  }

  const hasMain = Object.prototype.hasOwnProperty.call(bundle.files, 'src/main/main.js');
  const hasIndex = Object.prototype.hasOwnProperty.call(bundle.files, 'src/renderer/index.html');
  const hasPkg = Object.prototype.hasOwnProperty.call(bundle.files, 'package.json');
  if (!hasMain || !hasIndex || !hasPkg) {
    throw new Error('Update bundle is missing required application files.');
  }

  const resolvedTarget = path.resolve(targetDir);
  const stagingDir = `${resolvedTarget}.tmp-${Date.now()}`;
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });

  try {
    for (const [relPath, entry] of entries) {
      if (!isSafeRelativeBundlePath(relPath)) {
        throw new Error(`Unsafe file path in update bundle: ${relPath}`);
      }
      const destPath = path.resolve(stagingDir, relPath);
      if (!destPath.startsWith(stagingDir + path.sep)) {
        throw new Error(`Path escape detected: ${relPath}`);
      }

      fs.mkdirSync(path.dirname(destPath), { recursive: true });

      if (typeof entry === 'string') {
        fs.writeFileSync(destPath, entry, 'utf8');
      } else if (entry && typeof entry === 'object' && typeof entry.data === 'string') {
        const encoding = entry.encoding === 'base64' ? 'base64' : 'utf8';
        fs.writeFileSync(destPath, Buffer.from(entry.data, encoding));
      } else {
        throw new Error(`Invalid file entry in bundle: ${relPath}`);
      }
    }

    fs.rmSync(resolvedTarget, { recursive: true, force: true });
    fs.renameSync(stagingDir, resolvedTarget);
  } catch (err) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
    throw err;
  }

  return {
    version: String(bundle.version || expectedVersion || ''),
    minShellVersion: String(bundle.minShellVersion || ''),
    fileCount: entries.length,
    sha256: actualSha
  };
}

class UpdateChecker {
  constructor({
    currentVersion,
    bundledVersion,
    otaActive = false,
    userDataDir = '',
    manifestUrl = RELEASE_MANIFEST_URL,
    onStatusChanged,
    onRequestRelaunch
  } = {}) {
    this.manifestUrl = manifestUrl;
    this.userDataDir = userDataDir;
    this.onStatusChanged = typeof onStatusChanged === 'function' ? onStatusChanged : () => {};
    this.onRequestRelaunch = typeof onRequestRelaunch === 'function' ? onRequestRelaunch : () => {};
    this.timer = null;
    this.initialTimeout = null;
    const cur = String(currentVersion || '1.0.0');
    const bundled = String(bundledVersion || cur);

    this.state = {
      currentVersion: cur,
      bundledVersion: bundled,
      otaActive: Boolean(otaActive),
      latestVersion: cur,
      updateAvailable: false,
      canOtaUpdate: false,
      otaUrl: '',
      otaSha256: '',
      otaSizeFormatted: '',
      minShellVersion: '',
      downloadUrl: DOWNLOAD_PAGE_URL,
      pageUrl: DOWNLOAD_PAGE_URL,
      releaseNotesUrl: '',
      sizeFormatted: '',
      builtAt: '',
      checkedAt: 0,
      checking: false,
      installing: false,
      installStage: '',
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
    if (this.state.checking || this.state.installing) return this.getState();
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

      const rawOtaUrl = typeof meta.otaUrl === 'string' ? meta.otaUrl.trim() : '';
      const rawOtaSha = typeof meta.otaSha256 === 'string' ? meta.otaSha256.trim().toLowerCase() : '';
      const minShellVersion = String(meta.minShellVersion || '1.7.0').trim();
      const shellCompatible = compareSemver(this.state.bundledVersion, minShellVersion) >= 0;
      const hasValidOta =
        Boolean(this.userDataDir) &&
        isAllowedOtaUrl(rawOtaUrl) &&
        /^[a-f0-9]{64}$/.test(rawOtaSha) &&
        shellCompatible;

      this.state = {
        ...this.state,
        latestVersion,
        updateAvailable,
        canOtaUpdate: Boolean(updateAvailable && hasValidOta),
        otaUrl: hasValidOta ? rawOtaUrl : '',
        otaSha256: hasValidOta ? rawOtaSha : '',
        otaSizeFormatted: String(meta.otaSizeFormatted || (meta.otaSizeBytes ? formatBytes(meta.otaSizeBytes) : '')),
        minShellVersion,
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

  pruneOldReleases(releasesRoot, keepVersion) {
    try {
      if (!fs.existsSync(releasesRoot)) return;
      const keepNames = new Set([keepVersion, this.state.currentVersion]);
      for (const entry of fs.readdirSync(releasesRoot)) {
        if (!keepNames.has(entry)) {
          fs.rmSync(path.join(releasesRoot, entry), { recursive: true, force: true });
        }
      }
    } catch (_) {}
  }

  async installOtaUpdate() {
    if (this.state.installing) {
      return { ok: false, error: 'Update is already in progress.', state: this.getState() };
    }

    // Refresh manifest if needed
    if (!this.state.updateAvailable || !this.state.canOtaUpdate) {
      await this.checkNow({ silent: true });
    }

    if (!this.state.updateAvailable) {
      return { ok: false, error: 'You are already on the latest version.', state: this.getState() };
    }
    if (!this.state.canOtaUpdate || !this.state.otaUrl || !this.state.otaSha256) {
      return {
        ok: false,
        fallbackToDmg: true,
        error: 'This release requires a full .dmg install.',
        state: this.getState()
      };
    }
    if (!this.userDataDir) {
      return { ok: false, error: 'Update storage path unavailable.', state: this.getState() };
    }

    this.state.installing = true;
    this.state.installStage = 'downloading';
    this.state.error = null;
    this.emit();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const sep = this.state.otaUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${this.state.otaUrl}${sep}t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal
      });
      if (!res.ok) {
        throw new Error(`Download failed (HTTP ${res.status})`);
      }

      const arrBuf = await res.arrayBuffer();
      const buf = Buffer.from(arrBuf);

      this.state.installStage = 'verifying';
      this.emit();

      const targetVersion = this.state.latestVersion;
      const otaRoot = path.join(this.userDataDir, 'ota');
      const releasesRoot = path.join(otaRoot, 'releases');
      const releaseDir = path.join(releasesRoot, targetVersion);
      fs.mkdirSync(releasesRoot, { recursive: true });

      this.state.installStage = 'extracting';
      this.emit();

      const extracted = extractOtaBundleToDir(buf, {
        expectedSha256: this.state.otaSha256,
        expectedVersion: targetVersion,
        targetDir: releaseDir
      });

      const activeFile = path.join(otaRoot, 'active.json');
      const activeMeta = {
        version: targetVersion,
        minShellVersion: extracted.minShellVersion || this.state.minShellVersion || '1.7.0',
        dir: releaseDir,
        sha256: extracted.sha256,
        fileCount: extracted.fileCount,
        installedAt: Date.now(),
        bootAttempts: 0,
        disabled: false
      };
      const tmpActive = `${activeFile}.tmp`;
      fs.writeFileSync(tmpActive, JSON.stringify(activeMeta, null, 2), 'utf8');
      fs.renameSync(tmpActive, activeFile);

      this.pruneOldReleases(releasesRoot, targetVersion);

      this.state.installStage = 'restarting';
      this.emit();

      setTimeout(() => {
        this.onRequestRelaunch(targetVersion);
      }, 280);

      return { ok: true, version: targetVersion, state: this.getState() };
    } catch (err) {
      const msg = err && err.name === 'AbortError'
        ? 'Update download timed out.'
        : (err && err.message) || 'Could not install update.';
      this.state.installing = false;
      this.state.installStage = '';
      this.state.error = msg;
      this.emit();
      return { ok: false, error: msg, state: this.getState() };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

module.exports = {
  UpdateChecker,
  compareSemver,
  parseSemver,
  markOtaBootHealthy,
  extractOtaBundleToDir,
  isAllowedOtaUrl,
  isSafeRelativeBundlePath,
  RELEASE_MANIFEST_URL,
  DOWNLOAD_PAGE_URL
};
