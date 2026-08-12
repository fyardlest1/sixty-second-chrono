import { Hono } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import type {
  ChallengeResponse,
  ErrorResponse,
  InitResponse,
  StartResponse,
  SubmitRequest,
  SubmitResponse,
} from '../../shared/api';
import { DEFAULT_LANG, isLang } from '../../shared/lang';
import {
  ImplausibleTimeError,
  NoAttemptError,
  startAttempt,
  submitAttempt,
} from '../core/attempts';
import {
  resolveChallengeForPost,
  toClientChallenge,
} from '../core/challenges';
import { userPrefsKey } from '../core/keys';

export const api = new Hono();

/**
 * Bootstrap for the expanded view: who the player is, which post they're on,
 * and which language to render in.
 *
 * Identity comes from Reddit — there is no login and never will be
 * (docs/04-SSChrono-PRD.md · N2).
 */
api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API init: postId missing from devvit context');
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required but missing' },
      400
    );
  }

  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const storedLang = await redis.hGet(userPrefsKey(username), 'lang');

    return c.json<InitResponse>({
      type: 'init',
      postId,
      username,
      subredditName: context.subredditName ?? null,
      lang: isLang(storedLang) ? storedLang : DEFAULT_LANG,
    });
  } catch (error) {
    console.error(`API init failed for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Unknown init failure',
      },
      400
    );
  }
});

/**
 * The challenge for this post, stripped of anything the client must not see.
 *
 * Note there is no `?id=` parameter. The post decides which challenge is
 * served — letting the client ask for a challenge by id would hand it a way to
 * enumerate the catalogue, and later to fish for answers.
 */
api.get('/challenge', async (c) => {
  const { postId } = context;

  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required but missing' },
      400
    );
  }

  try {
    const challenge = await resolveChallengeForPost(postId);

    return c.json<ChallengeResponse>({
      type: 'challenge',
      challenge: toClientChallenge(challenge),
    });
  } catch (error) {
    console.error(`API challenge failed for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Unknown challenge failure',
      },
      400
    );
  }
});

/**
 * Start the clock.
 *
 * Called when the challenge is about to render, not when the post loads — a
 * slow network must not silently spend the player's seconds (D9).
 */
api.post('/challenge/start', async (c) => {
  const { postId } = context;

  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required but missing' },
      400
    );
  }

  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const challenge = await resolveChallengeForPost(postId);
    const attempt = await startAttempt(postId, username, challenge);

    return c.json<StartResponse>({
      type: 'start',
      startedAtMs: attempt.startedAtMs,
      serverNowMs: attempt.serverNowMs,
      timeLimit: challenge.time_limit,
      ranked: attempt.ranked,
    });
  } catch (error) {
    console.error(`API start failed for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Unknown start failure',
      },
      400
    );
  }
});

/**
 * Settle the attempt: measure server-side, validate, score.
 *
 * For answer-key types the answer never leaves the server, so a wrong choice
 * comes back as `solved: false` and nothing else — no correct index, no hint,
 * nothing to enumerate against.
 */
api.post('/challenge/submit', async (c) => {
  const { postId } = context;

  if (!postId) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'postId is required but missing' },
      400
    );
  }

  try {
    const body = await c.req.json<SubmitRequest>();
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const challenge = await resolveChallengeForPost(postId);

    const result = await submitAttempt(
      postId,
      username,
      challenge,
      Boolean(body.solved),
      body.choice
    );

    return c.json<SubmitResponse>({ type: 'submit', ...result });
  } catch (error) {
    if (error instanceof ImplausibleTimeError) {
      console.warn(`Implausible submission on ${postId}: ${error.message}`);
      return c.json<ErrorResponse>(
        { status: 'error', message: 'implausible_time' },
        400
      );
    }

    if (error instanceof NoAttemptError) {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'no_attempt' },
        400
      );
    }

    console.error(`API submit failed for post ${postId}:`, error);
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Unknown submit failure',
      },
      400
    );
  }
});
