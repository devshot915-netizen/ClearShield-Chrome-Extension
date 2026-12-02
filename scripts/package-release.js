import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');
const release = resolve(root, 'release');
const output = resolve(release, 'ClearShield-1.0.0.zip');
if (!existsSync(resolve(dist, 'manifest.json'))) {
  console.error('dist/manifest.json is missing. Run npm run build first.');
  process.exit(1);
}
mkdirSync(release, { recursive: true });
if (existsSync(output)) rmSync(output);
if (process.platform === 'win32') {
  const ps = `$ErrorActionPreference = 'Stop'; Compress-Archive -Path '${dist.replace(/'/g, "''")}\\*' -DestinationPath '${output.replace(/'/g, "''")}' -Force`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-qr', output, '.'], { cwd: dist, stdio: 'inherit' });
}
console.log(`✓ Release archive created: ${output} (${statSync(output).size} bytes).`);
