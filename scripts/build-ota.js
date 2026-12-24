const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const TEXT_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.json', '.html', '.css', '.svg', '.txt', '.md'
]);

const DEFAULT_MIN_SHELL_VERSION = '1.7.0';
const HOSTING_ORIGIN = 'https://piggy-planner-cmtwl.web.app';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function collectBundleFiles(root) {
  const files = {};

  function walk(absDir, relPrefix) {
    const entries = fs.readdirSync(absDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === '.DS_Store' || entry.name.endsWith('.map')) continue;
      const fullPath = path.join(absDir, entry.name);
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (TEXT_EXTENSIONS.has(ext)) {
          files[relPath] = fs.readFileSync(fullPath, 'utf8');
        } else {
          files[relPath] = {
            encoding: 'base64',
            data: fs.readFileSync(fullPath).toString('base64')
          };
        }
      }
    }
  }

  walk(path.join(root, 'src'), 'src');
  files['package.json'] = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
  return files;
}

function buildOtaBundle({
  root = path.resolve(__dirname, '..'),
  version = null,
  minShellVersion = DEFAULT_MIN_SHELL_VERSION
} = {}) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const ver = String(version || pkg.version).trim();
  const minShell = String(minShellVersion || pkg.minShellVersion || DEFAULT_MIN_SHELL_VERSION).trim();

  const files = collectBundleFiles(root);
  const payload = {
    format: 1,
    appName: 'Piggy',
    version: ver,
    minShellVersion: minShell,
    builtAt: new Date().toISOString(),
    files
  };

  const gzipped = zlib.gzipSync(Buffer.from(JSON.stringify(payload), 'utf8'), { level: 9 });
  const otaSha256 = crypto.createHash('sha256').update(gzipped).digest('hex');
  const otaFileName = `piggy-${ver}.ota.json.gz`;
  const otaDir = path.join(root, 'hosting', 'ota');
  fs.mkdirSync(otaDir, { recursive: true });

  const outPath = path.join(otaDir, otaFileName);
  fs.writeFileSync(outPath, gzipped);

  // Keep only the current and previous OTA bundle in hosting/ota/ so hosting stays lean
  const existingBundles = fs.readdirSync(otaDir)
    .filter((f) => f.endsWith('.ota.json.gz') && f !== otaFileName)
    .map((f) => ({ name: f, mtime: fs.statSync(path.join(otaDir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  for (const old of existingBundles.slice(1)) {
    fs.rmSync(path.join(otaDir, old.name), { force: true });
  }

  return {
    version: ver,
    minShellVersion: minShell,
    otaFileName,
    outPath,
    otaUrl: `${HOSTING_ORIGIN}/ota/${encodeURIComponent(otaFileName)}`,
    otaSha256,
    otaSizeBytes: gzipped.length,
    otaSizeFormatted: formatBytes(gzipped.length),
    fileCount: Object.keys(files).length
  };
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const shouldUpdateManifest = process.argv.includes('--update-manifest');
  const info = buildOtaBundle({ root });
  console.log(
    `Built OTA bundle ${info.otaFileName} (${info.otaSizeFormatted}, ${info.fileCount} files, sha256: ${info.otaSha256.slice(0, 12)}...)`
  );

  if (shouldUpdateManifest) {
    const manifestPath = path.join(root, 'hosting', 'release.json');
    let existing = {};
    if (fs.existsSync(manifestPath)) {
      try {
        existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch (_) {}
    }
    const updated = {
      ...existing,
      appName: 'Piggy',
      version: info.version,
      tag: `v${info.version}`,
      otaUrl: info.otaUrl,
      otaSha256: info.otaSha256,
      otaSizeBytes: info.otaSizeBytes,
      otaSizeFormatted: info.otaSizeFormatted,
      minShellVersion: info.minShellVersion,
      builtAt: new Date().toISOString()
    };
    fs.writeFileSync(manifestPath, JSON.stringify(updated, null, 2) + '\n', 'utf8');
    console.log(`Updated hosting/release.json for OTA v${info.version}`);
  }
}

module.exports = {
  buildOtaBundle,
  DEFAULT_MIN_SHELL_VERSION
};
