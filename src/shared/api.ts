import type { ClientChallenge } from './challenge';
import type { Lang } from './lang';

/**
 * Contracts across the client/server boundary.
 *
 * M1 ships `/api/init` and `/api/challenge`. Scoring and leaderboard endpoints
 * arrive in M3–M4.
 */

export type InitResponse = {
  type: 'init';
  postId: string;
  /** Reddit-provided identity. No login, no signup — docs §3. */
  username: string;
  subredditName: string | null;
  lang: Lang;
};

/**
 * Start the clock. The client never supplies a timestamp — that is the whole
 * point (docs/02-viral-leaderboard-system.md §5).
 *
 * `serverNowMs` comes back alongside `startedAtMs` so the client can correct for
 * clock skew instead of assuming its own clock agrees with the server's.
 */
export type StartResponse = {
  type: 'start';
  startedAtMs: number;
  serverNowMs: number;
  timeLimit: number;
  /** False when the ranked attempt is already spent — this run is practice. */
  ranked: boolean;
};

/**
 * Settle the attempt.
 *
 * `solved` is what the client's worker concluded, and is only trusted for
 * code-editing types, where execution is client-side by design. For answer-key
 * types the server compares `choice` against the key it never released and
 * ignores `solved` entirely.
 */
export type SubmitRequest = {
  solved: boolean;
  choice?: number;
};

export type SubmitResponse = {
  type: 'submit';
  solved: boolean;
  timeMs: number;
  points: number;
  ranked: boolean;
  alreadyRanked: boolean;
};

/**
 * The challenge bound to the current post.
 *
 * `ClientChallenge` is the stripped shape: no `answer`, and no `tests` for
 * server-validated types. The type itself is the reminder — see
 * `toClientChallenge()`.
 */
export type ChallengeResponse = {
  type: 'challenge';
  challenge: ClientChallenge;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};
