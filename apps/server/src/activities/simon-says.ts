// ============================================================
// Simon Says — structured, energizing activity
// ============================================================

import type {
  ActivityDefinition,
  ActivityParams,
  AvatarCommand,
  StepResult,
  SmoothedFrame,
} from '@kindee/shared';
import { BaseActivity, type ActivityState } from './base-activity.js';

const COMMANDS_PL = [
  { text: 'Dotknij nosa!', animation: 'point' as const },
  { text: 'Podskocz!', animation: 'dance' as const },
  { text: 'Klaśnij w dłonie!', animation: 'clap' as const },
  { text: 'Pomachaj ręką!', animation: 'wave' as const },
  { text: 'Stań na jednej nodze!', animation: 'encourage' as const },
  { text: 'Zrób obrót!', animation: 'dance' as const },
  { text: 'Zamknij oczy na trzy sekundy!', animation: 'breathe' as const },
  { text: 'Pokaż język!', animation: 'celebrate' as const },
];

export class SimonSaysActivity extends BaseActivity {
  definition: ActivityDefinition = {
    id: 'simon-says',
    name: 'Simon Says / Szymon Mówi',
    tags: ['energize', 'structured'],
    ageRange: [3, 9],
    maxDurationMs: 5 * 60 * 1000,
    description: 'Classic Simon Says game adapted for single player with avatar',
  };

  init(params: ActivityParams): ActivityState {
    return {
      stepIndex: 0,
      startedAt: Date.now(),
      lastStepAt: Date.now(),
      data: {
        commandOrder: this.shuffleCommands(),
        isSimonTurn: true,
        successCount: 0,
        totalAttempts: 0,
        waitingForResponse: false,
      },
    };
  }

  step(state: ActivityState): { commands: AvatarCommand[]; nextState: ActivityState } {
    const { commandOrder, successCount } = state.data as {
      commandOrder: number[];
      successCount: number;
    };

    const cmdIndex = commandOrder[state.stepIndex % commandOrder.length];
    const cmd = COMMANDS_PL[cmdIndex];
    const isSimonSays = Math.random() > 0.3; // 70% "Simon says", 30% trick

    const prefix = isSimonSays ? 'Szymon mówi: ' : '';
    const text = `${prefix}${cmd.text}`;

    const commands: AvatarCommand[] = [
      {
        type: 'compound',
        compound: [
          {
            type: 'speak',
            speak: { text, rate: 0.9, lang: 'pl-PL' },
            meta: { promptId: `simon-${state.stepIndex}`, isInterventional: false },
          },
          {
            type: 'animate',
            animate: { name: cmd.animation, duration: 2000 },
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
          currentIsSimonSays: isSimonSays,
          totalAttempts: (state.data.totalAttempts as number) + 1,
        },
      },
    };
  }

  check(state: ActivityState, frame: SmoothedFrame): StepResult {
    // If child shows motion after command, count as response
    if (state.data.waitingForResponse && frame.video.flowNormMean8 > 0.3) {
      return 'continue';
    }

    // Check if too much time passed without response
    const elapsed = Date.now() - state.lastStepAt;
    if (elapsed > 8000) {
      return 'adapt'; // try a different approach
    }
    if (elapsed > 20000) {
      return 'abort';
    }

    // Max steps
    if (state.stepIndex >= 8) {
      return 'complete';
    }

    return 'continue';
  }

  adapt(state: ActivityState, params: ActivityParams): ActivityState {
    return {
      ...state,
      data: {
        ...state.data,
        waitingForResponse: false,
      },
    };
  }

  private shuffleCommands(): number[] {
    const indices = COMMANDS_PL.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices;
  }
}
