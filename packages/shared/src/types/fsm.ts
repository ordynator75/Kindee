// ============================================================
// FSM — 5-state Short-term State Machine
// ============================================================

/** The 5 FSM states */
export type FSMState =
  | 'zabawa'              // Play (baseline)
  | 'flow'                // Deep engagement, minimal intervention needed
  | 'high_activation'     // High energy without chaos
  | 'disorganization'     // CHAOS or CONFLICT
  | 'low_responsiveness'; // NO_START / FATIGUE / RESISTANCE

/** Reason codes for low_responsiveness */
export type LowResponsivenessReason = 'no_start' | 'fatigue' | 'resistance';

/** Reason codes for disorganization */
export type DisorganizationReason = 'chaos' | 'conflict';

/** FSM snapshot emitted each tick */
export interface FSMSnapshot {
  state: FSMState;
  previousState: FSMState;
  stateEnteredAt: number;        // timestamp ms
  dwellTime: number;             // ms in current state
  confidence: number;            // [0-1] how sure we are about this state
  reasonCode?: LowResponsivenessReason | DisorganizationReason;
  transitionBlocked: boolean;    // true if dwell-time not met
}

/** Hysteresis thresholds for a signal */
export interface HysteresisThreshold {
  enterHigh: number;  // must exceed to trigger
  exitLow: number;    // must drop below to release
}

/** Per-state transition configuration */
export interface StateTransitionConfig {
  enterDwellMs: number;   // minimum time in previous state before this transition
  exitDwellMs: number;    // minimum time in this state before leaving
  priority: number;       // lower = higher priority (for conflict resolution)
  cooldownMs: number;     // minimum time before re-entering this state
}
