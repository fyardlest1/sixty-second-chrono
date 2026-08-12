import type { TestCase } from './challenge';

/**
 * Contract between the game view and the worker that runs submitted code.
 *
 * The worker is the only place player code executes (docs/01-game-specs.md
 * §18). The server never evaluates anything.
 */

export type RunRequest = {
  code: string;
  entry: string;
  tests: TestCase[];
  /** Hard ceiling for the whole run, enforced by terminating the worker. */
  timeoutMs: number;
};

export type TestOutcome = {
  index: number;
  passed: boolean;
  input: unknown[];
  expected: unknown;
  received?: unknown;
  error?: string;
};

export type RunResult =
  | { status: 'ok'; outcomes: TestOutcome[]; allPassed: boolean }
  /** Syntax error, or the entry function was never declared. */
  | { status: 'error'; message: string }
  /** The worker was terminated — almost always an infinite loop. */
  | { status: 'timeout' }
  /**
   * `new Function` was refused, which means the sandbox forbids eval.
   * Reported distinctly so it is diagnosable rather than mysterious.
   */
  | { status: 'blocked'; message: string };

/**
 * Note: `deepEqual` deliberately lives inside the worker rather than here.
 * The worker is transpiled standalone, so it must have no value imports —
 * see the build note at the top of `jsRunner.worker.ts`.
 */

/** Readable rendering of a value in the test results panel. */
export function formatValue(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === undefined) return 'undefined';
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}
