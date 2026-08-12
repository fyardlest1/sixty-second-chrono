import { useCallback, useEffect, useRef, useState } from 'react';
import type { TestCase } from '../../shared/challenge';
import type { RunRequest, RunResult } from '../../shared/runner';

const RUN_TIMEOUT_MS = 2_000;

/**
 * Drives the code-running worker from the UI.
 *
 * The worker is created lazily and replaced after every termination, because a
 * terminated worker cannot be restarted. That is also the only way to stop an
 * infinite loop, so it is a normal event here, not an error path.
 */
export function useRunner() {
  const workerRef = useRef<Worker | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);

  const disposeWorker = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      disposeWorker();
    };
  }, [disposeWorker]);

  const run = useCallback(
    (
      code: string,
      entry: string,
      tests: TestCase[],
      /**
       * Called once the run settles. The caller decides what "solved" means —
       * keeping that out of here is what lets the code path and the
       * multiple-choice path end the same way, without an effect watching
       * state.
       */
      onComplete?: (result: RunResult) => void
    ) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      disposeWorker();

      setRunning(true);
      setResult(null);

      let worker: Worker;
      try {
        // The URL is built in a variable on purpose: writing
        // `new Worker(new URL(...))` inline makes Vite take over the worker
        // build, and under the Devvit plugin that emits the chunk into the
        // server output directory. The worker is compiled separately into
        // public/ instead — see tools/build-worker.mjs.
        const workerUrl = new URL(
          /* @vite-ignore */ 'jsRunner.worker.js',
          import.meta.url
        );
        worker = new Worker(workerUrl, { type: 'module' });
      } catch (error) {
        setRunning(false);
        setResult({
          status: 'blocked',
          message:
            error instanceof Error ? error.message : 'Worker unavailable',
        });
        return;
      }

      workerRef.current = worker;

      const finish = (next: RunResult) => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
        setResult(next);
        setRunning(false);
        disposeWorker();
        onComplete?.(next);
      };

      worker.addEventListener('message', (event: MessageEvent<RunResult>) =>
        finish(event.data)
      );

      worker.addEventListener('error', (event) =>
        finish({ status: 'error', message: event.message || 'Worker error' })
      );

      // The only reliable stop for a runaway loop.
      timeoutRef.current = setTimeout(() => {
        disposeWorker();
        timeoutRef.current = null;
        setResult({ status: 'timeout' });
        setRunning(false);
        onComplete?.({ status: 'timeout' });
      }, RUN_TIMEOUT_MS);

      const request: RunRequest = {
        code,
        entry,
        tests,
        timeoutMs: RUN_TIMEOUT_MS,
      };
      worker.postMessage(request);
    },
    [disposeWorker]
  );

  const reset = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    disposeWorker();
    setResult(null);
    setRunning(false);
  }, [disposeWorker]);

  return { run, reset, running, result };
}
