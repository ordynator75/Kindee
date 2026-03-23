// ============================================================
// Orchestrator — selects and runs activities through lifecycle
// INIT → STEP → CHECK → ADAPT/HANDOFF/ABORT
// ============================================================

import type {
  DPOutput,
  InterventionBudget,
  AvatarCommand,
  SmoothedFrame,
  OrchestratorPhase,
} from '@kindee/shared';
import { SESSION } from '@kindee/shared';
import { BaseActivity, type ActivityState } from '../activities/base-activity.js';
import { selectActivity } from '../activities/activity-registry.js';

export interface OrchestratorSnapshot {
  phase: OrchestratorPhase;
  activeActivityId: string | null;
  stepIndex: number;
  activityStartedAt: number | null;
}

export class Orchestrator {
  private phase: OrchestratorPhase = 'idle';
  private currentActivity: BaseActivity | null = null;
  private activityState: ActivityState | null = null;
  private lastDPOutput: DPOutput | null = null;
  private ageYears: number;
  private pendingCommands: AvatarCommand[] = [];
  private lastPromptTime: number = 0;

  constructor(ageYears: number) {
    this.ageYears = ageYears;
  }

  /** Main tick — called after DP computation */
  tick(
    dp: DPOutput,
    budget: InterventionBudget,
    frame: SmoothedFrame
  ): AvatarCommand[] {
    this.lastDPOutput = dp;
    const commands: AvatarCommand[] = [];
    const now = Date.now();

    // Respect minimum pause between prompts
    const timeSinceLastPrompt = (now - this.lastPromptTime) / 1000;
    if (timeSinceLastPrompt < dp.rules.minPauseBetweenPrompts) {
      return [];
    }

    switch (this.phase) {
      case 'idle':
        return this.handleIdle(dp, budget, frame);

      case 'init':
        return this.handleInit(dp);

      case 'step':
        return this.handleStep();

      case 'check':
        return this.handleCheck(dp, budget, frame);

      case 'adapt':
        return this.handleAdapt(dp);

      case 'handoff':
        return this.handleHandoff(dp, budget, frame);

      case 'abort':
        this.reset();
        return [];

      default:
        return [];
    }
  }

  private handleIdle(dp: DPOutput, budget: InterventionBudget, frame: SmoothedFrame): AvatarCommand[] {
    if (dp.direction === 'hands_off' || dp.rules.blockNewActivity) {
      return [];
    }

    const activity = selectActivity(
      dp.direction,
      this.ageYears,
      this.currentActivity?.definition.id
    );

    if (!activity) return [];

    this.currentActivity = activity;
    this.phase = 'init';
    return this.handleInit(dp);
  }

  private handleInit(dp: DPOutput): AvatarCommand[] {
    if (!this.currentActivity) {
      this.phase = 'idle';
      return [];
    }

    this.activityState = this.currentActivity.init({
      ageGroup: this.getAgeGroup(),
      autonomyLevel: this.lastDPOutput?.style.withdrawal ?? 0,
      style: dp.style,
      direction: dp.direction,
    });

    this.phase = 'step';
    return this.handleStep();
  }

  private handleStep(): AvatarCommand[] {
    if (!this.currentActivity || !this.activityState) {
      this.phase = 'idle';
      return [];
    }

    const { commands, nextState } = this.currentActivity.step(this.activityState);
    this.activityState = nextState;
    this.phase = 'check';
    this.lastPromptTime = Date.now();

    return commands;
  }

  private handleCheck(dp: DPOutput, budget: InterventionBudget, frame: SmoothedFrame): AvatarCommand[] {
    if (!this.currentActivity || !this.activityState) {
      this.phase = 'idle';
      return [];
    }

    // Check activity duration limit
    const elapsed = Date.now() - this.activityState.startedAt;
    if (elapsed > SESSION.MAX_ACTIVITY_DURATION_MS) {
      this.phase = 'abort';
      return [];
    }

    const result = this.currentActivity.check(this.activityState, frame);

    switch (result) {
      case 'continue':
        this.phase = 'step';
        return [];

      case 'adapt':
        this.phase = 'adapt';
        return this.handleAdapt(dp);

      case 'complete':
        this.reset();
        return [{
          type: 'animate',
          animate: { name: 'celebrate', duration: 2000 },
        }];

      case 'abort':
        this.reset();
        return [];
    }
  }

  private handleAdapt(dp: DPOutput): AvatarCommand[] {
    if (!this.currentActivity || !this.activityState) {
      this.phase = 'idle';
      return [];
    }

    this.activityState = this.currentActivity.adapt(this.activityState, {
      ageGroup: this.getAgeGroup(),
      autonomyLevel: dp.style.withdrawal,
      style: dp.style,
      direction: dp.direction,
    });

    this.phase = 'step';
    return this.handleStep();
  }

  private handleHandoff(dp: DPOutput, budget: InterventionBudget, frame: SmoothedFrame): AvatarCommand[] {
    this.reset();
    return this.handleIdle(dp, budget, frame);
  }

  reset(): void {
    this.currentActivity = null;
    this.activityState = null;
    this.phase = 'idle';
  }

  getSnapshot(): OrchestratorSnapshot {
    return {
      phase: this.phase,
      activeActivityId: this.currentActivity?.definition.id ?? null,
      stepIndex: this.activityState?.stepIndex ?? 0,
      activityStartedAt: this.activityState?.startedAt ?? null,
    };
  }

  private getAgeGroup(): '3-4' | '5-6' | '7-9' {
    if (this.ageYears <= 4) return '3-4';
    if (this.ageYears <= 6) return '5-6';
    return '7-9';
  }
}
