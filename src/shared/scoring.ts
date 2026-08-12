import type { Difficulty } from './challenge';

/**
 * THE canonical scoring formula — docs/01-game-specs.md §12.
 *
 * This file is the single implementation. The client uses it to render a score
 * instantly while the server response is in flight; the server's value is
 * authoritative. Two implementations would drift, and a drifting leaderboard is
 * worthless (docs/04-SSChrono-PRD.md · D10).
 */

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1,
  medium: 1.5,
  hard: 2,
  expert: 3,
};

/**
 * points = round((base_points + remaining_seconds × 5) × difficulty_multiplier)
 *
 * Worked examples from §12:
 *   computePoints(100, 42,   'easy')   → 310
 *   computePoints(100, 42,   'medium') → 465
 *   computePoints(100, 25.2, 'easy')   → 226
 *   computePoints(100, 40.4, 'expert') → 906
 */
export function computePoints(
  basePoints: number,
  remainingSeconds: number,
  difficulty: Difficulty
): number {
  const remaining = Math.max(0, remainingSeconds);
  return Math.round(
    (basePoints + remaining * 5) * DIFFICULTY_MULTIPLIER[difficulty]
  );
}
