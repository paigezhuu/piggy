const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { buildOtaBundle, DEFAULT_MIN_SHELL_VERSION } = require('./build-ota');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const distDir = path.join(root, 'dist');

const expectedDmgName = `Piggy-${pkg.version}-mac-arm64.dmg`;
let srcDmg = path.join(distDir, expectedDmgName);

if (!fs.existsSync(srcDmg)) {
  const candidates = fs.existsSync(distDir)
    ? fs.readdirSync(distDir).filter((f) => f.endsWith('.dmg'))
    : [];
  if (candidates.length === 0) {
    console.error('No .dmg found in dist/. Run `npm run build:mac` first.');
    process.exit(1);
  }
  srcDmg = path.join(distDir, candidates[0]);
}

const fileName = path.basename(srcDmg);
const tag = `v${pkg.version}`;
const githubRepo = process.env.PIGGY_GITHUB_REPO || 'paigezhuu/piggy';
const downloadUrl =
  process.env.PIGGY_DOWNLOAD_URL ||
  `https://github.com/${githubRepo}/releases/download/${tag}/${encodeURIComponent(fileName)}`;

const buf = fs.readFileSync(srcDmg);
const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
const sizeBytes = buf.length;
const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(1);

const ota = buildOtaBundle({
  root,
  version: pkg.version,
  minShellVersion: pkg.minShellVersion || DEFAULT_MIN_SHELL_VERSION
});

const releaseMeta = {
  appName: 'Piggy',
  version: pkg.version,
  tag,
  platform: 'macOS (Apple Silicon · M1/M2/M3/M4)',
  arch: 'arm64',
  minMacOS: 'macOS 12+',
  fileName,
  downloadUrl,
  releaseNotesUrl: `https://github.com/${githubRepo}/releases/tag/${tag}`,
  sizeBytes,
  sizeFormatted: `${sizeMB} MB`,
  sha256,
  otaUrl: ota.otaUrl,
  otaSha256: ota.otaSha256,
  otaSizeBytes: ota.otaSizeBytes,
  otaSizeFormatted: ota.otaSizeFormatted,
  minShellVersion: ota.minShellVersion,
  builtAt: new Date().toISOString()
};

fs.writeFileSync(
  path.join(root, 'hosting', 'release.json'),
  JSON.stringify(releaseMeta, null, 2) + '\n',
  'utf8'
);

console.log(`Prepared release.json for ${fileName} (${releaseMeta.sizeFormatted}, sha256: ${sha256.slice(0, 12)}...)`);
console.log(`Prepared OTA bundle ${ota.otaFileName} (${ota.otaSizeFormatted}, ${ota.fileCount} files, sha256: ${ota.otaSha256.slice(0, 12)}...)`);
console.log(`Download URL: ${downloadUrl}`);
console.log(`OTA URL: ${ota.otaUrl}`);
