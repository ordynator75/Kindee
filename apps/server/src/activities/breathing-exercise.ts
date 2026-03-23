// ============================================================
// Breathing Exercise — calming, de-escalation activity
// ============================================================

import type {
  ActivityDefinition,
  ActivityParams,
  AvatarCommand,
  StepResult,
  SmoothedFrame,
} from '@kindee/shared';
import { BaseActivity, type ActivityState } from './base-activity.js';

const BREATHING_STEPS = [
  { text: 'Weź głęboki wdech razem ze mną... wdech...', phase: 'inhale', durationMs: 4000 },
  { text: 'Przytrzymaj...', phase: 'hold', durationMs: 2000 },
  { text: 'I teraz powoli wydech...', phase: 'exhale', durationMs: 5000 },
  { text: 'Super! Jeszcze raz. Wdech...', phase: 'inhale', durationMs: 4000 },
  { text: 'Trzymaj...', phase: 'hold', durationMs: 2000 },
  { text: 'Wydychaj powoli...', phase: 'exhale', durationMs: 5000 },
  { text: 'Świetnie ci idzie! Ostatni raz. Głęboki wdech...', phase: 'inhale', durationMs: 4000 },
  { text: 'Przytrzymaj...', phase: 'hold', durationMs: 2000 },
  { text: 'I wypuść powietrze...', phase: 'exhale', durationMs: 5000 },
  { text: 'Brawo! Jak się teraz czujesz?', phase: 'end', durationMs: 3000 },
];

export class BreathingExerciseActivity extends BaseActivity {
  definition: ActivityDefinition = {
    id: 'breathing-exercise',
    name: 'Oddychanie / Breathing Exercise',
    tags: ['calm', 'sensory'],
    ageRange: [3, 9],
    maxDurationMs: 3 * 60 * 1000,
    description: 'Guided breathing exercise for calming and de-escalation',
  };

  init(params: ActivityParams): ActivityState {
    return {
      stepIndex: 0,
      startedAt: Date.now(),
      lastStepAt: Date.now(),
      data: { cycles: 0 },
    };
  }

  step(state: ActivityState): { commands: AvatarCommand[]; nextState: ActivityState } {
    const step = BREATHING_STEPS[state.stepIndex % BREATHING_STEPS.length];

    const commands: AvatarCommand[] = [
      {
        type: 'compound',
        compound: [
          {
            type: 'speak',
            speak: { text: step.text, rate: 0.7, lang: 'pl-PL' },
            meta: { promptId: `breath-${state.stepIndex}`, isInterventional: false },
          },
          {
            type: 'animate',
            animate: { name: 'breathe', duration: step.durationMs },
          },
          {
            type: 'silence',
            silence: { durationMs: step.durationMs },
          },
        ],
      },
    ];

    return {
      commands,
      nextState: {
        ...state,
        stepIndex: state.stepIndex + 1,
        lastStepAt: Date.now(),
      },
    };
  }

  check(state: ActivityState, frame: SmoothedFrame): StepResult {
    if (state.stepIndex >= BREATHING_STEPS.length) {
      return 'complete';
    }
    // If child leaves, abort
    if (frame.video.presenceRatio25 < 0.3) {
      return 'abort';
    }
    return 'continue';
  }

  adapt(state: ActivityState, params: ActivityParams): ActivityState {
    return state; // breathing exercise doesn't adapt mid-flow
  }
}
