import { navigateTo } from '@devvit/web/client';
import type { SubmitResponse } from '../../shared/api';
import type { Lang } from '../../shared/lang';
import { t } from '../i18n';

type Outcome = SubmitResponse | { type: 'implausible' };

/**
 * Success and timeout, both one tap from playing again.
 *
 * No lives, no cooldowns, no guilt (docs/01-game-specs.md §11). Failure shows
 * what was expected, because "you were one line away" is what makes someone try
 * again, and hiding it makes them close the tab.
 *
 * Note what "next challenge" has to mean here. One post is one challenge, so
 * there is no next challenge inside this post — the button goes to the
 * subreddit. That is a real weakening of the one-more-try loop compared to a
 * website, and it is flagged as a finding for M5/M6.
 */
export const ResultScreen = ({
  lang,
  outcome,
  subreddit,
  onRetry,
}: {
  lang: Lang;
  outcome: Outcome;
  subreddit: string | null;
  onRetry: () => void;
}) => {
  const implausible = outcome.type === 'implausible';
  const solved = !implausible && outcome.solved;

  return (
    <div className="flex flex-col items-center w-full gap-4 py-4 text-center">
      <h2
        className={`text-2xl font-bold ${
          solved
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-red-600 dark:text-red-400'
        }`}
      >
        {t(lang, solved ? 'result.solved' : 'result.timeup')}
      </h2>

      {implausible ? (
        <p className="max-w-sm text-sm text-gray-600 dark:text-gray-300">
          {t(lang, 'result.implausible')}
        </p>
      ) : solved ? (
        <>
          <p className="text-lg text-gray-800 dark:text-gray-100">
            {t(lang, 'result.time', {
              seconds: (outcome.timeMs / 1000).toFixed(1),
            })}
          </p>
          <p className="text-2xl font-bold text-[#d93900] dark:text-orange-500">
            {t(lang, 'result.points', { points: outcome.points })}
          </p>
        </>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {t(lang, 'result.encourage')}
        </p>
      )}

      {!implausible && (
        <p className="text-xs text-gray-400 dark:text-gray-500">
          {t(lang, outcome.ranked ? 'attempt.ranked' : 'attempt.practice_done')}
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2 text-sm font-semibold text-white rounded-full cursor-pointer bg-[#d93900] hover:bg-[#c23300] dark:bg-orange-600 dark:hover:bg-orange-700"
        >
          {t(lang, 'result.retry')}
        </button>

        {subreddit && (
          <button
            type="button"
            onClick={() => navigateTo(`https://reddit.com/r/${subreddit}`)}
            className="px-5 py-2 text-sm font-semibold text-gray-700 bg-gray-100 rounded-full cursor-pointer dark:bg-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            {t(lang, 'result.more')}
          </button>
        )}
      </div>
    </div>
  );
};
