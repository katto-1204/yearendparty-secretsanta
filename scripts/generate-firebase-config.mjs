import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

try {
  const envFile = await readFile('.env', 'utf8');
  for (const line of envFile.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const names = {
  apiKey: 'FIREBASE_API_KEY',
  authDomain: 'FIREBASE_AUTH_DOMAIN',
  projectId: 'FIREBASE_PROJECT_ID',
  storageBucket: 'FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'FIREBASE_MESSAGING_SENDER_ID',
  appId: 'FIREBASE_APP_ID',
  measurementId: 'FIREBASE_MEASUREMENT_ID'
};

const config = Object.fromEntries(
  Object.entries(names)
    .map(([key, envName]) => [key, process.env[envName]?.trim() ?? ''])
    .filter(([, value]) => value)
);

if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  config.authDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
}

const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
const missing = required.filter(key => !config[key]);
if (missing.length) {
  console.error(`Missing Firebase environment variables: ${missing.map(key => names[key]).join(', ')}`);
  process.exit(1);
}

await mkdir('dist', { recursive: true });
await cp('index.html', 'dist/index.html');
await cp('css', 'dist/css', { recursive: true });
await cp('js', 'dist/js', { recursive: true });
await writeFile(
  'dist/js/firebase-config.js',
  `window.FIREBASE_CONFIG = Object.freeze(${JSON.stringify(config)});\n`,
  'utf8'
);
console.log('Built static site in dist/ with Firebase environment configuration.');
