import { readFileSync, readdirSync } from 'node:fs';
import { resolve, extname } from 'node:path';

const root = resolve(process.cwd(), 'src');
const forbidden = [/\beval\s*\(/, /\bnew\s+Function\s*\(/, /\.innerHTML\s*=/];
const errors = [];
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (extname(path) === '.ts') {
      const content = readFileSync(path, 'utf8');
      for (const pattern of forbidden) if (pattern.test(content)) errors.push(`${path}: prohibited unsafe API ${pattern}`);
      if (/\bTODO\b|PLACEHOLDER_IMPLEMENTATION/.test(content)) errors.push(`${path}: unresolved implementation marker`);
    }
  }
}
walk(root);
if (errors.length) {
  for (const error of errors) console.error(`✗ ${error}`);
  process.exit(1);
}
console.log('✓ Source safety lint passed (no eval, dynamic Function, unsafe innerHTML, or TODO markers).');
