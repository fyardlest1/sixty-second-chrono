/**
 * Interface language for the player.
 *
 * Stored server-side in Redis keyed by Reddit username — never in localStorage,
 * which is not dependable inside an iframe on reddit.com.
 * See docs/04-SSChrono-PRD.md · A2.
 */
export type Lang = 'en' | 'fr';

export const LANGS: readonly Lang[] = ['en', 'fr'] as const;

export const DEFAULT_LANG: Lang = 'en';

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'fr';
}
