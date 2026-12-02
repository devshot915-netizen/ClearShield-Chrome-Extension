import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const manifestPath = resolve(root, 'public/manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const required = [
  manifest.background?.service_worker,
  manifest.action?.default_popup,
  manifest.options_ui?.page,
  ...Object.values(manifest.icons ?? {})
].filter(Boolean);
const errors = [];
if (manifest.manifest_version !== 3) errors.push('manifest_version must be 3');
if (!manifest.permissions?.includes('declarativeNetRequest')) errors.push('declarativeNetRequest permission is required');
for (const path of required) {
  const localPath = path === manifest.background?.service_worker ? resolve(root, 'src/background/service-worker.ts')
    : path === manifest.action?.default_popup ? resolve(root, 'src/popup/index.html')
      : path === manifest.options_ui?.page ? resolve(root, 'src/options/index.html')
        : resolve(root, 'public', path);
  if (!existsSync(localPath)) errors.push(`Missing manifest resource: ${path}`);
}
for (const ruleset of manifest.declarative_net_request?.rule_resources ?? []) {
  if (!existsSync(resolve(root, 'public', ruleset.path))) errors.push(`Missing ruleset: ${ruleset.path}`);
}
if (!manifest.optional_host_permissions?.includes('http://*/*') || !manifest.optional_host_permissions?.includes('https://*/*')) errors.push('Optional web host permissions must remain explicit and opt-in');
if (errors.length) {
  for (const error of errors) console.error(`✗ ${error}`);
  process.exit(1);
}
console.log('✓ Manifest metadata and referenced source assets validated.');
