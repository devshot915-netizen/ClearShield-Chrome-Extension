import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');
const release = resolve(root, 'release');
const manifestPath = resolve(dist, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('dist/manifest.json is missing. Run npm run build first.');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
if (typeof manifest.version !== 'string' || !/^[0-9]+\.[0-9]+\.[0-9]+$/.test(manifest.version)) {
  throw new Error('The built manifest has an invalid semantic version.');
}
const output = resolve(release, `ClearShield-${manifest.version}.zip`);
mkdirSync(release, { recursive: true });
if (existsSync(output)) rmSync(output);
if (process.platform === 'win32') {
  const ps = `$ErrorActionPreference = 'Stop'; Compress-Archive -Path '${dist.replace(/'/g, "''")}\\*' -DestinationPath '${output.replace(/'/g, "''")}' -Force`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-qr', output, '.'], { cwd: dist, stdio: 'inherit' });
}
console.log(`✓ Release archive created: ${output} (${statSync(output).size} bytes).`);
