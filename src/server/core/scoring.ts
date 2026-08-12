/**
 * The server does not own a scoring formula — it uses the shared one.
 *
 * This re-export exists so that server code never reaches past `core/` for
 * scoring, while guaranteeing there is exactly one implementation
 * (docs/04-SSChrono-PRD.md · D10).
 */
export { computePoints, DIFFICULTY_MULTIPLIER } from '../../shared/scoring';
