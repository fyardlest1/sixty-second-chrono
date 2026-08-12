import './index.css';

import {
  StrictMode,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import type {
  ChallengeResponse,
  InitResponse,
  StartResponse,
  SubmitRequest,
  SubmitResponse,
} from '../shared/api';
import type { ClientChallenge } from '../shared/challenge';
import { DEFAULT_LANG, LANGS, type Lang } from '../shared/lang';
import { ChoiceList } from './components/ChoiceList';
import { ResultScreen } from './components/ResultScreen';
import { TestResults } from './components/TestResults';
import { Timer } from './components/Timer';
import { useRunner } from './hooks/useRunner';
import { useTimer } from './hooks/useTimer';
import { t, type StringKey } from './i18n';

/**
 * CodeMirror is the heaviest thing in the app. Loading it lazily keeps it out
 * of first paint, and `predict_output` challenges never pay for it at all.
 */
const CodeEditor = lazy(() => import('./components/CodeEditor'));

type Outcome = SubmitResponse | { type: 'implausible' };

type Session =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'playing' | 'finished';
      username: string;
      subredditName: string | null;
      challenge: ClientChallenge;
      ranked: boolean;
    };

export const App = () => {
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  const [code, setCode] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [wrongChoice, setWrongChoice] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const runner = useRunner();

  /**
   * Ask the server to start the clock and translate its timestamp into local
   * time.
   *
   * The correction matters: the two clocks are not the same clock. Without it,
   * a device a few seconds off would show a countdown that disagrees with the
   * time the server eventually records — and the server's is the one that
   * counts.
   */
  const beginAttempt = useCallback(async (): Promise<boolean> => {
    const res = await fetch('/api/challenge/start', { method: 'POST' });
    if (!res.ok) return false;

    const start: StartResponse = await res.json();
    if (start.type !== 'start') return false;

    const skew = Date.now() - start.serverNowMs;
    setStartedAt(start.startedAtMs + skew);
    setSession((prev) =>
      prev.status === 'loading' || prev.status === 'error'
        ? prev
        : { ...prev, ranked: start.ranked }
    );
    return true;
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [initRes, challengeRes] = await Promise.all([
          fetch('/api/init'),
          fetch('/api/challenge'),
        ]);
        if (!initRes.ok || !challengeRes.ok) throw new Error('HTTP error');

        const init: InitResponse = await initRes.json();
        const payload: ChallengeResponse = await challengeRes.json();
        if (init.type !== 'init' || payload.type !== 'challenge') {
          throw new Error('Unexpected response');
        }

        const startRes = await fetch('/api/challenge/start', {
          method: 'POST',
        });
        if (!startRes.ok) throw new Error('start failed');
        const start: StartResponse = await startRes.json();

        const skew = Date.now() - start.serverNowMs;

        setCode(payload.challenge.starter_code);
        setLang(init.lang);
        setStartedAt(start.startedAtMs + skew);
        setSession({
          status: 'playing',
          username: init.username,
          subredditName: init.subredditName,
          challenge: payload.challenge,
          ranked: start.ranked,
        });
      } catch (error) {
        console.error('Failed to load', error);
        setSession({ status: 'error' });
      }
    };

    void load();
  }, []);

  const finish = useCallback((result: Outcome) => {
    setStartedAt(null);
    setOutcome(result);
    setSession((prev) =>
      prev.status === 'playing' ? { ...prev, status: 'finished' } : prev
    );
  }, []);

  /**
   * Report the attempt and take the server's verdict.
   *
   * The client's opinion of "solved" is advisory: for answer-key types the
   * server decides, and for every type the elapsed time comes from the server.
   */
  const settle = useCallback(
    async (claimedSolved: boolean, pickedChoice?: number) => {
      setSubmitting(true);
      try {
        const body: SubmitRequest = {
          solved: claimedSolved,
          ...(pickedChoice === undefined ? {} : { choice: pickedChoice }),
        };
        const res = await fetch('/api/challenge/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const error: { message?: string } = await res.json();
          if (error.message === 'implausible_time') {
            finish({ type: 'implausible' });
            return;
          }
          throw new Error(error.message ?? 'submit failed');
        }

        const result: SubmitResponse = await res.json();

        // A wrong choice is not the end of the attempt — the clock is still
        // running and they can pick again.
        if (!result.solved && pickedChoice !== undefined) {
          setWrongChoice(true);
          return;
        }

        finish(result);
      } catch (error) {
        console.error('Submit failed', error);
      } finally {
        setSubmitting(false);
      }
    },
    [finish]
  );

  const handleExpire = useCallback(() => {
    void settle(false);
  }, [settle]);

  const { remainingMs } = useTimer(
    session.status === 'loading' || session.status === 'error'
      ? 60
      : session.challenge.time_limit,
    startedAt,
    handleExpire
  );

  const retry = useCallback(
    async (starterCode: string) => {
      setCode(starterCode);
      setChoice(null);
      setWrongChoice(false);
      setOutcome(null);
      runner.reset();
      setAttempt((n) => n + 1);
      setSession((prev) =>
        prev.status === 'finished' ? { ...prev, status: 'playing' } : prev
      );
      await beginAttempt();
    },
    [runner, beginAttempt]
  );

  if (session.status === 'loading') {
    return <Shell lang={lang}>{t(lang, 'game.loading')}</Shell>;
  }

  if (session.status === 'error') {
    return <Shell lang={lang}>{t(lang, 'game.error')}</Shell>;
  }

  const { challenge } = session;
  const isChoiceType = Boolean(challenge.options);
  const finished = session.status === 'finished';

  return (
    <div className="flex flex-col min-h-screen gap-4 px-4 py-4 bg-white dark:bg-gray-900">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#d93900] dark:text-orange-500">
            {t(lang, 'brand.forge')}
          </span>
          <span className="text-sm font-semibold text-gray-900 dark:text-white">
            {t(lang, `challenge.type.${challenge.type}` as StringKey)}
            <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
              {t(
                lang,
                `challenge.difficulty.${challenge.difficulty}` as StringKey
              )}
            </span>
          </span>
        </div>
        <Timer remainingMs={remainingMs} label={t(lang, 'timer.left')} />
      </header>

      {!session.ranked && !finished && (
        <p className="px-3 py-2 text-xs rounded bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          {t(lang, 'attempt.practice')}
        </p>
      )}

      {finished && outcome ? (
        <ResultScreen
          lang={lang}
          outcome={outcome}
          subreddit={session.subredditName}
          onRetry={() => void retry(challenge.starter_code)}
        />
      ) : (
        <main className="flex flex-col gap-3">
          <h1 className="text-base font-bold text-gray-900 dark:text-white">
            {challenge.title[lang]}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {challenge.description[lang]}
          </p>

          {isChoiceType ? (
            <>
              <pre className="p-3 overflow-x-auto text-sm text-gray-100 bg-gray-900 border border-gray-700 rounded dark:bg-black">
                <code>{challenge.starter_code}</code>
              </pre>
              <ChoiceList
                options={challenge.options ?? []}
                selected={choice}
                disabled={submitting}
                onSelect={(index) => {
                  setChoice(index);
                  setWrongChoice(false);
                }}
              />
              {wrongChoice && (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {t(lang, 'run.wrong_answer')}
                </p>
              )}
              <ActionButton
                disabled={choice === null || submitting}
                onClick={() => {
                  if (choice !== null) void settle(true, choice);
                }}
                label={t(
                  lang,
                  submitting ? 'action.checking' : 'action.submit'
                )}
              />
            </>
          ) : (
            <>
              <Suspense
                fallback={
                  <p className="py-6 text-sm text-center text-gray-500 dark:text-gray-400">
                    {t(lang, 'game.editor_loading')}
                  </p>
                }
              >
                <CodeEditor
                  key={attempt}
                  value={code}
                  onChange={setCode}
                  disabled={runner.running || submitting}
                />
              </Suspense>

              <ActionButton
                disabled={runner.running || submitting}
                onClick={() =>
                  runner.run(
                    code,
                    challenge.entry ?? '',
                    challenge.tests ?? [],
                    (result) => {
                      if (result.status === 'ok' && result.allPassed) {
                        void settle(true);
                      }
                    }
                  )
                }
                label={t(
                  lang,
                  runner.running ? 'action.running' : 'action.run'
                )}
              />

              {runner.result && (
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-semibold tracking-wide uppercase text-gray-500 dark:text-gray-400">
                    {t(lang, 'run.tests')}
                  </h2>
                  <TestResults
                    lang={lang}
                    entry={challenge.entry ?? 'fn'}
                    result={runner.result}
                  />
                </section>
              )}
            </>
          )}
        </main>
      )}

      <footer className="flex items-center gap-2 pt-2 mt-auto">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {t(lang, 'lang.label')}
        </span>
        {LANGS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setLang(option)}
            className={`px-3 py-1 text-xs rounded-full cursor-pointer transition-colors ${
              lang === option
                ? 'bg-[#d93900] dark:bg-orange-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}
          >
            {t(lang, option === 'en' ? 'lang.en' : 'lang.fr')}
          </button>
        ))}
      </footer>
    </div>
  );
};

const ActionButton = ({
  disabled,
  onClick,
  label,
}: {
  disabled: boolean;
  onClick: () => void;
  label: string;
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="w-full py-3 text-sm font-semibold text-white rounded-full cursor-pointer bg-[#d93900] hover:bg-[#c23300] disabled:opacity-60 disabled:cursor-not-allowed dark:bg-orange-600 dark:hover:bg-orange-700"
  >
    {label}
  </button>
);

const Shell = ({ lang, children }: { lang: Lang; children: string }) => (
  <div className="flex flex-col items-center justify-center min-h-screen gap-2 bg-white dark:bg-gray-900">
    <span className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#d93900] dark:text-orange-500">
      {t(lang, 'brand.forge')}
    </span>
    <p className="text-gray-500 dark:text-gray-400">{children}</p>
  </div>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
