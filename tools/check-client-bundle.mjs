#!/usr/bin/env node
/**
 * Fail the build if challenge content reached the client bundle.
 *
 * The catalogue lives under src/server/ so no client import can reach it, and
 * `ClientChallenge` types the answer key as `never`. This script is the third
 * line: it checks the artefact that actually ships, because the first two
 * guarantees are about source, and source is not what gets served.
 *
 * Run: node tools/check-client-bundle.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const CLIENT_DIR = 'dist/client';

/** Strings that must never appear in anything shipped to a browser. */
const FORBIDDEN = [
  { pattern: 'javascript-000', why: 'challenge id — the catalogue is server-only' },
  { pattern: 'calculateTotal', why: 'challenge source code from the catalogue' },
  { pattern: 'CHALLENGES_BY_ID', why: 'catalogue export' },
];

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(js|html|css)$/.test(entry)) files.push(path);
  }
};

try {
  walk(CLIENT_DIR);
} catch {
  console.error(`✖ ${CLIENT_DIR} not found — run the build first.`);
  process.exit(1);
}

const failures = [];
for (const file of files) {
  const content = readFileSync(file, 'utf8');
  for (const { pattern, why } of FORBIDDEN) {
    if (content.includes(pattern)) {
      failures.push(`  ${file}: contains "${pattern}" (${why})`);
    }
  }
}

if (failures.length > 0) {
  console.error('✖ Challenge content leaked into the client bundle:\n');
  console.error(failures.join('\n'));
  console.error('\nThe catalogue must stay under src/server/.');
  process.exit(1);
}

console.log(
  `✔ client bundle clean — ${files.length} files scanned, no challenge content`
);
