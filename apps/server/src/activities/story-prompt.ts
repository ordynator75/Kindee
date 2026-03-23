// ============================================================
// Story Prompt — creative, open-ended storytelling activity
// ============================================================

import type {
  ActivityDefinition,
  ActivityParams,
  AvatarCommand,
  StepResult,
  SmoothedFrame,
} from '@kindee/shared';
import { BaseActivity, type ActivityState } from './base-activity.js';

const STORY_STARTERS = [
  'Pewnego dnia mały kotek znalazł magiczną skrzynię. Co było w środku?',
  'W lesie mieszkał smok, który bał się ognia. Jak myślisz, co robił zamiast ziać ogniem?',
  'Na plaży pojawił się statek piratów! Ale piraci szukali czegoś dziwnego... czego?',
  'Wyobraź sobie, że potrafisz latać. Dokąd byś poleciał?',
  'W twoim pokoju otworzyło się małe drzwi, których wcześniej nie było. Co jest za nimi?',
];

const CONTINUATIONS = [
  'O, to ciekawe! A co było potem?',
  'Wow! A kto jeszcze tam był?',
  'Super pomysł! Co zrobiłbyś dalej?',
  'Hm, a jak myślisz, co się stało później?',
  'To brzmi jak przygoda! Opowiedz mi więcej!',
];

const ENCOURAGEMENTS = [
  'Hmm, pomyślmy razem...',
  'Może coś magicznego?',
  'A może ktoś tam przyszedł?',
];

export class StoryPromptActivity extends BaseActivity {
  definition: ActivityDefinition = {
    id: 'story-prompt',
    name: 'Opowieść / Story Prompt',
    tags: ['creative', 'calm'],
    ageRange: [4, 9],
    maxDurationMs: 5 * 60 * 1000,
    description: 'Collaborative storytelling with open-ended prompts',
  };

  init(params: ActivityParams): ActivityState {
    const starterIdx = Math.floor(Math.random() * STORY_STARTERS.length);
    return {
      stepIndex: 0,
      startedAt: Date.now(),
      lastStepAt: Date.now(),
      data: {
        starterIdx,
        waitingForResponse: false,
        silenceCount: 0,
        totalExchanges: 0,
      },
    };
  }

  step(state: ActivityState): { commands: AvatarCommand[]; nextState: ActivityState } {
    let text: string;

    if (state.stepIndex === 0) {
      // Opening
      text = STORY_STARTERS[state.data.starterIdx as number];
    } else if (state.data.waitingForResponse && (state.data.silenceCount as number) > 0) {
      // Encouragement after silence
      text = ENCOURAGEMENTS[state.stepIndex % ENCOURAGEMENTS.length];
    } else {
      // Continue the story
      text = CONTINUATIONS[state.stepIndex % CONTINUATIONS.length];
    }

    const commands: AvatarCommand[] = [
      {
        type: 'compound',
        compound: [
          {
            type: 'animate',
            animate: { name: state.stepIndex === 0 ? 'think' : 'listen', duration: 1500 },
          },
          {
            type: 'speak',
            speak: { text, rate: 0.85, lang: 'pl-PL' },
            meta: { promptId: `story-${state.stepIndex}`, isInterventional: false },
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
          waitingForResponse: true,
          totalExchanges: (state.data.totalExchanges as number) + 1,
        },
      },
    };
  }

  check(state: ActivityState, frame: SmoothedFrame): StepResult {
    // Child speaking → story is flowing
    if (frame.audio.vad && !frame.audio.silenceRatio25) {
      return 'continue';
    }

    const elapsed = Date.now() - state.lastStepAt;

    // Give time for response
    if (elapsed < 6000) {
      return 'continue';
    }

    // Long silence → try encouragement (adapt)
    if (elapsed > 6000 && elapsed < 15000) {
      return 'adapt';
    }

    // Very long silence → abort
    if (elapsed > 15000) {
      return 'abort';
    }

    // Max exchanges
    if ((state.data.totalExchanges as number) >= 8) {
      return 'complete';
    }

    return 'continue';
  }

  adapt(state: ActivityState, params: ActivityParams): ActivityState {
    return {
      ...state,
      data: {
        ...state.data,
        silenceCount: (state.data.silenceCount as number) + 1,
        waitingForResponse: true,
      },
    };
  }
}
