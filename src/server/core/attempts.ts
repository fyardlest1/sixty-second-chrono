import { redis } from '@devvit/web/server';
import type { Challenge } from '../../shared/challenge';
import { isServerValidated } from '../../shared/challenge';
import { computePoints } from '../../shared/scoring';
import { MIN_PLAUSIBLE_TIME_MS } from './leaderboard';
import { attemptKey } from './keys';

/**
 * The server owns the clock.
 *
 * This is the one integrity measure that is both cheap and effective
 * (docs/02-viral-leaderboard-system.md §5). The client can lie about having
 * solved a code challenge — that is the known, accepted weakness of
 * client-side execution — but it cannot lie about *when it started*, because
 * it never supplies the timestamp.
 */

/**
 * One ranked attempt per player per post, plus unlimited practice.
 *
 * Stored in a single hash so a run is one read and one write. Ranked fields are
 * written exactly once; practice overwrites freely and never touches them.
 */
type AttemptRecord = {
  ranked_started_at?: string;
  ranked_submitted?: string;
  ranked_solved?: string;
  ranked_time_ms?: string;
  ranked_points?: string;
  practice_started_at?: string;
};

export type StartedAttempt = {
  startedAtMs: number;
  serverNowMs: number;
  ranked: boolean;
};

export type SubmittedAttempt = {
  solved: boolean;
  timeMs: number;
  points: number;
  ranked: boolean;
  /** The ranked attempt was already used, so this run was practice. */
  alreadyRanked: boolean;
};

export class ImplausibleTimeError extends Error {}
export class NoAttemptError extends Error {}

const read = async (key: string): Promise<AttemptRecord> => {
  const raw = await redis.hGetAll(key);
  return raw ?? {};
};

/**
 * Begin — or resume — an attempt.
 *
 * Resuming matters more than it looks. If a reload handed out a fresh clock, a
 * player could read the problem, reload, and submit a five-second solve. So the
 * ranked attempt keeps its original start until it is submitted or its window
 * lapses.
 */
export async function startAttempt(
  postId: string,
  username: string,
  challenge: Challenge
): Promise<StartedAttempt> {
  const key = attemptKey(postId, username);
  const now = Date.now();
  const limitMs = challenge.time_limit * 1000;
  const attempt = await read(key);

  if (!attempt.ranked_started_at) {
    await redis.hSet(key, { ranked_started_at: String(now) });
    return { startedAtMs: now, serverNowMs: now, ranked: true };
  }

  if (attempt.ranked_submitted !== '1') {
    const startedAtMs = Number(attempt.ranked_started_at);
    if (now - startedAtMs < limitMs) {
      // Still inside the original window — hand back the same clock.
      return { startedAtMs, serverNowMs: now, ranked: true };
    }

    // The window lapsed while they were away. Close it as a timeout rather than
    // leaving it open forever, otherwise the ranked slot can never be used.
    await redis.hSet(key, {
      ranked_submitted: '1',
      ranked_solved: '0',
      ranked_time_ms: String(limitMs),
      ranked_points: '0',
    });
  }

  await redis.hSet(key, { practice_started_at: String(now) });
  return { startedAtMs: now, serverNowMs: now, ranked: false };
}

/**
 * Settle an attempt: measure, validate, score.
 *
 * @param claimedSolved what the client's worker concluded. Used only for
 *   code-editing types, where execution happens client-side by design. For
 *   answer-key types the server decides and this is ignored entirely.
 */
export async function submitAttempt(
  postId: string,
  username: string,
  challenge: Challenge,
  claimedSolved: boolean,
  choice: number | undefined
): Promise<SubmittedAttempt> {
  const key = attemptKey(postId, username);
  const now = Date.now();
  const limitMs = challenge.time_limit * 1000;
  const attempt = await read(key);

  const rankedOpen =
    Boolean(attempt.ranked_started_at) && attempt.ranked_submitted !== '1';

  const startedAtRaw = rankedOpen
    ? attempt.ranked_started_at
    : attempt.practice_started_at;

  if (!startedAtRaw) {
    throw new NoAttemptError('No attempt was started for this post');
  }

  const elapsedMs = now - Number(startedAtRaw);

  // Nobody reads a problem and solves it this fast. Rejecting outright is
  // better than recording a time that will sit at the top of a board forever.
  if (elapsedMs < MIN_PLAUSIBLE_TIME_MS) {
    throw new ImplausibleTimeError(
      `Submitted after ${elapsedMs}ms, under the ${MIN_PLAUSIBLE_TIME_MS}ms floor`
    );
  }

  // The server decides whether the answer is right for the types where it holds
  // the key. For code types it can only take the worker's word.
  const solvedInTime = elapsedMs <= limitMs;
  const correct = isServerValidated(challenge.type)
    ? choice === challenge.answer
    : claimedSolved;
  const solved = correct && solvedInTime;

  const remainingSeconds = Math.max(0, (limitMs - elapsedMs) / 1000);
  const points = solved
    ? computePoints(challenge.points, remainingSeconds, challenge.difficulty)
    : 0;

  const timeMs = Math.min(elapsedMs, limitMs);

  if (rankedOpen) {
    await redis.hSet(key, {
      ranked_submitted: '1',
      ranked_solved: solved ? '1' : '0',
      ranked_time_ms: String(timeMs),
      ranked_points: String(points),
    });
  }

  return {
    solved,
    timeMs,
    points,
    ranked: rankedOpen,
    alreadyRanked: !rankedOpen,
  };
}
