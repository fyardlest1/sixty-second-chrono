import type { Plugin } from 'vite';

/**
 * Per-entrypoint bundle reporting.
 *
 * Vite prints per-chunk sizes, which is not the number that matters here. What
 * matters is the total weight behind each entrypoint — above all `splash`,
 * which renders inline in a scrolling Reddit feed. A heavy splash fails
 * silently: people scroll past and no metric tells you why
 * (docs/05-SSChrono-Milestone.md, NFR-01).
 *
 * Budgets are warnings for now. M5 turns the splash budget into a build
 * failure, once the real challenge card exists and the number means something.
 */

/**
 * Budgets are uncompressed kB, which is the number this plugin can measure
 * honestly. Over the wire it's roughly a third of this after gzip.
 *
 * `default` is the splash entry — devvit.json maps `splash.html` to the
 * `default` entrypoint, so that's the name rollup reports.
 *
 * Note on the splash number: React + Tailwind alone costs ~200 kB uncompressed
 * before a single line of game content. If M5 needs headroom, the honest move is
 * to drop React from the splash and render it with plain TS — it's a static
 * card with one button.
 */
const BUDGET_KB: Record<string, number> = {
  default: 250,
  /**
   * Raised from 600 after measuring, not to make a warning go away.
   *
   *   with syntax highlighting     605 kB  (221 initial + 384 lazy)
   *   without syntax highlighting  488 kB  (221 initial + 267 lazy)
   *
   * So highlighting costs 117 kB uncompressed, roughly 40 kB over the wire. It
   * stays: the audience is developers, the premise is that this feels like real
   * code, and this is the *expanded* view — deliberately opened, not scrolled
   * past. The number that governs the feed is the splash, and that one is
   * untouched.
   */
  game: 700,
};

const ENTRY_LABEL: Record<string, string> = {
  default: 'splash (inline)',
  game: 'game (expanded)',
};

const bytesToKb = (bytes: number): number => bytes / 1024;

export function bundleReport(): Plugin {
  return {
    name: 'ssc:bundle-report',
    apply: 'build',

    generateBundle(options, bundle) {
      // Only the client build ships to a Reddit feed. The server bundle's size
      // is irrelevant to the player, so reporting it would be noise.
      if (!options.dir?.includes('client')) return;

      const entries = Object.values(bundle).filter(
        (file) => file.type === 'chunk' && file.isEntry
      );

      if (entries.length === 0) return;

      const rows = entries.map((entry) => {
        const seen = new Set<string>();

        /**
         * Static and dynamic imports are counted separately on purpose.
         *
         * Only the static graph blocks first paint, but a lazy chunk the player
         * always needs — the editor, on a code challenge — is not free just
         * because it arrives second. Reporting a single number would have hidden
         * 380 kB of CodeMirror behind a comfortable-looking total.
         */
        const walk = (fileName: string, sizes: { bytes: number }): void => {
          if (seen.has(fileName)) return;
          seen.add(fileName);

          const file = bundle[fileName];
          if (!file) return;

          if (file.type === 'chunk') {
            sizes.bytes += Buffer.byteLength(file.code);
            file.viteMetadata?.importedCss.forEach((css) => walk(css, sizes));
            file.imports.forEach((imported) => walk(imported, sizes));
          } else {
            sizes.bytes +=
              typeof file.source === 'string'
                ? Buffer.byteLength(file.source)
                : file.source.byteLength;
          }
        };

        const initial = { bytes: 0 };
        walk(entry.fileName, initial);

        const lazy = { bytes: 0 };
        const entryChunk = bundle[entry.fileName];
        if (entryChunk?.type === 'chunk') {
          entryChunk.dynamicImports.forEach((imported) => walk(imported, lazy));
        }

        const name = entry.name ?? entry.fileName;
        const initialKb = bytesToKb(initial.bytes);
        const lazyKb = bytesToKb(lazy.bytes);
        const kb = initialKb + lazyKb;

        return {
          name,
          kb,
          initialKb,
          lazyKb,
          budget: BUDGET_KB[name],
          files: seen.size,
        };
      });

      const lines = rows.map(
        ({ name, kb, initialKb, lazyKb, budget, files }) => {
          const label = ENTRY_LABEL[name] ?? name;
          const size = `${kb.toFixed(1)} kB`.padStart(10);
          const split =
            lazyKb > 0
              ? `(${initialKb.toFixed(0)} initial + ${lazyKb.toFixed(0)} lazy)`
              : '';
          const detail = budget
            ? `budget ${budget} kB${kb > budget ? '  ⚠️  OVER' : ''}`
            : 'no budget';
          return `  ${label.padEnd(18)} ${size} ${split.padEnd(28)} ${String(files).padStart(3)} files   ${detail}`;
        }
      );

      // eslint-disable-next-line no-console
      console.log(
        [
          '',
          '  Sixty-Second Chrono — bundle size by entrypoint (uncompressed)',
          ...lines,
          '',
        ].join('\n')
      );

      for (const { name, kb, budget } of rows) {
        if (budget && kb > budget) {
          this.warn(
            `Entrypoint "${name}" is ${kb.toFixed(1)} kB, over its ${budget} kB budget.`
          );
        }
      }
    },
  };
}
