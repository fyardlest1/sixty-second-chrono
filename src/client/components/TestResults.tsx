import type { ReactNode } from 'react';
import type { RunResult } from '../../shared/runner';
import { formatValue } from '../../shared/runner';
import type { Lang } from '../../shared/lang';
import { t } from '../i18n';

/**
 * Per-case pass/fail, the way the spec shows it:
 *   ❌ sum(2, 3) → expected 5
 *
 * Failures show what came back as well as what was expected. "Wrong" without
 * "wrong how" wastes seconds the player does not have.
 */
export const TestResults = ({
  lang,
  entry,
  result,
}: {
  lang: Lang;
  entry: string;
  result: RunResult;
}) => {
  if (result.status === 'timeout') {
    return <Notice tone="danger">{t(lang, 'run.timeout')}</Notice>;
  }

  if (result.status === 'blocked') {
    return (
      <Notice tone="danger">
        {t(lang, 'run.blocked')}
        <span className="block mt-1 font-mono text-xs opacity-70">
          {result.message}
        </span>
      </Notice>
    );
  }

  if (result.status === 'error') {
    return (
      <Notice tone="danger">
        <span className="font-mono text-xs">{result.message}</span>
      </Notice>
    );
  }

  return (
    <ul className="flex flex-col gap-1">
      {result.outcomes.map((outcome) => (
        <li
          key={outcome.index}
          className="flex flex-wrap items-baseline gap-x-2 font-mono text-xs"
        >
          <span aria-hidden>{outcome.passed ? '✅' : '❌'}</span>
          <span className="text-gray-700 dark:text-gray-200">
            {entry}({outcome.input.map(formatValue).join(', ')})
          </span>
          {!outcome.passed && (
            <span className="text-red-600 dark:text-red-400">
              {outcome.error
                ? outcome.error
                : t(lang, 'run.expected_got', {
                    expected: formatValue(outcome.expected),
                    received: formatValue(outcome.received),
                  })}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};

const Notice = ({
  tone,
  children,
}: {
  tone: 'danger';
  children: ReactNode;
}) => (
  <p
    className={`px-3 py-2 text-sm rounded ${
      tone === 'danger'
        ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
        : ''
    }`}
  >
    {children}
  </p>
);
