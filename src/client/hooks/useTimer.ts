import { useEffect, useRef, useState } from 'react';

/**
 * Countdown that cannot drift.
 *
 * Every tick recomputes from a fixed start timestamp rather than subtracting
 * from a running total. An interval that accumulates loses time whenever the
 * tab is throttled or backgrounded — which, in a Reddit feed on a phone, is
 * most of the time. Recomputing from `Date.now()` means a backgrounded tab
 * comes back showing the correct remaining time instead of extra seconds.
 *
 * `startedAt` is owned by the caller and set in an event handler, not derived
 * inside an effect. That keeps the start of the clock an explicit action —
 * which is also what M3 needs, when the server starts issuing the timestamp.
 *
 * @param startedAt epoch ms when the challenge was shown, or null when idle
 */
export function useTimer(
  totalSeconds: number,
  startedAt: number | null,
  onExpire: () => void
): { remainingMs: number; elapsedMs: number } {
  const totalMs = totalSeconds * 1000;
  const [now, setNow] = useState(() => Date.now());

  // Kept in a ref so a re-rendered parent doesn't restart the countdown.
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (startedAt === null) return;

    const id = setInterval(() => {
      const left = totalMs - (Date.now() - startedAt);
      setNow(Date.now());

      if (left <= 0) {
        clearInterval(id);
        onExpireRef.current();
      }
    }, 100);

    return () => clearInterval(id);
  }, [startedAt, totalMs]);

  const remainingMs =
    startedAt === null ? totalMs : Math.max(0, totalMs - (now - startedAt));

  return { remainingMs, elapsedMs: totalMs - remainingMs };
}
