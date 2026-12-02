import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const watched = ['src', 'public'];
let timer;
let child;
function build() {
  if (child) child.kill();
  child = spawn('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  child.on('exit', (code) => { if (code === 0) console.log('ClearShield rebuilt. Reload the unpacked extension in Chrome.'); });
}
build();
for (const folder of watched) {
  try {
    watch(resolve(root, folder), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(build, 450);
    });
  } catch (error) {
    console.error(`Cannot watch ${folder}:`, error);
  }
}
console.log('Watching source and public assets. Press Ctrl+C to stop.');
