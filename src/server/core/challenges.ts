import { redis } from '@devvit/web/server';
import type { Challenge } from '../../shared/challenge';
import { CHALLENGES, CHALLENGES_BY_ID } from './catalog';
import { catalogCursorKey, postChallengeKey } from './keys';

/** Re-exported so route handlers only ever reach into `core/`. */
export { toClientChallenge } from '../../shared/challenge';

/**
 * Challenge storage, delivery, and the post binding.
 *
 * One post = one challenge (docs/01-game-specs.md §16). The binding lives in
 * Redis rather than in the challenge document, so the same challenge can be
 * posted again later to another subreddit without duplicating content.
 */

export function getChallenge(id: string): Challenge | undefined {
  return CHALLENGES_BY_ID.get(id);
}

/**
 * Next challenge in rotation.
 *
 * A Redis counter rather than `Math.random()` — random repeats itself sooner
 * than people expect, and a moderator posting five in a row would notice.
 * M7 replaces this with the Daily Chrono schedule.
 */
export async function nextChallenge(): Promise<Challenge> {
  const cursor = await redis.incrBy(catalogCursorKey(), 1);
  const index = (cursor - 1) % CHALLENGES.length;
  const challenge = CHALLENGES[index];
  if (!challenge) throw new Error('Challenge catalogue is empty');
  return challenge;
}

export async function bindChallengeToPost(
  postId: string,
  challengeId: string
): Promise<void> {
  await redis.set(postChallengeKey(postId), challengeId);
}

export async function getChallengeIdForPost(
  postId: string
): Promise<string | undefined> {
  return await redis.get(postChallengeKey(postId));
}

/**
 * The challenge for a post, always.
 *
 * Posts created before the binding existed — the M0 placeholder posts — would
 * otherwise be permanently broken. Rather than show an error, derive a stable
 * challenge from the post id and bind it, so old posts become playable instead
 * of dead. "Every post is playable forever" is G3.
 */
export async function resolveChallengeForPost(
  postId: string
): Promise<Challenge> {
  const boundId = await getChallengeIdForPost(postId);
  if (boundId) {
    const bound = getChallenge(boundId);
    if (bound) return bound;
  }

  const fallback = CHALLENGES[hashToIndex(postId, CHALLENGES.length)];
  if (!fallback) throw new Error('Challenge catalogue is empty');

  await bindChallengeToPost(postId, fallback.id);
  return fallback;
}

/** Deterministic, stable across restarts — not a security primitive. */
function hashToIndex(value: string, modulo: number): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % modulo;
}
