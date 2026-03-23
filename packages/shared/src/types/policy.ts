// ============================================================
// Decision Policy (DP) — direction + style + constraints
// ============================================================

/** High-level direction the system should take */
export type Direction =
  | 'maintain'        // sustain current play
  | 'de_escalate'     // calm down
  | 're_structure'    // provide frame/order
  | 're_enter'        // safely re-engage
  | 'hands_off';      // withdraw, let child lead

/** Goal for the orchestrator */
export type Goal =
  | 'sustain_play'
  | 'sustain_flow'
  | 'return_to_play'
  | 're_engage'
  | 'provide_structure'
  | 'wait_for_self_regulation'
  | 'protect_flow';

/** Communication style profile */
export interface StyleProfile {
  structure: number;     // [0-1] how structured vs free
  warmth: number;        // [0-1] enthusiasm / encouragement level
  pace: number;          // [0-1] 0=slow, 1=fast
  verbosity: number;     // [0-1] 0=minimal, 1=verbose
  withdrawal: number;    // [0-1] 0=active, 1=withdrawn/silent
}

/** Decision Policy output */
export interface DPOutput {
  direction: Direction;
  goal: Goal;
  style: StyleProfile;
  rules: DPRules;
}

/** Constraints / rules from DP */
export interface DPRules {
  maxIntensity: number;         // [0-1]
  allowLoudSounds: boolean;
  allowRapidTransitions: boolean;
  preferSimplePrompts: boolean;
  minPauseBetweenPrompts: number; // seconds
  blockNewActivity: boolean;      // true during cooldown
}
