// ============================================================
// Decision Policy (DP) — maps (FSM state, budget) → direction + style + rules
// ============================================================

import type {
  FSMSnapshot,
  InterventionBudget,
  DPOutput,
  AutonomyLevel,
} from '@kindee/shared';
import { CONFIDENCE } from '@kindee/shared';
import { lookupPolicy } from './policy-rules.js';

export function computeDecisionPolicy(
  fsm: FSMSnapshot,
  budget: InterventionBudget,
  sensorConfidence: { audio: number; video: number }
): DPOutput {
  const base = lookupPolicy(fsm.state, budget.autonomyLevel as AutonomyLevel);

  // Apply budget constraints on top of policy rules
  const rules = { ...base.rules };
  rules.maxIntensity = Math.min(rules.maxIntensity, budget.maxStimulusIntensity);
  rules.minPauseBetweenPrompts = Math.max(
    rules.minPauseBetweenPrompts,
    budget.minSilenceDuration
  );

  // If confidence is low, be conservative
  const avgConfidence = (sensorConfidence.audio + sensorConfidence.video) / 2;
  if (avgConfidence < CONFIDENCE.CONSERVATIVE_THRESHOLD) {
    rules.maxIntensity *= 0.7;
    rules.allowRapidTransitions = false;
    rules.preferSimplePrompts = true;
    rules.minPauseBetweenPrompts = Math.max(rules.minPauseBetweenPrompts, 6);
  }

  // Style adjustments based on budget
  const style = { ...base.style };
  style.withdrawal = Math.max(style.withdrawal, 1 - budget.reinforcementLevel);

  return {
    direction: base.direction,
    goal: base.goal,
    style,
    rules,
  };
}
