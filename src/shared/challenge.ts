import type { Lang } from './lang';

/**
 * Challenge schema — docs/01-game-specs.md §17.
 *
 * M0 defines the shape only. M1 adds the seed content, the loader, and the
 * post binding.
 */

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type ChallengeType =
  | 'bug_fix'
  | 'complete_function'
  | 'predict_output'
  | 'find_bug'
  | 'logic'
  | 'optimize';

/**
 * Types the server can validate on its own, because it holds the answer key.
 * These are the cheat-resistant ones — docs/01-game-specs.md §18.
 */
export const SERVER_VALIDATED_TYPES: readonly ChallengeType[] = [
  'predict_output',
  'find_bug',
] as const;

export function isServerValidated(type: ChallengeType): boolean {
  return SERVER_VALIDATED_TYPES.includes(type);
}

export type CodingLanguageId =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'csharp'
  | 'java';

export type CodingLanguage = {
  id: CodingLanguageId;
  name: string;
  /** Playable today. Locked languages render as "Coming soon" cards. */
  available: boolean;
  /** Can submitted code actually be run? Only JS-family languages can. */
  executable: boolean;
};

export type Localized = Record<Lang, string>;

export type TestCase = {
  input: unknown[];
  expected: unknown;
};

export type Challenge = {
  id: string;
  language: CodingLanguageId;
  type: ChallengeType;
  difficulty: Difficulty;
  title: Localized;
  description: Localized;
  starter_code: string;
  /**
   * Name of the function the tests call.
   *
   * Not in the original §17 schema, but the runner has to know what to invoke —
   * the alternative is guessing at runtime (last declaration? first export?),
   * which breaks the moment a challenge declares a helper. Cheaper to state it
   * in the data than to infer it in M2.
   *
   * Required whenever `tests` is present.
   */
  entry?: string;
  /** Present for code-editing types. */
  tests?: TestCase[];
  /** Present for predict_output / find_bug. */
  options?: string[];
  /** Index into `options`. MUST NEVER be sent to the client. */
  answer?: number;
  time_limit: number;
  points: number;
};

/**
 * What the client is allowed to receive: no answer key, and no tests for
 * server-validated types.
 *
 * `answer?: never` is not decoration — it makes leaking the answer a compile
 * error rather than something a unit test has to catch later. A boundary the
 * type system enforces is worth more than one a reviewer has to remember.
 */
export type ClientChallenge = Omit<Challenge, 'answer' | 'tests'> & {
  tests?: TestCase[];
  answer?: never;
};

/**
 * Strip everything the client must not see.
 *
 * The answer key is the only thing making server-validated types
 * cheat-resistant, so it never crosses the boundary — and neither do the tests
 * for those types, since the expected values would give the answer away.
 * See docs/01-game-specs.md §18.
 *
 * This lives in `shared/` rather than `server/core/` on purpose: it's a pure
 * function about the shape of the data, and keeping it free of Devvit imports
 * is what makes it verifiable in isolation. The *catalogue* is the secret, and
 * that stays under `src/server/`.
 */
export function toClientChallenge(challenge: Challenge): ClientChallenge {
  const { answer: _answer, tests, ...rest } = challenge;

  if (isServerValidated(challenge.type)) {
    return rest;
  }

  return tests ? { ...rest, tests } : rest;
}
