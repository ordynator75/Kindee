// ============================================================
// S/FSM — 5-state Short-term State Machine
// ============================================================

import type {
  FSMState,
  FSMSnapshot,
  SmoothedFrame,
  LowResponsivenessReason,
  DisorganizationReason,
} from '@kindee/shared';
import { STATE_CONFIG, HYSTERESIS, CONFIDENCE } from '@kindee/shared';
import { HysteresisTracker } from './hysteresis.js';
import { DwellTimer } from './dwell-timer.js';

interface TransitionCandidate {
  state: FSMState;
  priority: number;
  reason?: string;
}

export class ShortTermFSM {
  private state: FSMState = 'zabawa';
  private previousState: FSMState = 'zabawa';
  private dwellTimer = new DwellTimer();
  private reasonCode?: LowResponsivenessReason | DisorganizationReason;

  // Hysteresis trackers
  private motionHigh = new HysteresisTracker(HYSTERESIS.motion.highActivation);
  private motionFlow = new HysteresisTracker(HYSTERESIS.motion.flow);
  private loudness = new HysteresisTracker(HYSTERESIS.audio.loudness);
  private silence = new HysteresisTracker(HYSTERESIS.audio.silence);
  private latencyHigh = new HysteresisTracker(HYSTERESIS.responsiveness.latency);

  constructor() {
    this.dwellTimer.enterState('zabawa');
  }

  update(frame: SmoothedFrame): FSMSnapshot {
    const { audio, video, dialog, confidence } = frame;

    // Update hysteresis trackers
    const isHighMotion = this.motionHigh.update(video.flowNormMean8);
    const isFlowMotion = this.motionFlow.update(video.activeRatio25);
    const isLoud = this.loudness.update(audio.peakNorm > 0 ? Math.min(audio.peakNorm / 3, 1) : 0);
    const isSilent = this.silence.update(audio.silenceRatio25);
    const isHighLatency = this.latencyHigh.update(audio.avgLatency);

    // Evaluate candidate transitions
    const candidates: TransitionCandidate[] = [];
    const useAudio = confidence.audio >= CONFIDENCE.MIN_USABLE;
    const useVideo = confidence.video >= CONFIDENCE.MIN_USABLE;

    // --- Disorganization (CHAOS) ---
    if (useVideo && video.displacements25 >= 3 && isHighMotion) {
      candidates.push({
        state: 'disorganization',
        priority: STATE_CONFIG.disorganization.priority,
        reason: 'chaos',
      });
    }

    // --- Disorganization (CONFLICT) — needs optional sensors ---
    if (
      useAudio &&
      audio.overlapRatio8 !== undefined &&
      audio.overlapRatio8 > 0.3 &&
      video.facesCountMed8 !== undefined &&
      video.facesCountMed8 >= 2
    ) {
      candidates.push({
        state: 'disorganization',
        priority: STATE_CONFIG.disorganization.priority,
        reason: 'conflict',
      });
    }

    // --- Low Responsiveness ---
    if (useAudio && isSilent && isHighLatency && dialog.promptToResponse >= 3) {
      let reason: LowResponsivenessReason = 'no_start';
      if (dialog.episodeFailed && dialog.promptsSentLast90s > 4) {
        reason = 'fatigue';
      }
      if (audio.negationCount25 !== undefined && audio.negationCount25 >= 2) {
        reason = 'resistance';
      }
      candidates.push({
        state: 'low_responsiveness',
        priority: STATE_CONFIG.low_responsiveness.priority,
        reason,
      });
    }

    // --- High Activation ---
    if (
      (useVideo && isHighMotion && video.displacements25 < 3) ||
      (useAudio && isLoud && audio.rms > 0.6)
    ) {
      candidates.push({
        state: 'high_activation',
        priority: STATE_CONFIG.high_activation.priority,
      });
    }

    // --- Flow ---
    if (
      this.state === 'zabawa' &&
      isFlowMotion &&
      !isSilent &&
      !isHighLatency &&
      audio.silenceRatio25 < 0.5 &&
      video.displacements25 <= 1 &&
      (audio.callCount25 === undefined || audio.callCount25 === 0)
    ) {
      candidates.push({
        state: 'flow',
        priority: STATE_CONFIG.flow.priority,
      });
    }

    // --- Default: Zabawa ---
    if (candidates.length === 0 && this.state !== 'zabawa') {
      candidates.push({
        state: 'zabawa',
        priority: STATE_CONFIG.zabawa.priority,
      });
    }

    // Pick highest priority candidate (lowest number)
    candidates.sort((a, b) => a.priority - b.priority);
    const best = candidates[0];

    if (best && best.state !== this.state) {
      this.tryTransition(best.state, best.reason);
    }

    return this.getSnapshot();
  }

  private tryTransition(target: FSMState, reason?: string): boolean {
    const currentConfig = STATE_CONFIG[this.state];
    const targetConfig = STATE_CONFIG[target];

    // Check dwell time (can we leave current state?)
    if (!this.dwellTimer.canExit(currentConfig.exitDwellMs)) {
      return false;
    }

    // Check cooldown (can we enter target state?)
    if (!this.dwellTimer.canEnter(target, targetConfig.cooldownMs)) {
      return false;
    }

    // Transition
    this.dwellTimer.exitState(this.state);
    this.previousState = this.state;
    this.state = target;
    this.reasonCode = reason as LowResponsivenessReason | DisorganizationReason | undefined;
    this.dwellTimer.enterState(target);

    return true;
  }

  getSnapshot(): FSMSnapshot {
    const conf = (this.state === 'zabawa' || this.state === 'flow')
      ? 0.8
      : 0.6; // placeholder — real confidence from sensor fusion

    return {
      state: this.state,
      previousState: this.previousState,
      stateEnteredAt: this.dwellTimer.getStateEnteredAt(),
      dwellTime: this.dwellTimer.getDwellTime(),
      confidence: conf,
      reasonCode: this.reasonCode,
      transitionBlocked: false,
    };
  }

  getState(): FSMState {
    return this.state;
  }

  reset(): void {
    this.state = 'zabawa';
    this.previousState = 'zabawa';
    this.reasonCode = undefined;
    this.dwellTimer = new DwellTimer();
    this.dwellTimer.enterState('zabawa');
    this.motionHigh.reset();
    this.motionFlow.reset();
    this.loudness.reset();
    this.silence.reset();
    this.latencyHigh.reset();
  }
}
