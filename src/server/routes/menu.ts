import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createChallengePost } from '../core/post';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const { post, challenge } = await createChallengePost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
        showToast: `Posted ${challenge.id} — ${challenge.title.en}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating challenge post: ${error}`);
    return c.json<UiResponse>(
      { showToast: 'Failed to create post' },
      400
    );
  }
});
