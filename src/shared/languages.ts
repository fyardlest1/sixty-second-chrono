import type { CodingLanguage } from './challenge';

/**
 * Coding languages as data, not as components (docs/01-game-specs.md §7).
 *
 * Adding a language is an edit to this array — no UI change. `executable` is
 * the honest part: a language with `executable: false` has no runtime on
 * Devvit, so it can only ever carry non-execution challenge types.
 *
 * Safe to ship to the client: there are no secrets here.
 */
export const CODING_LANGUAGES: readonly CodingLanguage[] = [
  {
    id: 'javascript',
    name: 'JavaScript',
    available: true,
    executable: true,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    available: false,
    executable: true,
  },
  {
    id: 'python',
    name: 'Python',
    available: false,
    executable: false,
  },
  {
    id: 'csharp',
    name: 'C#',
    available: false,
    executable: false,
  },
  {
    id: 'java',
    name: 'Java',
    available: false,
    executable: false,
  },
] as const;

export const PLAYABLE_LANGUAGES = CODING_LANGUAGES.filter((l) => l.available);
