// ============================================================
// Autonomy (A/WAZ) — Long-term autonomy tracker
// ============================================================

/** Autonomy levels A0-A3 */
export type AutonomyLevel = 0 | 1 | 2 | 3;

/** Intervention budget derived from autonomy level */
export interface InterventionBudget {
  autonomyLevel: AutonomyLevel;

  // Rate limits
  maxPromptsPerMinute: number;
  maxPromptsTotal90s: number;

  // Intensity limits
  maxStimulusIntensity: number;   // [0-1]
  minSilenceDuration: number;     // seconds of silence to respect
  maxContinuousLeadTime: number;  // max seconds of continuous leading

  // Style constraints
  reinforcementLevel: number;     // [0-1] how much praise/encouragement
}

/** Autonomy tracker state (persisted across sessions) */
export interface AutonomyState {
  currentLevel: AutonomyLevel;
  sessionsAtLevel: number;
  lastSessionZabawaRatio: number;   // time in Zabawa+Flow / total
  lastSessionInterventionCount: number;
  trendDirection: 'improving' | 'stable' | 'declining';
}
