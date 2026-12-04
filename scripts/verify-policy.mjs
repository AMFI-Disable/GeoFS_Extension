import { execFileSync } from 'child_process';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const errors = [];

function fail(msg) {
  errors.push(msg);
}

// 1. Version parity across package.json, manifests, READMEs, changelog.md, and all 11 userscripts
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const version = pkg.version;

const pubManifest = JSON.parse(readFileSync(resolve(root, 'public/manifest.json'), 'utf8'));
if (pubManifest.version !== version) {
  fail(`public/manifest.json version (${pubManifest.version}) !== package.json (${version})`);
}

const distManifestPath = resolve(root, 'dist/manifest.json');
if (existsSync(distManifestPath)) {
  const distManifest = JSON.parse(readFileSync(distManifestPath, 'utf8'));
  if (distManifest.version !== version) {
    fail(`dist/manifest.json version (${distManifest.version}) !== package.json (${version})`);
  }
}

for (const readmeFile of ['readme.md', 'readme.zh-cn.md']) {
  const content = readFileSync(resolve(root, readmeFile), 'utf8');
  if (!content.includes(`Version-v${version}-blue`)) {
    fail(`${readmeFile} missing Version-v${version}-blue badge`);
  }
}

const changelog = readFileSync(resolve(root, 'changelog.md'), 'utf8');
const changelogMatch = changelog.match(/^## \[(\d+\.\d+\.\d+)\]/m);
if (!changelogMatch || changelogMatch[1] !== version) {
  fail(`changelog.md latest release (${changelogMatch?.[1] ?? 'none'}) !== package.json (${version})`);
}

const userscriptFiles = [
  resolve(root, 'userscripts/addon-pack.user.js'),
  ...readdirSync(resolve(root, 'userscripts/modules'))
    .filter((f) => f.endsWith('.user.js'))
    .map((f) => resolve(root, 'userscripts/modules', f))
];
if (userscriptFiles.length !== 11) {
  fail(`Expected 11 unified userscripts, found ${userscriptFiles.length}`);
}
for (const file of userscriptFiles) {
  const src = readFileSync(file, 'utf8');
  const m = src.match(/^\/\/ @version\s+(\S+)/m);
  if (!m || m[1] !== version) {
    fail(`${file.replace(root + '/', '')} @version (${m?.[1] ?? 'missing'}) !== ${version}`);
  }
}

// 2. Markdown hygiene: zero emojis, zero direct binary links, zero broken relative links
function collectMarkdownFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) collectMarkdownFiles(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

const mdFiles = collectMarkdownFiles(root);
const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const shortcodeRegex = /:(?:white_check_mark|rocket|x|warning|heavy_check_mark|sparkles|tada|bug|fire|star):/;
const binaryLinkRegex = /https?:\/\/[^)\s]+\.(?:dmg|pkg|zip|tar\.gz|app|exe)\b/i;
const relativeLinkRegex = /\[[^\]]*\]\(([^)]+)\)/g;

for (const file of mdFiles) {
  const rel = file.replace(root + '/', '');
  const text = readFileSync(file, 'utf8');
  if (emojiRegex.test(text) || shortcodeRegex.test(text)) {
    fail(`Emoji detected in ${rel}`);
  }
  if (binaryLinkRegex.test(text)) {
    fail(`Direct binary link detected in ${rel}`);
  }
  const strippedText = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  let match;
  relativeLinkRegex.lastIndex = 0;
  while ((match = relativeLinkRegex.exec(strippedText)) !== null) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith('http://') ||
      rawTarget.startsWith('https://') ||
      rawTarget.startsWith('#') ||
      rawTarget.startsWith('mailto:')
    ) {
      continue;
    }
    const cleanTarget = rawTarget.split('#')[0].split('?')[0];
    if (!cleanTarget) continue;
    const resolved = resolve(dirname(file), cleanTarget);
    if (!existsSync(resolved)) {
      fail(`Broken relative link in ${rel}: ${rawTarget}`);
    }
  }
}

// 3. Lowercase tracked file paths (excluding CNAME and hashed Vite dist/*/assets/)
try {
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  for (const path of tracked) {
    if (path === 'CNAME' || /^dist\/[^/]+\/assets\//.test(path)) continue;
    if (/[A-Z]/.test(path)) {
      fail(`Uppercase tracked path violates check.md: ${path}`);
    }
  }
} catch {
  fail('Unable to run git ls-files for lowercase path check');
}

if (errors.length > 0) {
  console.error('[check:policy] Policy violations found:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`[check:policy] Passed all policy & version parity checks (v${version}, ${mdFiles.length} markdown files, ${userscriptFiles.length} userscripts).`);
