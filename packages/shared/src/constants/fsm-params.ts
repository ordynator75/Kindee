// ============================================================
// FSM parameters — thresholds, dwell times, hysteresis
// ============================================================

import type { HysteresisThreshold, StateTransitionConfig } from '../types/fsm';

/** Time windows (seconds) */
export const WINDOW = {
  SHORT: 8,
  MID: 25,
  LONG: 90,
} as const;

/** Tick rate */
export const TICK_INTERVAL_MS = 250; // 4 Hz

/** Hysteresis thresholds for key signals */
export const HYSTERESIS = {
  motion: {
    highActivation: { enterHigh: 0.75, exitLow: 0.55 } satisfies HysteresisThreshold,
    flow: { enterHigh: 0.3, exitLow: 0.15 } satisfies HysteresisThreshold,
  },
  audio: {
    loudness: { enterHigh: 0.7, exitLow: 0.5 } satisfies HysteresisThreshold,
    silence: { enterHigh: 0.7, exitLow: 0.45 } satisfies HysteresisThreshold,
  },
  responsiveness: {
    latency: { enterHigh: 6.0, exitLow: 3.0 } satisfies HysteresisThreshold,
  },
} as const;

/** State transition configs */
export const STATE_CONFIG: Record<string, StateTransitionConfig> = {
  zabawa: {
    enterDwellMs: 0,
    exitDwellMs: 2000,
    priority: 3,
    cooldownMs: 0,
  },
  flow: {
    enterDwellMs: 15000,    // must be in zabawa 15s before flow
    exitDwellMs: 5000,
    priority: 4,
    cooldownMs: 10000,
  },
  high_activation: {
    enterDwellMs: 1000,
    exitDwellMs: 3000,
    priority: 2,
    cooldownMs: 5000,
  },
  disorganization: {
    enterDwellMs: 500,
    exitDwellMs: 4000,
    priority: 1,            // highest priority
    cooldownMs: 8000,
  },
  low_responsiveness: {
    enterDwellMs: 3000,
    exitDwellMs: 2000,
    priority: 1,
    cooldownMs: 5000,
  },
};

/** Confidence thresholds */
export const CONFIDENCE = {
  /** Below this, treat channel as unreliable */
  MIN_USABLE: 0.3,
  /** Below this, use conservative mode */
  CONSERVATIVE_THRESHOLD: 0.5,
} as const;

/** Session limits */
export const SESSION = {
  MAX_DURATION_MS: 30 * 60 * 1000,   // 30 minutes
  INACTIVITY_TIMEOUT_MS: 3 * 60 * 1000, // 3 minutes no presence
  MAX_ACTIVITY_DURATION_MS: 5 * 60 * 1000, // 5 minutes per activity
} as const;
