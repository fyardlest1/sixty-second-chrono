import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DEFAULT_LANG } from '../shared/lang';
import { t } from './i18n';

/**
 * Inline feed view. This is the welcome screen (docs/01-game-specs.md §4).
 *
 * KEEP IT TINY. It renders in a scrolling feed, and a heavy splash fails
 * silently — people just scroll past. Never import the editor, the worker, or
 * anything challenge-related here. M5 turns this into the real challenge card.
 */
export const Splash = () => {
  const lang = DEFAULT_LANG;

  return (
    <div className="flex flex-col justify-center items-center min-h-screen gap-5 px-6 bg-white dark:bg-gray-900">
      <div className="flex flex-col items-center gap-1">
        <p className="text-[0.7rem] font-semibold tracking-[0.2em] uppercase text-[#d93900] dark:text-orange-500">
          {t(lang, 'brand.forge')}
        </p>
        <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-white">
          {t(lang, 'app.title')}
        </h1>
        <p className="text-sm tracking-wide text-gray-500 dark:text-gray-400">
          {t(lang, 'app.tagline')}
        </p>
      </div>

      <p className="text-base font-medium text-center text-gray-700 dark:text-gray-200">
        {t(lang, 'app.pitch')}
      </p>

      <button
        className="flex items-center justify-center bg-[#d93900] dark:bg-orange-600 text-white h-11 px-8 rounded-full cursor-pointer font-semibold transition-colors hover:bg-[#c23300] dark:hover:bg-orange-700"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        {t(lang, 'splash.cta')}
      </button>

      <p className="text-xs text-gray-400 dark:text-gray-500">
        {t(lang, 'splash.placeholder')}
      </p>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
