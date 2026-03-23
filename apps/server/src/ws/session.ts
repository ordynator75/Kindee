// ============================================================
// Session — per-connection state holding all engine components
// ============================================================

import type {
  SensorFrame,
  AvatarCommand,
  FSMSnapshot,
  InterventionBudget,
  DPOutput,
  AgeGroup,
  ServerMessage,
} from '@kindee/shared';
import { TICK_INTERVAL_MS, AUTONOMY_THRESHOLDS } from '@kindee/shared';
import { SensoryHub } from '../sensory/sensory-hub.js';
import { ShortTermFSM } from '../fsm/s-fsm.js';
import { AutonomyTracker } from '../autonomy/a-waz.js';
import { computeDecisionPolicy } from '../policy/decision-policy.js';
import { Orchestrator } from '../orchestrator/orchestrator.js';
import { evaluateSafety, type SafetyContext } from '../safety/safety-gate.js';

function ageGroupToYears(ag: AgeGroup): number {
  switch (ag) {
    case '3-4': return 3;
    case '5-6': return 5;
    case '7-9': return 7;
  }
}

export class Session {
  readonly id: string;
  readonly childName: string;
  readonly ageGroup: AgeGroup;

  private sensoryHub = new SensoryHub();
  private fsm = new ShortTermFSM();
  private autonomy: AutonomyTracker;
  private orchestrator: Orchestrator;

  private startedAt: number;
  private lastPresenceAt: number;
  private promptCount90s: number[] = []; // timestamps of prompts in last 90s
  private autonomyEvalTimer: number = 0;
  private ended = false;

  // Latest state for sync
  private latestFSM: FSMSnapshot;
  private latestBudget: InterventionBudget;
  private latestDP: DPOutput;

  constructor(
    id: string,
    childName: string,
    ageGroup: AgeGroup,
    send: (msg: ServerMessage) => void
  ) {
    this.id = id;
    this.childName = childName;
    this.ageGroup = ageGroup;
    this.startedAt = Date.now();
    this.lastPresenceAt = Date.now();

    const ageYears = ageGroupToYears(ageGroup);
    this.autonomy = new AutonomyTracker({ currentLevel: 1 });
    this.autonomy.startSession();
    this.orchestrator = new Orchestrator(ageYears);

    // Initialize defaults
    this.latestBudget = this.autonomy.getBudget();
    this.latestFSM = this.fsm.getSnapshot();
    this.latestDP = computeDecisionPolicy(
      this.latestFSM,
      this.latestBudget,
      { audio: 0.5, video: 0.5 }
    );

    this.sendFn = send;
  }

  private sendFn: (msg: ServerMessage) => void;

  /** Process incoming sensor frame — main pipeline tick */
  processSensorFrame(raw: SensorFrame): void {
    if (this.ended) return;

    // 1. Sensory Hub: smooth
    const smoothed = this.sensoryHub.process(raw);

    // 2. Update presence tracking
    if (smoothed.video.presenceRatio25 > 0.3) {
      this.lastPresenceAt = Date.now();
    }

    // 3. FSM: classify state
    this.latestFSM = this.fsm.update(smoothed);

    // 4. Autonomy: periodic evaluation
    const now = Date.now();
    if (now - this.autonomyEvalTimer > AUTONOMY_THRESHOLDS.evaluationWindowS * 1000) {
      this.autonomy.update(this.latestFSM, now);
      this.autonomyEvalTimer = now;
    }
    this.latestBudget = this.autonomy.getBudget();

    // 5. Decision Policy
    this.latestDP = computeDecisionPolicy(
      this.latestFSM,
      this.latestBudget,
      smoothed.confidence
    );

    // 6. Orchestrator: get commands
    const commands = this.orchestrator.tick(this.latestDP, this.latestBudget, smoothed);

    // 7. Safety gate: filter each command
    for (const cmd of commands) {
      this.prunePromptCount();
      const safetyCtx: SafetyContext = {
        sessionStartedAt: this.startedAt,
        lastPresenceAt: this.lastPresenceAt,
        promptCountLast90s: this.promptCount90s.length,
        budget: this.latestBudget,
        sensorConfidence: smoothed.confidence,
      };

      const result = evaluateSafety(cmd, safetyCtx, smoothed);

      switch (result.verdict) {
        case 'pass':
          this.emitCommand(cmd);
          break;
        case 'modify':
          if (result.command) this.emitCommand(result.command);
          break;
        case 'veto':
          // Silently drop
          break;
        case 'terminate':
          if (result.command) this.emitCommand(result.command);
          this.end('safety');
          return;
      }
    }
  }

  private emitCommand(cmd: AvatarCommand): void {
    const promptId = cmd.meta?.promptId ?? `cmd-${Date.now()}`;
    this.promptCount90s.push(Date.now());
    if (cmd.meta?.isInterventional) {
      this.autonomy.recordIntervention();
    }

    this.sendFn({
      type: 'avatar_command',
      command: cmd,
      promptId,
      promptStart: Date.now(),
    });
  }

  private prunePromptCount(): void {
    const cutoff = Date.now() - 90_000;
    this.promptCount90s = this.promptCount90s.filter((t) => t > cutoff);
  }

  /** Get state sync message */
  getStateSync(): ServerMessage {
    const orch = this.orchestrator.getSnapshot();
    return {
      type: 'state_sync',
      fsm: this.latestFSM,
      budget: this.latestBudget,
      dp: this.latestDP,
      activeActivity: orch.activeActivityId,
      sessionElapsedMs: Date.now() - this.startedAt,
    };
  }

  end(reason: 'parent_stop' | 'child_stop' | 'timeout' | 'safety' = 'parent_stop'): void {
    if (this.ended) return;
    this.ended = true;

    const autonomyState = this.autonomy.endSession();

    this.sendFn({
      type: 'session_ended',
      summary: {
        durationMs: Date.now() - this.startedAt,
        stateDistribution: {}, // TODO: track actual distribution
        interventionCount: autonomyState.lastSessionInterventionCount,
        autonomyLevel: autonomyState.currentLevel,
      },
    });
  }

  isEnded(): boolean {
    return this.ended;
  }
}
