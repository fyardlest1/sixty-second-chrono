import { reddit } from '@devvit/web/server';
import type { Challenge, ChallengeType } from '../../shared/challenge';
import { bindChallengeToPost, nextChallenge } from './challenges';

/**
 * The post title is the challenge question.
 *
 * This is the Reddit post format from docs/01-game-specs.md §16: the title has
 * to work as a standalone dare in a feed, for people who will never tap it.
 */
const TITLE_BY_TYPE: Record<ChallengeType, string> = {
  bug_fix: 'Can you fix this JavaScript bug in 60 seconds?',
  complete_function: 'Can you complete this function in 60 seconds?',
  predict_output: 'What does this JavaScript print? You have 60 seconds.',
  find_bug: 'Which line has the bug? You have 60 seconds.',
  logic: 'Can you solve this in 60 seconds?',
  optimize: 'Can you make this faster in 60 seconds?',
};

/**
 * Create a post and bind a challenge to it.
 *
 * Order matters: the post has to exist before there is an id to bind to.
 */
export const createChallengePost = async (): Promise<{
  post: Awaited<ReturnType<typeof reddit.submitCustomPost>>;
  challenge: Challenge;
}> => {
  const challenge = await nextChallenge();

  const post = await reddit.submitCustomPost({
    title: TITLE_BY_TYPE[challenge.type],
  });

  await bindChallengeToPost(post.id, challenge.id);

  return { post, challenge };
};
