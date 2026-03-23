// ============================================================
// Free Dance — energizing, movement-based activity
// ============================================================

import type {
  ActivityDefinition,
  ActivityParams,
  AvatarCommand,
  StepResult,
  SmoothedFrame,
} from '@kindee/shared';
import { BaseActivity, type ActivityState } from './base-activity.js';

const DANCE_PROMPTS = [
  { text: 'Zatańczymy razem! Ruszaj się jak ja!', animation: 'dance' as const },
  { text: 'A teraz skacz wysoko!', animation: 'dance' as const },
  { text: 'Kręć się w kółko!', animation: 'dance' as const },
  { text: 'Machaj rękami jak ptak!', animation: 'wave' as const },
  { text: 'Teraz powoli... jak w zwolnionym tempie...', animation: 'breathe' as const },
  { text: 'A teraz szybko szybko!', animation: 'dance' as const },
  { text: 'Zamarznij! Nie ruszaj się!', animation: 'idle' as const },
  { text: 'I tańczymy dalej!', animation: 'celebrate' as const },
];

export class FreeDanceActivity extends BaseActivity {
  definition: ActivityDefinition = {
    id: 'free-dance',
    name: 'Taniec / Free Dance',
    tags: ['energize', 'sensory', 'creative'],
    ageRange: [3, 7],
    maxDurationMs: 4 * 60 * 1000,
    description: 'Free-form dance with avatar leading movements',
  };

  init(params: ActivityParams): ActivityState {
    return {
      stepIndex: 0,
      startedAt: Date.now(),
      lastStepAt: Date.now(),
      data: {
        freezeMode: false,
        movementDetected: false,
      },
    };
  }

  step(state: ActivityState): { commands: AvatarCommand[]; nextState: ActivityState } {
    const prompt = DANCE_PROMPTS[state.stepIndex % DANCE_PROMPTS.length];
    const isFreezeStep = prompt.text.includes('Zamarznij');

    const commands: AvatarCommand[] = [
      {
        type: 'compound',
        compound: [
          {
            type: 'speak',
            speak: { text: prompt.text, rate: 1.0, lang: 'pl-PL' },
            meta: { promptId: `dance-${state.stepIndex}`, isInterventional: false },
          },
          {
            type: 'animate',
            animate: { name: prompt.animation, duration: 3000 },
          },
          {
            type: 'silence',
            silence: { durationMs: isFreezeStep ? 3000 : 5000 },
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
        data: {
          ...state.data,
          freezeMode: isFreezeStep,
          movementDetected: false,
        },
      },
    };
  }

  check(state: ActivityState, frame: SmoothedFrame): StepResult {
    if (state.stepIndex >= DANCE_PROMPTS.length) {
      return 'complete';
    }

    // Child leaving
    if (frame.video.presenceRatio25 < 0.3) {
      return 'abort';
    }

    // Wait for step to play out
    const elapsed = Date.now() - state.lastStepAt;
    if (elapsed < 4000) {
      return 'continue';
    }

    return 'continue';
  }

  adapt(state: ActivityState, params: ActivityParams): ActivityState {
    return state;
  }
}
