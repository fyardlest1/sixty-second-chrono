/**
 * English strings. This file is the reference dictionary: `fr.ts` is typed
 * against it, so a missing French key is a compile error rather than a runtime
 * fallback. That's the "no challenge ships without both locales" rule, enforced
 * by the type system instead of a CI script.
 */
export const en = {
  'brand.forge': 'MVP Forge',
  'brand.by': 'by Fyardlest',
  'app.title': 'The Sixty-Second Chrono',
  'app.tagline': 'Code. Think. Solve.',
  'app.pitch': '60 seconds. 1 bug. Can you fix it?',

  'splash.cta': 'Start',
  'splash.placeholder': 'Challenge card coming in M5.',

  'game.greeting': 'Hey {username}',
  'game.loading': 'Loading…',
  'game.error': 'Could not reach the server.',
  'game.editor_loading': 'Loading editor…',

  'timer.left': 'left',

  'challenge.type.bug_fix': 'Fix the bug',
  'challenge.type.complete_function': 'Complete the function',
  'challenge.type.predict_output': 'Predict the output',
  'challenge.type.find_bug': 'Find the bug',
  'challenge.type.logic': 'Logic challenge',
  'challenge.type.optimize': 'Optimize it',

  'challenge.difficulty.easy': 'Easy',
  'challenge.difficulty.medium': 'Medium',
  'challenge.difficulty.hard': 'Hard',
  'challenge.difficulty.expert': 'Expert',

  'action.run': 'Run code',
  'action.running': 'Running…',
  'action.submit': 'Submit answer',
  'action.checking': 'Checking…',

  'run.tests': 'Tests',
  'run.timeout': 'Your code ran too long and was stopped. Infinite loop?',
  'run.blocked': 'This environment refuses to run code.',
  'run.expected_got': 'expected {expected}, got {received}',
  'run.wrong_answer': 'Not that one.',

  'attempt.practice': 'Practice run — your ranked attempt on this challenge is already used.',
  'attempt.ranked': 'Ranked attempt',
  'attempt.practice_done': 'Practice run — not ranked',

  'result.solved': 'Solved!',
  'result.timeup': "Time's up",
  'result.time': 'Time: {seconds} seconds',
  'result.encourage': 'So close. The clock is the hard part.',
  'result.points': '⚡ {points} points',
  'result.implausible': 'That was too fast to be real, so it was not recorded.',
  'result.score_soon': 'Leaderboard arrives in M4.',
  'result.retry': 'Try again',
  'result.more': 'More challenges',

  'lang.label': 'Language',
  'lang.en': 'English',
  'lang.fr': 'Français',
} as const;

export type StringKey = keyof typeof en;
export type Dictionary = Record<StringKey, string>;
