import type { Challenge } from '../../shared/challenge';

/**
 * The challenge catalogue.
 *
 * THIS FILE IS SERVER-ONLY AND MUST STAY THAT WAY. It holds answer keys and
 * expected test values. It lives under `src/server/` rather than `src/shared/`
 * precisely so that no client import can ever reach it — the boundary is
 * enforced by the directory, not by discipline.
 *
 * Adding a challenge is an edit to this array. No code changes anywhere else.
 * M6 grows this to 50; M7 may move it into Redis so content can ship without a
 * deploy.
 */
export const CHALLENGES: readonly Challenge[] = [
  {
    id: 'javascript-0001',
    language: 'javascript',
    type: 'bug_fix',
    difficulty: 'easy',
    title: {
      en: 'Fix the addition',
      fr: "Corrigez l'addition",
    },
    description: {
      en: 'This function is supposed to add two numbers. It does not.',
      fr: "Cette fonction devrait additionner deux nombres. Ce n'est pas le cas.",
    },
    starter_code: 'function sum(a, b) {\n  return a - b;\n}',
    entry: 'sum',
    tests: [
      { input: [2, 3], expected: 5 },
      { input: [10, -4], expected: 6 },
      { input: [0, 0], expected: 0 },
    ],
    time_limit: 60,
    points: 100,
  },
  {
    id: 'javascript-0002',
    language: 'javascript',
    type: 'bug_fix',
    difficulty: 'medium',
    title: {
      en: 'Fix the calculation',
      fr: 'Corrigez le calcul',
    },
    description: {
      en: 'The total should include the tax, not subtract it.',
      fr: 'Le total doit inclure la taxe, pas la soustraire.',
    },
    starter_code:
      'function calculateTotal(price, tax) {\n  return price - price * tax;\n}',
    entry: 'calculateTotal',
    tests: [
      { input: [100, 0.15], expected: 115 },
      { input: [200, 0.2], expected: 240 },
    ],
    time_limit: 60,
    points: 100,
  },
  {
    id: 'javascript-0003',
    language: 'javascript',
    type: 'complete_function',
    difficulty: 'easy',
    title: {
      en: 'Complete the function',
      fr: 'Complétez la fonction',
    },
    description: {
      en: 'Return true when the number is even, false otherwise.',
      fr: 'Renvoyez true si le nombre est pair, false sinon.',
    },
    starter_code: 'function isEven(number) {\n  // Your code here\n}',
    entry: 'isEven',
    tests: [
      { input: [4], expected: true },
      { input: [7], expected: false },
      { input: [0], expected: true },
      { input: [-3], expected: false },
    ],
    time_limit: 60,
    points: 100,
  },
  {
    id: 'javascript-0004',
    language: 'javascript',
    type: 'predict_output',
    difficulty: 'easy',
    title: {
      en: 'What does this print?',
      fr: "Qu'est-ce que ça affiche ?",
    },
    description: {
      en: 'Read carefully. Type coercion is doing something here.',
      fr: 'Lisez bien. La conversion de types joue un rôle ici.',
    },
    starter_code: 'console.log(2 + "2" + 2);',
    options: ['6', '"42"', '"222"', 'TypeError'],
    answer: 2,
    time_limit: 60,
    points: 100,
  },
  {
    id: 'javascript-0005',
    language: 'javascript',
    type: 'predict_output',
    difficulty: 'medium',
    title: {
      en: 'What is the result?',
      fr: 'Quel est le résultat ?',
    },
    description: {
      en: 'One of these array methods does not do what it looks like.',
      fr: "Une de ces méthodes ne fait pas ce qu'elle semble faire.",
    },
    starter_code:
      'const numbers = [1, 2, 3];\nconst result = numbers.map((x) => x * 2);\nconsole.log(result);',
    options: ['[1, 2, 3]', '[2, 4, 6]', '[3, 4, 5]', 'undefined'],
    answer: 1,
    time_limit: 60,
    points: 100,
  },
] as const;

export const CHALLENGES_BY_ID: ReadonlyMap<string, Challenge> = new Map(
  CHALLENGES.map((c) => [c.id, c])
);
