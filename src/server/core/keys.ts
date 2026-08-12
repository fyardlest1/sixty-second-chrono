/**
 * Every Redis key the app uses, in one place.
 * Layout documented in docs/02-viral-leaderboard-system.md §4.
 */

/** Sorted set — member: username, score: time_ms (ascending = fastest first). */
export const postBoardKey = (postId: string): string => `lb:post:${postId}`;

/** Sorted set — one board per day. */
export const dailyBoardKey = (date: string): string => `lb:daily:${date}`;

/** Sorted set — member: username, score: total points, per subreddit. */
export const allTimeBoardKey = (subreddit: string): string =>
  `lb:alltime:${subreddit}`;

/** Which challenge this post is bound to. */
export const postChallengeKey = (postId: string): string =>
  `post:${postId}:challenge`;

/** Rotation counter so consecutive posts don't repeat the same challenge. */
export const catalogCursorKey = (): string => 'catalog:cursor';

/** Which challenge is the Daily Chrono on a given date. */
export const dailyChallengeKey = (date: string): string => `daily:${date}`;

/** Player preferences: lang, and later anything else per-player. */
export const userPrefsKey = (username: string): string =>
  `user:${username}:prefs`;

/** Aggregate player stats: solved, best_time, streak, last_played. */
export const userStatsKey = (username: string): string =>
  `user:${username}:stats`;

/** One attempt record per player per post — holds the server-owned start time. */
export const attemptKey = (postId: string, username: string): string =>
  `attempt:${postId}:${username}`;
