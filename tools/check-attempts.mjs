#!/usr/bin/env node
/**
 * Exercise the real attempt rules against an in-memory Redis.
 *
 * The logic under test is `src/server/core/attempts.ts` itself — compiled, then
 * pointed at a stub for `@devvit/web/server`. Reimplementing the rules in the
 * test would only prove the test agrees with itself.
 *
 * Run: node tools/check-attempts.mjs
 */
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const staging = join(root, '.attempts-check');

rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

execFileSync(
  process.execPath,
  [
    join(root, 'node_modules/typescript/bin/tsc'),
    '--ignoreConfig',
    join(root, 'src/server/core/attempts.ts'),
    '--outDir',
    staging,
    '--target',
    'es2022',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    '--skipLibCheck',
  ],
  { stdio: 'inherit', cwd: root }
);

const find = (dir, name) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      const found = find(path, name);
      if (found) return found;
    } else if (entry === name) return path;
  }
  return null;
};

const attemptsPath = find(staging, 'attempts.js');
if (!attemptsPath) {
  console.error('✖ could not find compiled attempts.js');
  process.exit(1);
}

/**
 * tsc emits the extensionless relative imports the source uses, which a bundler
 * resolves and Node's ESM loader does not. Add the extensions back so the real
 * modules can be loaded as-is.
 */
const addExtensions = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      addExtensions(path);
    } else if (entry.endsWith('.js')) {
      writeFileSync(
        path,
        readFileSync(path, 'utf8').replace(
          /(from\s+['"])(\.\.?\/[^'"]+?)(['"])/g,
          (match, prefix, specifier, suffix) =>
            specifier.endsWith('.js')
              ? match
              : `${prefix}${specifier}.js${suffix}`
        )
      );
    }
  }
};
addExtensions(staging);

// In-memory stand-in for the Devvit Redis surface this module uses.
const store = new Map();
writeFileSync(
  join(dirname(attemptsPath), '__stub.js'),
  `export const store = new Map();
export const redis = {
  async hGetAll(key) { return store.get(key) ?? {}; },
  async hSet(key, fields) {
    store.set(key, { ...(store.get(key) ?? {}), ...fields });
  },
};
`
);

writeFileSync(
  attemptsPath,
  readFileSync(attemptsPath, 'utf8').replace(
    /from ['"]@devvit\/web\/server['"]/,
    "from './__stub.js'"
  )
);

const { startAttempt, submitAttempt, ImplausibleTimeError } = await import(
  pathToFileURL(attemptsPath).href
);
const { store: redisStore } = await import(
  pathToFileURL(join(dirname(attemptsPath), '__stub.js')).href
);

let failures = 0;
const check = (name, condition, detail = '') => {
  console.log(
    `  ${condition ? '✔' : '✖'} ${name}${detail ? ` — ${detail}` : ''}`
  );
  if (!condition) failures++;
};

const codeChallenge = {
  id: 'javascript-0001',
  type: 'bug_fix',
  difficulty: 'easy',
  time_limit: 60,
  points: 100,
};
const choiceChallenge = {
  id: 'javascript-0004',
  type: 'predict_output',
  difficulty: 'easy',
  time_limit: 60,
  points: 100,
  answer: 2,
};

/** Move a stored start time into the past to simulate elapsed seconds. */
const rewind = (key, seconds) => {
  const record = redisStore.get(key);
  const field = record.ranked_submitted === '1' ? 'practice_started_at' : 'ranked_started_at';
  record[field] = String(Number(record[field]) - seconds * 1000);
};

const KEY = 'attempt:t3_abc:alice';

console.log('\nFirst start is the ranked one:');
let start = await startAttempt('t3_abc', 'alice', codeChallenge);
check('ranked', start.ranked === true);
check('returns a server timestamp', typeof start.startedAtMs === 'number');

console.log('\nReloading does not hand out a fresh clock:');
const original = start.startedAtMs;
rewind(KEY, 10);
start = await startAttempt('t3_abc', 'alice', codeChallenge);
check(
  'same start time, 10s already spent',
  start.startedAtMs < original,
  `${((original - start.startedAtMs) / 1000).toFixed(0)}s earlier`
);
check('still ranked', start.ranked === true);

console.log('\nSubmitting a solve after ~10s:');
let result = await submitAttempt('t3_abc', 'alice', codeChallenge, true, undefined);
check('solved', result.solved === true);
check('ranked', result.ranked === true);
check(
  'points scored on remaining time',
  result.points > 300 && result.points < 400,
  `${result.points} points`
);
const rankedPoints = redisStore.get(KEY).ranked_points;

console.log('\nA second run cannot overwrite the ranked result:');
await startAttempt('t3_abc', 'alice', codeChallenge);
rewind(KEY, 5);
const second = await submitAttempt('t3_abc', 'alice', codeChallenge, true, undefined);
check('reported as practice', second.ranked === false);
check('alreadyRanked flag set', second.alreadyRanked === true);
check(
  'stored ranked points untouched',
  redisStore.get(KEY).ranked_points === rankedPoints,
  `still ${rankedPoints}`
);

console.log('\nStarting again is practice, not ranked:');
start = await startAttempt('t3_abc', 'alice', codeChallenge);
check('not ranked', start.ranked === false);

console.log('\nSubmitting under the plausibility floor is rejected:');
let threw = null;
try {
  await submitAttempt('t3_abc', 'alice', codeChallenge, true, undefined);
} catch (error) {
  threw = error;
}
check('threw ImplausibleTimeError', threw instanceof ImplausibleTimeError);

console.log('\nAnswer-key types ignore what the client claims:');
redisStore.clear();
await startAttempt('t3_xyz', 'bob', choiceChallenge);
rewind('attempt:t3_xyz:bob', 8);
const wrong = await submitAttempt('t3_xyz', 'bob', choiceChallenge, true, 0);
check('claiming solved with a wrong choice does not solve', wrong.solved === false);
check('and scores nothing', wrong.points === 0);

redisStore.clear();
await startAttempt('t3_xyz', 'carol', choiceChallenge);
rewind('attempt:t3_xyz:carol', 8);
const right = await submitAttempt('t3_xyz', 'carol', choiceChallenge, false, 2);
check('correct choice solves even if the client says otherwise', right.solved === true);
check('and scores', right.points > 0, `${right.points} points`);

console.log('\nSubmitting after the window has closed:');
redisStore.clear();
await startAttempt('t3_late:', 'dave', codeChallenge);
rewind('attempt:t3_late::dave', 70);
const late = await submitAttempt('t3_late:', 'dave', codeChallenge, true, undefined);
check('not solved', late.solved === false);
check('zero points', late.points === 0);
check('time capped at the limit', late.timeMs === 60_000, `${late.timeMs}ms`);

console.log('\nAbandoning a ranked attempt closes it as a timeout:');
redisStore.clear();
await startAttempt('t3_gone', 'erin', codeChallenge);
rewind('attempt:t3_gone:erin', 90);
start = await startAttempt('t3_gone', 'erin', codeChallenge);
check('next start is practice', start.ranked === false);
check(
  'ranked slot recorded as an unsolved timeout',
  redisStore.get('attempt:t3_gone:erin').ranked_submitted === '1' &&
    redisStore.get('attempt:t3_gone:erin').ranked_solved === '0'
);

rmSync(staging, { recursive: true, force: true });
void store;

console.log(
  failures === 0
    ? '\n✔ attempt rules verified'
    : `\n✖ ${failures} failures`
);
process.exit(failures === 0 ? 0 : 1);
