import type { Lang } from '../../shared/lang';
import { en, type Dictionary, type StringKey } from './en';
import { fr } from './fr';

const DICTIONARIES: Record<Lang, Dictionary> = { en, fr };

export type { StringKey };

/**
 * Translate a key, with optional `{placeholder}` interpolation.
 *
 *   t('en', 'game.greeting', { username: 'fyardlest' })  → 'Hey fyardlest'
 */
export function t(
  lang: Lang,
  key: StringKey,
  params?: Record<string, string | number>
): string {
  const template = DICTIONARIES[lang][key];
  if (!params) return template;

  return Object.entries(params).reduce(
    (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
    template
  );
}
