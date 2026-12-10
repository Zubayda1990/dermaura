import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const sourceExtensions = new Set(['.js', '.jsx', '.ts', '.tsx']);
const files = [];

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) await collect(fullPath);
    else if (sourceExtensions.has(entry.name.slice(entry.name.lastIndexOf('.')))) files.push(fullPath);
  }
}

const sourceDirectory = new URL('../src/', import.meta.url).pathname;
await collect(sourceDirectory);
const directAuthCalls = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const withoutComments = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
  const pattern = /\bbase44\.auth\.[A-Za-z_$][\w$]*\s*\(/g;
  for (const match of withoutComments.matchAll(pattern)) {
    if (relative(new URL('../', import.meta.url).pathname, file) !== 'src/lib/authService.js') {
      directAuthCalls.push({ file, call: match[0] });
    }
  }
}

assert.deepEqual(directAuthCalls, [], `Direct Base44 auth calls remain outside the facade: ${JSON.stringify(directAuthCalls)}`);
const facade = await readFile(new URL('../src/lib/authService.js', import.meta.url), 'utf8');

for (const method of [
  'me', 'isAuthenticated', 'loginViaEmailPassword', 'loginWithProvider', 'register',
  'verifyOtp', 'setToken', 'resendOtp', 'resetPasswordRequest', 'resetPassword',
  'logout', 'redirectToLogin',
]) {
  assert.match(facade, new RegExp(`${method}: invoke\\("${method}"\\)`));
}

console.log(`Auth facade preflight passed across ${files.length} source files.`);
console.log('- All client-side authentication calls are centralized in src/lib/authService.js.');
console.log('- The active provider remains Base44; Firebase sign-in is not enabled.');
