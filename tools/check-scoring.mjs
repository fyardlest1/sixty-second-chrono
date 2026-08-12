#!/usr/bin/env node
/**
 * Verify the scoring formula against the specification, not against itself.
 *
 * The shared implementation is the only one in the codebase, so comparing
 * client and server would prove nothing — they import the same function. What
 * is worth checking is that the function agrees with what
 * docs/01-game-specs.md §12 actually says, so this file reimplements the spec
 * independently and compares over a wide range of inputs.
 *
 * Run: node tools/check-scoring.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const staging = join(root, '.scoring-check');

rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

execFileSync(
  process.execPath,
  [
    join(root, 'node_modules/typescript/bin/tsc'),
    '--ignoreConfig',
    join(root, 'src/shared/scoring.ts'),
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
    } else if (entry === name) {
      return path;
    }
  }
  return null;
};

const modulePath = find(staging, 'scoring.js');
if (!modulePath) {
  console.error('✖ could not find the compiled scoring module');
  process.exit(1);
}

const { computePoints, DIFFICULTY_MULTIPLIER } = await import(
  pathToFileURL(modulePath).href
);

/** The spec, written out again from §12 rather than imported. */
const SPEC_MULTIPLIER = { easy: 1, medium: 1.5, hard: 2, expert: 3 };
const specPoints = (base, remaining, difficulty) =>
  Math.round((base + remaining * 5) * SPEC_MULTIPLIER[difficulty]);

let failures = 0;
const check = (name, condition, detail = '') => {
  console.log(`  ${condition ? '✔' : '✖'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) failures++;
};

console.log('\nMultipliers match §12:');
for (const [difficulty, expected] of Object.entries(SPEC_MULTIPLIER)) {
  check(
    `${difficulty} ×${expected}`,
    DIFFICULTY_MULTIPLIER[difficulty] === expected
  );
}

console.log('\nWorked examples from §12:');
const examples = [
  ['42s remaining, easy', 100, 42, 'easy', 310],
  ['42s remaining, medium', 100, 42, 'medium', 465],
  ['34.8s used → 25.2 remaining, easy', 100, 25.2, 'easy', 226],
  ['19.6s used → 40.4 remaining, expert', 100, 40.4, 'expert', 906],
  ['37.4s used → 22.6 remaining, medium', 100, 22.6, 'medium', 320],
];
for (const [name, base, remaining, difficulty, expected] of examples) {
  const actual = computePoints(base, remaining, difficulty);
  check(name, actual === expected, `got ${actual}, expected ${expected}`);
}

console.log('\n100 random runs against an independent implementation:');
let mismatches = 0;
const difficulties = Object.keys(SPEC_MULTIPLIER);
for (let i = 0; i < 100; i++) {
  const base = 50 + Math.floor(Math.random() * 200);
  const remaining = Math.random() * 60;
  const difficulty = difficulties[i % difficulties.length];
  if (
    computePoints(base, remaining, difficulty) !==
    specPoints(base, remaining, difficulty)
  ) {
    mismatches++;
  }
}
check('all 100 agree with the spec', mismatches === 0, `${mismatches} mismatches`);

console.log('\nEdge cases:');
check(
  'no time left scores the base, not zero',
  computePoints(100, 0, 'easy') === 100
);
check(
  'negative remaining is clamped, never negative points',
  computePoints(100, -10, 'easy') === 100
);
check(
  'base points from the challenge are respected',
  computePoints(200, 0, 'easy') === 200
);

rmSync(staging, { recursive: true, force: true });

console.log(
  failures === 0
    ? '\n✔ scoring matches the specification'
    : `\n✖ ${failures} failures`
);
process.exit(failures === 0 ? 0 : 1);
