// ============================================================
// Base Activity — abstract interface for all activities
// ============================================================

import type {
  ActivityDefinition,
  ActivityParams,
  AvatarCommand,
  StepResult,
  SmoothedFrame,
} from '@kindee/shared';

export interface ActivityState {
  stepIndex: number;
  startedAt: number;
  lastStepAt: number;
  data: Record<string, unknown>;
}

export abstract class BaseActivity {
  abstract definition: ActivityDefinition;

  abstract init(params: ActivityParams): ActivityState;
  abstract step(state: ActivityState): { commands: AvatarCommand[]; nextState: ActivityState };
  abstract check(state: ActivityState, frame: SmoothedFrame): StepResult;
  abstract adapt(state: ActivityState, params: ActivityParams): ActivityState;
}
