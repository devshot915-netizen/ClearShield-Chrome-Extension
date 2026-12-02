import { spawnSync } from 'node:child_process';
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, relative, dirname, extname } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');
const tsc = process.platform === 'win32' ? 'tsc.cmd' : 'tsc';
const result = spawnSync(tsc, ['-p', 'tsconfig.emit.json', '--pretty', 'false'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
if (result.status !== 0) process.exit(result.status ?? 1);

function copyTree(source, destination) {
  mkdirSync(destination, { recursive: true });
  cpSync(source, destination, { recursive: true, force: true });
}

copyTree(resolve(root, 'public'), dist);
copyTree(resolve(root, 'src/styles'), resolve(dist, 'styles'));
for (const page of ['popup', 'options']) {
  const pageDir = resolve(dist, page);
  mkdirSync(pageDir, { recursive: true });
  copyFileSync(resolve(root, `src/${page}/index.html`), resolve(pageDir, 'index.html'));
}

// Native Chrome extension module loading requires explicit .js extensions.
function rewriteImports(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) rewriteImports(path);
    else if (extname(path) === '.js') {
      const original = readFileSync(path, 'utf8');
      const rewritten = original.replace(/(from\s*["'])(\.\.?\/[^"']+)(["'])/g, (match, before, specifier, after) => {
        return /\.(?:js|mjs|json)$/.test(specifier) ? match : `${before}${specifier}.js${after}`;
      });
      writeFileSync(path, rewritten);
    }
  }
}
rewriteImports(dist);

const manifestPath = resolve(dist, 'manifest.json');
if (!existsSync(manifestPath)) throw new Error('Public manifest was not copied into dist.');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const required = [manifest.background?.service_worker, manifest.action?.default_popup, manifest.options_ui?.page, ...Object.values(manifest.icons ?? {})];
for (const path of required) {
  if (!path || !existsSync(resolve(dist, path))) throw new Error(`Build output is missing manifest resource: ${path}`);
}
const scriptPath = resolve(dist, 'content/content-script.js');
const contentScript = readFileSync(scriptPath, 'utf8');
if (/^\s*(?:import|export)\s/m.test(contentScript)) throw new Error('Content script must be a self-contained classic script.');
console.log(`✓ Production extension built in ${relative(root, dist)}.`);
