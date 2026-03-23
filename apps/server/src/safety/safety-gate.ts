// ============================================================
// Policy & Safety — hard limits and gating over actions
// ============================================================

import type { AvatarCommand, InterventionBudget, SmoothedFrame } from '@kindee/shared';
import { SESSION, CONFIDENCE } from '@kindee/shared';

export interface SafetyContext {
  sessionStartedAt: number;
  lastPresenceAt: number;
  promptCountLast90s: number;
  budget: InterventionBudget;
  sensorConfidence: { audio: number; video: number };
}

export type SafetyVerdict = 'pass' | 'modify' | 'veto' | 'terminate';

export interface SafetyResult {
  verdict: SafetyVerdict;
  command: AvatarCommand | null;
  reason?: string;
}

export function evaluateSafety(
  command: AvatarCommand,
  ctx: SafetyContext,
  frame: SmoothedFrame
): SafetyResult {
  const now = Date.now();

  // --- Hard limit: session duration ---
  if (now - ctx.sessionStartedAt > SESSION.MAX_DURATION_MS) {
    return {
      verdict: 'terminate',
      command: {
        type: 'speak',
        speak: { text: 'Czas na przerwę! To była świetna zabawa!', lang: 'pl-PL' },
        meta: { promptId: 'safety-timeout', isInterventional: true },
      },
      reason: 'session_duration_exceeded',
    };
  }

  // --- Hard limit: inactivity (no presence) ---
  if (now - ctx.lastPresenceAt > SESSION.INACTIVITY_TIMEOUT_MS) {
    return {
      verdict: 'terminate',
      command: {
        type: 'speak',
        speak: { text: 'Hej, chyba gdzieś poszedłeś. Poczekam tutaj!', lang: 'pl-PL' },
        meta: { promptId: 'safety-inactivity', isInterventional: true },
      },
      reason: 'inactivity_timeout',
    };
  }

  // --- Rate limit: too many prompts ---
  if (ctx.promptCountLast90s >= ctx.budget.maxPromptsTotal90s) {
    return {
      verdict: 'veto',
      command: null,
      reason: 'prompt_rate_exceeded',
    };
  }

  // --- Low confidence: block escalations ---
  const avgConf = (ctx.sensorConfidence.audio + ctx.sensorConfidence.video) / 2;
  if (avgConf < CONFIDENCE.CONSERVATIVE_THRESHOLD) {
    // Only allow calm/simple commands
    if (command.type === 'sound') {
      return {
        verdict: 'veto',
        command: null,
        reason: 'low_confidence_no_sounds',
      };
    }
  }

  // --- Volume safety ---
  if (command.sound && command.sound.volume !== undefined && command.sound.volume > 0.7) {
    return {
      verdict: 'modify',
      command: { ...command, sound: { ...command.sound, volume: 0.7 } },
      reason: 'volume_capped',
    };
  }

  return { verdict: 'pass', command };
}
