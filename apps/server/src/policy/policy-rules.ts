// ============================================================
// Policy Rules — declarative lookup table for DP
// ============================================================

import type {
  FSMState,
  Direction,
  Goal,
  StyleProfile,
  DPRules,
  AutonomyLevel,
} from '@kindee/shared';

interface PolicyEntry {
  direction: Direction;
  goal: Goal;
  style: StyleProfile;
  rules: DPRules;
}

const DEFAULT_RULES: DPRules = {
  maxIntensity: 0.7,
  allowLoudSounds: true,
  allowRapidTransitions: true,
  preferSimplePrompts: false,
  minPauseBetweenPrompts: 3,
  blockNewActivity: false,
};

/** Policy lookup: (FSMState, AutonomyLevel range) → PolicyEntry */
const POLICY_TABLE: Array<{
  state: FSMState;
  autonomyMin: AutonomyLevel;
  autonomyMax: AutonomyLevel;
  entry: PolicyEntry;
}> = [
  // Zabawa — maintain play
  {
    state: 'zabawa',
    autonomyMin: 0,
    autonomyMax: 3,
    entry: {
      direction: 'maintain',
      goal: 'sustain_play',
      style: { structure: 0.4, warmth: 0.7, pace: 0.5, verbosity: 0.5, withdrawal: 0.2 },
      rules: { ...DEFAULT_RULES },
    },
  },
  // Flow — protect, hands off
  {
    state: 'flow',
    autonomyMin: 0,
    autonomyMax: 3,
    entry: {
      direction: 'hands_off',
      goal: 'protect_flow',
      style: { structure: 0.1, warmth: 0.3, pace: 0.3, verbosity: 0.1, withdrawal: 0.9 },
      rules: {
        ...DEFAULT_RULES,
        maxIntensity: 0.2,
        allowLoudSounds: false,
        allowRapidTransitions: false,
        minPauseBetweenPrompts: 15,
        blockNewActivity: true,
      },
    },
  },
  // High Activation — de-escalate, calm
  {
    state: 'high_activation',
    autonomyMin: 0,
    autonomyMax: 3,
    entry: {
      direction: 'de_escalate',
      goal: 'return_to_play',
      style: { structure: 0.6, warmth: 0.5, pace: 0.3, verbosity: 0.3, withdrawal: 0.3 },
      rules: {
        ...DEFAULT_RULES,
        maxIntensity: 0.4,
        allowLoudSounds: false,
        allowRapidTransitions: false,
        preferSimplePrompts: true,
        minPauseBetweenPrompts: 5,
      },
    },
  },
  // Disorganization — provide structure
  {
    state: 'disorganization',
    autonomyMin: 0,
    autonomyMax: 3,
    entry: {
      direction: 're_structure',
      goal: 'provide_structure',
      style: { structure: 0.9, warmth: 0.4, pace: 0.2, verbosity: 0.4, withdrawal: 0.1 },
      rules: {
        ...DEFAULT_RULES,
        maxIntensity: 0.5,
        allowLoudSounds: false,
        allowRapidTransitions: false,
        preferSimplePrompts: true,
        minPauseBetweenPrompts: 4,
      },
    },
  },
  // Low Responsiveness — re-engage (low autonomy)
  {
    state: 'low_responsiveness',
    autonomyMin: 0,
    autonomyMax: 1,
    entry: {
      direction: 're_enter',
      goal: 're_engage',
      style: { structure: 0.5, warmth: 0.8, pace: 0.4, verbosity: 0.6, withdrawal: 0.1 },
      rules: {
        ...DEFAULT_RULES,
        maxIntensity: 0.6,
        preferSimplePrompts: true,
        minPauseBetweenPrompts: 4,
      },
    },
  },
  // Low Responsiveness — wait (high autonomy)
  {
    state: 'low_responsiveness',
    autonomyMin: 2,
    autonomyMax: 3,
    entry: {
      direction: 'hands_off',
      goal: 'wait_for_self_regulation',
      style: { structure: 0.2, warmth: 0.4, pace: 0.2, verbosity: 0.2, withdrawal: 0.7 },
      rules: {
        ...DEFAULT_RULES,
        maxIntensity: 0.3,
        preferSimplePrompts: true,
        minPauseBetweenPrompts: 10,
        blockNewActivity: true,
      },
    },
  },
];

export function lookupPolicy(state: FSMState, autonomyLevel: AutonomyLevel): PolicyEntry {
  const match = POLICY_TABLE.find(
    (e) =>
      e.state === state &&
      autonomyLevel >= e.autonomyMin &&
      autonomyLevel <= e.autonomyMax
  );

  if (!match) {
    // Fallback: maintain play
    return POLICY_TABLE[0].entry;
  }

  return match.entry;
}
