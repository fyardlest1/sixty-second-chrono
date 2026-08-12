/// <reference lib="webworker" />
import type { RunRequest, RunResult, TestOutcome } from '../../shared/runner';

/**
 * The only place player-submitted code runs.
 *
 * A worker rather than an iframe or a bare `new Function` on the main thread,
 * for one reason above all: an infinite loop cannot be interrupted from inside.
 * The only reliable stop is `worker.terminate()` from the outside, and that
 * requires a worker.
 *
 * A worker has no DOM by construction. Network access is removed below. Worst
 * case, a player breaks their own tab — see docs/01-game-specs.md §18.
 *
 * ---
 *
 * BUILD NOTE — this file has **type-only imports on purpose**.
 *
 * Vite's `new Worker(new URL(...))` pipeline emitted the worker chunk into the
 * server output directory under the Devvit plugin, so the client requested a
 * file that did not exist. Instead, `tools/build-worker.mjs` transpiles this
 * file on its own into `public/`, where Vite copies it verbatim to the client
 * directory and the URL is stable.
 *
 * That only works if nothing here needs bundling. Type imports vanish at
 * compile time; a value import would not. Hence `deepEqual` living here rather
 * than being shared.
 */

/**
 * Structural comparison for test expectations.
 *
 * Deliberately not `JSON.stringify` equality: that depends on key order, and
 * challenge authors should not have to think about key order.
 */
function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;

  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => deepEqual(item, b[i]));
  }

  if (
    typeof a === 'object' &&
    typeof b === 'object' &&
    a !== null &&
    b !== null
  ) {
    const aRecord: Record<string, unknown> = { ...a };
    const bRecord: Record<string, unknown> = { ...b };
    const aKeys = Object.keys(aRecord);
    const bKeys = Object.keys(bRecord);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(bRecord, key) &&
        deepEqual(aRecord[key], bRecord[key])
    );
  }

  return false;
}

/**
 * Remove the ways out.
 *
 * `Reflect.deleteProperty` rather than assignment: assigning `undefined` to a
 * global would be a type error, and deleting is what we actually mean. Failures
 * are ignored on purpose — a non-configurable global is not worth crashing the
 * run over, and this is defence in depth. Termination is the real containment.
 */
for (const name of [
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'importScripts',
  'EventSource',
  'indexedDB',
  'caches',
  'Notification',
  'BroadcastChannel',
]) {
  try {
    Reflect.deleteProperty(globalThis, name);
  } catch {
    // ignore: see above
  }
}

const isEvalBlocked = (error: unknown): boolean =>
  error instanceof EvalError ||
  (error instanceof Error &&
    /content security policy|unsafe-eval|call to function/i.test(
      error.message
    ));

function run({ code, entry, tests }: RunRequest): RunResult {
  // Is the entry function even there? Checked separately so a missing function
  // reports as such instead of N identical ReferenceErrors.
  let defined: unknown;
  try {
    const probe = new Function(
      `"use strict";\n${code}\n;return typeof ${entry} === "function";`
    );
    defined = probe();
  } catch (error) {
    if (isEvalBlocked(error)) {
      return {
        status: 'blocked',
        message:
          error instanceof Error ? error.message : 'Code execution refused',
      };
    }
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Could not read code',
    };
  }

  if (defined !== true) {
    return { status: 'error', message: `${entry} is not defined` };
  }

  // Each test re-evaluates the snippet in a fresh scope. Slightly wasteful for
  // three-line functions, and worth it: state mutated by one test cannot leak
  // into the next.
  const invoke = new Function(
    '__args',
    `"use strict";\n${code}\n;return ${entry}(...__args);`
  );

  const outcomes: TestOutcome[] = tests.map((test, index) => {
    try {
      const received: unknown = invoke(test.input);
      return {
        index,
        passed: deepEqual(received, test.expected),
        input: test.input,
        expected: test.expected,
        received,
      };
    } catch (error) {
      return {
        index,
        passed: false,
        input: test.input,
        expected: test.expected,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });

  return {
    status: 'ok',
    outcomes,
    allPassed: outcomes.every((o) => o.passed),
  };
}

addEventListener('message', (event: MessageEvent<RunRequest>) => {
  postMessage(run(event.data));
});
