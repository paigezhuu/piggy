const fs = require('fs');
const path = require('path');
const Module = require('module');
const { app } = require('electron');

const BUNDLED_ROOT = path.resolve(__dirname, '../..');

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

function readBundledVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(BUNDLED_ROOT, 'package.json'), 'utf8'));
    if (pkg && pkg.version) return String(pkg.version).trim();
  } catch (_) {}
  try {
    return app.getVersion();
  } catch (_) {
    return '1.0.0';
  }
}

function ensureBundledNodeModulesResolvable() {
  const bundledNodeModules = path.join(BUNDLED_ROOT, 'node_modules');
  const existingNodePath = process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : [];
  if (!existingNodePath.includes(bundledNodeModules)) {
    process.env.NODE_PATH = [bundledNodeModules, ...existingNodePath].join(path.delimiter);
    if (typeof Module._initPaths === 'function') {
      Module._initPaths();
    }
  }
  if (!Module.globalPaths.includes(bundledNodeModules)) {
    Module.globalPaths.unshift(bundledNodeModules);
  }
  if (!Module._piggyNodeModulesPatched && typeof Module._nodeModulePaths === 'function') {
    const origNodeModulePaths = Module._nodeModulePaths;
    Module._nodeModulePaths = function patchedNodeModulePaths(from) {
      const paths = origNodeModulePaths.call(this, from);
      if (!paths.includes(bundledNodeModules)) {
        paths.push(bundledNodeModules);
      }
      return paths;
    };
    Module._piggyNodeModulesPatched = true;
  }
}

function writeJsonAtomic(filePath, obj) {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function tryLoadOtaMain(bundledVersion) {
  let userDataDir;
  try {
    userDataDir = app.getPath('userData');
  } catch (_) {
    return false;
  }

  const otaRoot = path.join(userDataDir, 'ota');
  const releasesRoot = path.resolve(otaRoot, 'releases');
  const activeFile = path.join(otaRoot, 'active.json');

  if (!fs.existsSync(activeFile)) return false;

  let active;
  try {
    active = JSON.parse(fs.readFileSync(activeFile, 'utf8'));
  } catch (_) {
    return false;
  }

  if (!active || active.disabled || !active.version || !active.dir) {
    return false;
  }

  // If the user installed a newer .dmg shell than the OTA bundle, prefer the .dmg
  if (compareSemver(active.version, bundledVersion) <= 0) {
    return false;
  }

  if (active.minShellVersion && compareSemver(bundledVersion, active.minShellVersion) < 0) {
    return false;
  }

  // Crash-loop protection: if OTA failed to reach ready twice, auto-disable and fall back
  const attempts = Number(active.bootAttempts) || 0;
  if (attempts >= 2) {
    try {
      active.disabled = true;
      active.disabledReason = 'boot-crash-fallback';
      writeJsonAtomic(activeFile, active);
    } catch (_) {}
    return false;
  }

  const resolvedDir = path.resolve(active.dir);
  if (!resolvedDir.startsWith(releasesRoot + path.sep)) {
    return false;
  }

  const otaMainPath = path.join(resolvedDir, 'src', 'main', 'main.js');
  if (!fs.existsSync(otaMainPath)) {
    return false;
  }

  try {
    active.bootAttempts = attempts + 1;
    active.lastBootAt = Date.now();
    writeJsonAtomic(activeFile, active);
  } catch (_) {}

  ensureBundledNodeModulesResolvable();
  process.env.PIGGY_ACTIVE_VERSION = String(active.version);
  process.env.PIGGY_BUNDLED_VERSION = bundledVersion;
  process.env.PIGGY_OTA_ACTIVE = '1';
  process.env.PIGGY_OTA_ACTIVE_FILE = activeFile;

  try {
    require(otaMainPath);
    return true;
  } catch (err) {
    console.error('[OTA] Failed to boot OTA release, falling back to bundled app:', err);
    try {
      active.disabled = true;
      active.disabledReason = String((err && err.message) || 'require-error').slice(0, 200);
      writeJsonAtomic(activeFile, active);
    } catch (_) {}
    return false;
  }
}

const bundledVersion = readBundledVersion();
if (!tryLoadOtaMain(bundledVersion)) {
  process.env.PIGGY_ACTIVE_VERSION = bundledVersion;
  process.env.PIGGY_BUNDLED_VERSION = bundledVersion;
  process.env.PIGGY_OTA_ACTIVE = '0';
  require('./main.js');
}
