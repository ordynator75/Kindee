// ============================================================
// Activity Library types
// ============================================================

/** Activity tags for matching with DP direction */
export type ActivityTag = 'calm' | 'energize' | 'structured' | 'creative' | 'sensory' | 'social';

/** Age group */
export type AgeGroup = '3-4' | '5-6' | '7-9';

/** Activity step result */
export type StepResult = 'continue' | 'adapt' | 'complete' | 'abort';

/** Orchestrator lifecycle phase */
export type OrchestratorPhase = 'idle' | 'init' | 'step' | 'check' | 'adapt' | 'handoff' | 'abort';

/** Parameters passed to activity on init */
export interface ActivityParams {
  ageGroup: AgeGroup;
  autonomyLevel: number;
  style: import('./policy').StyleProfile;
  direction: import('./policy').Direction;
}

/** Avatar command — what the avatar should do */
export interface AvatarCommand {
  type: 'speak' | 'animate' | 'sound' | 'silence' | 'compound';
  speak?: {
    text: string;
    rate?: number;     // speech rate multiplier
    pitch?: number;    // pitch multiplier
    lang?: string;
  };
  animate?: {
    name: AnimationType;
    duration?: number; // ms
  };
  sound?: {
    url: string;
    volume?: number;
  };
  silence?: {
    durationMs: number;
  };
  compound?: AvatarCommand[];  // multiple commands in sequence
  meta?: {
    promptId: string;
    isInterventional: boolean;
  };
}

export type AnimationType =
  | 'idle'
  | 'wave'
  | 'nod'
  | 'dance'
  | 'breathe'
  | 'point'
  | 'clap'
  | 'think'
  | 'celebrate'
  | 'listen'
  | 'encourage';

/** Activity definition (implemented by each activity) */
export interface ActivityDefinition {
  id: string;
  name: string;
  tags: ActivityTag[];
  ageRange: [number, number];
  maxDurationMs: number;
  description: string;
}

/** Runtime state of an activity instance */
export interface ActivityInstance {
  definitionId: string;
  phase: OrchestratorPhase;
  stepIndex: number;
  startedAt: number;
  lastStepAt: number;
  internalState: Record<string, unknown>;
}
