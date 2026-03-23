// ============================================================
// A/WAZ — Autonomy tracker with Intervention Budget
// ============================================================

import type {
  AutonomyLevel,
  AutonomyState,
  InterventionBudget,
  FSMSnapshot,
} from '@kindee/shared';
import { BUDGET_PRESETS, AUTONOMY_THRESHOLDS } from '@kindee/shared';

export class AutonomyTracker {
  private state: AutonomyState;
  private sessionStart: number = 0;
  private zabawaTime: number = 0;
  private totalTime: number = 0;
  private interventionCount: number = 0;
  private lastEvaluation: number = 0;

  constructor(initialState?: Partial<AutonomyState>) {
    this.state = {
      currentLevel: 1,
      sessionsAtLevel: 0,
      lastSessionZabawaRatio: 0,
      lastSessionInterventionCount: 0,
      trendDirection: 'stable',
      ...initialState,
    };
  }

  startSession(): void {
    this.sessionStart = Date.now();
    this.zabawaTime = 0;
    this.totalTime = 0;
    this.interventionCount = 0;
    this.lastEvaluation = Date.now();
  }

  /** Called every evaluation window (~10s) with current FSM state */
  update(fsm: FSMSnapshot, now: number = Date.now()): void {
    const elapsed = now - this.lastEvaluation;
    this.lastEvaluation = now;
    this.totalTime += elapsed;

    if (fsm.state === 'zabawa' || fsm.state === 'flow') {
      this.zabawaTime += elapsed;
    }
  }

  recordIntervention(): void {
    this.interventionCount++;
  }

  /** Get current intervention budget */
  getBudget(): InterventionBudget {
    return { ...BUDGET_PRESETS[this.state.currentLevel] };
  }

  /** End-of-session evaluation — adjusts autonomy level */
  endSession(): AutonomyState {
    const ratio = this.totalTime > 0 ? this.zabawaTime / this.totalTime : 0;
    this.state.lastSessionZabawaRatio = ratio;
    this.state.lastSessionInterventionCount = this.interventionCount;
    this.state.sessionsAtLevel++;

    // Evaluate trend
    if (ratio >= AUTONOMY_THRESHOLDS.promoteRatio) {
      this.state.trendDirection = 'improving';
    } else if (ratio <= AUTONOMY_THRESHOLDS.demoteRatio) {
      this.state.trendDirection = 'declining';
    } else {
      this.state.trendDirection = 'stable';
    }

    // Promote / demote
    if (
      this.state.trendDirection === 'improving' &&
      this.state.sessionsAtLevel >= AUTONOMY_THRESHOLDS.minSessionsForPromotion &&
      this.state.currentLevel < 3
    ) {
      this.state.currentLevel = (this.state.currentLevel + 1) as AutonomyLevel;
      this.state.sessionsAtLevel = 0;
    } else if (
      this.state.trendDirection === 'declining' &&
      this.state.currentLevel > 0
    ) {
      this.state.currentLevel = (this.state.currentLevel - 1) as AutonomyLevel;
      this.state.sessionsAtLevel = 0;
    }

    return { ...this.state };
  }

  getState(): AutonomyState {
    return { ...this.state };
  }

  getZabawaRatio(): number {
    return this.totalTime > 0 ? this.zabawaTime / this.totalTime : 0;
  }
}
