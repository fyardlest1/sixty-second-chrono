/**
 * The countdown is the identity of the product (docs/01-game-specs.md §10), so
 * it gets to be the loudest thing on screen after the code.
 *
 * Colour is not the only signal: the label changes too. A colourblind player
 * still sees the state change, which is NFR-21.
 */
const WARNING_MS = 20_000;
const DANGER_MS = 10_000;

export const Timer = ({
  remainingMs,
  label,
}: {
  remainingMs: number;
  label: string;
}) => {
  const seconds = Math.ceil(remainingMs / 1000);
  const danger = remainingMs <= DANGER_MS;
  const warning = !danger && remainingMs <= WARNING_MS;

  const tone = danger
    ? 'text-red-500 dark:text-red-400'
    : warning
      ? 'text-amber-500 dark:text-amber-400'
      : 'text-emerald-500 dark:text-emerald-400';

  return (
    <div className="flex items-baseline gap-2" aria-live="polite">
      <span
        className={`font-mono text-3xl font-bold tabular-nums ${tone} ${
          danger ? 'animate-pulse' : ''
        }`}
      >
        {String(seconds).padStart(2, '0')}
      </span>
      <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </span>
    </div>
  );
};
