// ============================================================
// Autonomy (A/WAZ) parameters
// ============================================================

import type { InterventionBudget, AutonomyLevel } from '../types/autonomy';

/** Budget presets per autonomy level */
export const BUDGET_PRESETS: Record<AutonomyLevel, InterventionBudget> = {
  0: {
    autonomyLevel: 0,
    maxPromptsPerMinute: 8,
    maxPromptsTotal90s: 12,
    maxStimulusIntensity: 0.9,
    minSilenceDuration: 1,
    maxContinuousLeadTime: 60,
    reinforcementLevel: 0.9,
  },
  1: {
    autonomyLevel: 1,
    maxPromptsPerMinute: 4,
    maxPromptsTotal90s: 6,
    maxStimulusIntensity: 0.7,
    minSilenceDuration: 3,
    maxContinuousLeadTime: 30,
    reinforcementLevel: 0.7,
  },
  2: {
    autonomyLevel: 2,
    maxPromptsPerMinute: 2,
    maxPromptsTotal90s: 3,
    maxStimulusIntensity: 0.5,
    minSilenceDuration: 5,
    maxContinuousLeadTime: 15,
    reinforcementLevel: 0.5,
  },
  3: {
    autonomyLevel: 3,
    maxPromptsPerMinute: 1,
    maxPromptsTotal90s: 1,
    maxStimulusIntensity: 0.3,
    minSilenceDuration: 10,
    maxContinuousLeadTime: 5,
    reinforcementLevel: 0.3,
  },
};

/** Autonomy level transition thresholds */
export const AUTONOMY_THRESHOLDS = {
  /** Zabawa+Flow ratio above this → consider promoting */
  promoteRatio: 0.7,
  /** Zabawa+Flow ratio below this → consider demoting */
  demoteRatio: 0.3,
  /** Minimum sessions at level before promotion */
  minSessionsForPromotion: 2,
  /** Evaluation window in seconds (within session) */
  evaluationWindowS: 10,
} as const;
