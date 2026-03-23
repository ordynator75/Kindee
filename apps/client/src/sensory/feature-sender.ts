// ============================================================
// Feature Sender — batches audio+video+dialog into SensorFrame
// ============================================================

import type { SensorFrame, AudioFeatures, VideoFeatures, DialogFeatures, SensorConfidence } from '@kindee/shared';
import { AudioPipeline } from './audio-pipeline';
import { VideoPipeline } from './video-pipeline';

const SEND_INTERVAL_MS = 250; // 4 Hz

export class FeatureSender {
  private audioPipeline: AudioPipeline;
  private videoPipeline: VideoPipeline;
  private sendFn: (frame: SensorFrame) => void;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private sessionId = '';

  // Dialog tracking
  private lastPromptEnd = 0;
  private promptsSent90s: number[] = [];
  private promptEpisodeStart = 0;
  private promptCount = 0;
  private gotResponse = false;

  constructor(
    audio: AudioPipeline,
    video: VideoPipeline,
    sendFn: (frame: SensorFrame) => void
  ) {
    this.audioPipeline = audio;
    this.videoPipeline = video;
    this.sendFn = sendFn;
  }

  start(sessionId: string): void {
    this.sessionId = sessionId;
    this.intervalId = setInterval(() => this.tick(), SEND_INTERVAL_MS);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /** Called when server sends a prompt */
  onPromptSent(promptStart: number): void {
    this.lastPromptEnd = promptStart; // approximate; real end tracked by TTS
    this.promptsSent90s.push(Date.now());
    this.promptCount++;
    if (this.promptEpisodeStart === 0) {
      this.promptEpisodeStart = Date.now();
    }
    this.audioPipeline.onPromptEnd(promptStart);
  }

  /** Called when TTS finishes playing */
  onTTSEnd(timestampMs: number): void {
    this.lastPromptEnd = timestampMs;
    this.audioPipeline.onPromptEnd(timestampMs);
  }

  private tick(): void {
    const now = Date.now();

    const audio: AudioFeatures = this.audioPipeline.extract();
    const video: VideoFeatures = this.videoPipeline.extract();

    // Check if child responded (for prompt episode)
    if (audio.vad && !this.gotResponse && this.promptEpisodeStart > 0) {
      this.gotResponse = true;
    }

    // Prune old prompt timestamps
    this.promptsSent90s = this.promptsSent90s.filter((t) => t > now - 90_000);

    // Episode logic: reset after 25s
    let promptToResponse = this.promptCount;
    let episodeFailed = false;
    if (this.promptEpisodeStart > 0 && now - this.promptEpisodeStart > 25_000) {
      if (!this.gotResponse) {
        episodeFailed = true;
      }
      // Reset episode
      this.promptEpisodeStart = 0;
      this.promptCount = 0;
      this.gotResponse = false;
    }

    const dialog: DialogFeatures = {
      lastPromptEnd: this.lastPromptEnd,
      promptsSentLast90s: this.promptsSent90s.length,
      promptToResponse,
      episodeFailed,
    };

    // Confidence estimation
    const confidence: SensorConfidence = {
      audio: audio.rms > 0 ? 0.8 : 0.3, // simple: if we're getting signal, trust it
      video: video.presenceRatio25 > 0.1 ? 0.8 : 0.4,
    };

    const frame: SensorFrame = {
      timestamp: now,
      sessionId: this.sessionId,
      audio,
      video,
      dialog,
      confidence,
    };

    this.sendFn(frame);
  }
}
