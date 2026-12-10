/**
 * Pure Firebase/backend environment helpers.
 * This module does not initialize Firebase or switch the live app away from Base44.
 */

export const FIREBASE_CONFIG_ENV_KEYS = Object.freeze({
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
});

export const BACKEND_PROVIDERS = Object.freeze(['base44', 'firebase']);

export function resolveBackendProvider(value) {
  const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
  const provider = normalized || 'base44';

  if (!BACKEND_PROVIDERS.includes(provider)) {
    throw new Error(
      \`Unsupported backend provider "\${provider}". Expected one of: \${BACKEND_PROVIDERS.join(', ')}.\`,
    );
  }

  return provider;
}

/**
 * Read only public Firebase web-app identifiers. Never put service-account
 * private keys or Gemini API keys in VITE_* variables.
 */
export function inspectFirebaseEnvironment(env = {}) {
  const config = Object.fromEntries(
    Object.entries(FIREBASE_CONFIG_ENV_KEYS).map(([field, envKey]) => [
      field,
      typeof env[envKey] === 'string' ? env[envKey].trim() : '',
    ]),
  );

  const missingKeys = Object.values(FIREBASE_CONFIG_ENV_KEYS).filter(
    (envKey) => !env[envKey] || !String(env[envKey]).trim(),
  );

  return Object.freeze({
    config: Object.freeze(config),
    missingKeys: Object.freeze(missingKeys),
    isConfigured: missingKeys.length === 0,
  });
}
