import { allTimeBoardKey, dailyBoardKey, postBoardKey } from './keys';

/**
 * Leaderboard access. M4 implements the reads and writes against Devvit Redis
 * sorted sets; M0 fixes the conventions those implementations must follow.
 *
 * Conventions that are easy to get wrong and expensive to change later:
 *
 *  - Times are stored as **integer milliseconds**. Float seconds in a sorted-set
 *    score invites precision surprises right at the tie boundary.
 *  - Time boards rank **ascending** (fastest = rank 0).
 *  - Points boards rank **descending** — use a reverse range rather than storing
 *    negated scores, which always confuses someone six months later.
 */

export const BOARD_KEYS = {
  post: postBoardKey,
  daily: dailyBoardKey,
  allTime: allTimeBoardKey,
} as const;

/** Reject anything faster than a human could plausibly read the problem. */
export const MIN_PLAUSIBLE_TIME_MS = 3_000;

export function toPercentile(rank: number, total: number): number {
  if (total <= 0) return 100;
  return Math.max(1, Math.round(((rank + 1) / total) * 100));
}
