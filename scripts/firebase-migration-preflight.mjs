import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  inspectFirebaseEnvironment,
  resolveBackendProvider,
  FIREBASE_CONFIG_ENV_KEYS,
} from '../src/lib/firebaseEnvironment.js';

const empty = inspectFirebaseEnvironment({});
assert.equal(empty.isConfigured, false);
assert.deepEqual(empty.missingKeys, Object.values(FIREBASE_CONFIG_ENV_KEYS));
assert.equal(resolveBackendProvider(undefined), 'base44');
assert.equal(resolveBackendProvider(' FIREBASE '), 'firebase');
assert.throws(() => resolveBackendProvider('unknown-backend'), /Unsupported backend provider/);

const validEnv = Object.fromEntries(
  Object.values(FIREBASE_CONFIG_ENV_KEYS).map((key) => [key, \`test-\${key.toLowerCase()}\`]),
);
const configured = inspectFirebaseEnvironment(validEnv);
assert.equal(configured.isConfigured, true);
assert.deepEqual(configured.missingKeys, []);
assert.equal(configured.config.projectId, validEnv.VITE_FIREBASE_PROJECT_ID);

const firebaseConfig = JSON.parse(await readFile(new URL('../firebase.json', import.meta.url), 'utf8'));
assert.equal(firebaseConfig.firestore.rules, 'firestore.rules');
assert.equal(firebaseConfig.storage.rules, 'storage.rules');
JSON.parse(await readFile(new URL('../firestore.indexes.json', import.meta.url), 'utf8'));

const firestoreRules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const storageRules = await readFile(new URL('../storage.rules', import.meta.url), 'utf8');
assert.match(firestoreRules, /allow read, write: if false;/);
assert.match(storageRules, /allow read, write: if false;/);
assert.doesNotMatch(firestoreRules, /allow\s+[^;]+:\s*if\s+true\s*;/);
assert.doesNotMatch(storageRules, /allow\s+[^;]+:\s*if\s+true\s*;/);

console.log('Firebase migration preflight passed.');
console.log('- Base44 remains the default provider.');
console.log('- Firebase public config validation passed.');
console.log('- Firestore and Storage rules deny all client access by default.');
console.log('- No Firebase project or production data has been connected or migrated.');
