import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const folder = resolve(process.cwd(), 'public/rules');
const files = readdirSync(folder).filter((file) => file.endsWith('.json'));
const errors = [];
for (const file of files) {
  const rules = JSON.parse(readFileSync(resolve(folder, file), 'utf8'));
  if (!Array.isArray(rules)) { errors.push(`${file}: ruleset must be an array`); continue; }
  const ids = new Set();
  for (const rule of rules) {
    if (!Number.isInteger(rule.id) || rule.id < 1) errors.push(`${file}: invalid rule id`);
    if (ids.has(rule.id)) errors.push(`${file}: duplicate rule id ${rule.id}`);
    ids.add(rule.id);
    if (!Number.isInteger(rule.priority) || rule.priority < 1) errors.push(`${file}: invalid priority for rule ${rule.id}`);
    if (!['block', 'allow', 'allowAllRequests', 'upgradeScheme', 'redirect', 'modifyHeaders'].includes(rule.action?.type)) errors.push(`${file}: invalid action for rule ${rule.id}`);
    if (!rule.condition || typeof rule.condition !== 'object') errors.push(`${file}: missing condition for rule ${rule.id}`);
    if (rule.condition?.urlFilter?.includes('*://*/*')) errors.push(`${file}: overly broad URL filter`);
  }
}
if (errors.length) {
  for (const error of errors) console.error(`✗ ${error}`);
  process.exit(1);
}
console.log(`✓ ${files.length} DNR rulesets validated; rule IDs are unique per ruleset.`);
