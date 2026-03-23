// ============================================================
// Audio Pipeline — real-time audio feature extraction
// Uses Web Audio API for VAD, amplitude, silence tracking
// ============================================================

import type { AudioFeatures } from '@kindee/shared';

const VAD_ENERGY_THRESHOLD = 0.01;
const SILENCE_THRESHOLD_MS = 500;

export class AudioPipeline {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private dataArray: Float32Array = new Float32Array(0);

  // Rolling state
  private vadActive = false;
  private silenceStartMs = 0;
  private lastVadStartMs = 0;
  private maxSilenceRun = 0;
  private silenceAccumulator = 0;
  private totalSamples = 0;
  private noiseFloor = 0.005;
  private noiseFloorSamples: number[] = [];

  // Latency tracking
  private lastPromptEndMs = 0;
  private latencies: number[] = [];
  private reactiveSilenceStart = -1;

  // Window tracking (25s rolling)
  private windowMs = 25_000;
  private vadEvents: Array<{ ts: number; active: boolean }> = [];

  async start(): Promise<boolean> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(this.stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.3;
      source.connect(this.analyser);
      this.dataArray = new Float32Array(this.analyser.fftSize);
      return true;
    } catch (err) {
      console.warn('[Audio] Failed to start:', err);
      return false;
    }
  }

  /** Call this when system finishes playing a prompt (TTS ended) */
  onPromptEnd(timestampMs: number): void {
    this.lastPromptEndMs = timestampMs;
    this.reactiveSilenceStart = timestampMs;
  }

  /** Extract current features — call at ~4Hz */
  extract(): AudioFeatures {
    if (!this.analyser) return this.emptyFeatures();

    this.analyser.getFloatTimeDomainData(this.dataArray);
    const now = performance.now();

    // Compute RMS and peak
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      const v = Math.abs(this.dataArray[i]);
      sumSq += v * v;
      if (v > peak) peak = v;
    }
    const rms = Math.sqrt(sumSq / this.dataArray.length);

    // Update noise floor estimate (EMA of quiet periods)
    if (!this.vadActive) {
      this.noiseFloorSamples.push(rms);
      if (this.noiseFloorSamples.length > 40) this.noiseFloorSamples.shift();
      this.noiseFloor = this.noiseFloorSamples.reduce((a, b) => a + b, 0)
        / this.noiseFloorSamples.length || 0.005;
    }

    const peakNorm = this.noiseFloor > 0 ? peak / this.noiseFloor : 0;

    // VAD
    const wasActive = this.vadActive;
    this.vadActive = rms > VAD_ENERGY_THRESHOLD;

    this.vadEvents.push({ ts: now, active: this.vadActive });
    // Prune old events
    const cutoff = now - this.windowMs;
    this.vadEvents = this.vadEvents.filter((e) => e.ts > cutoff);

    // Silence tracking
    if (!this.vadActive) {
      if (wasActive) this.silenceStartMs = now;
      const silenceDur = now - this.silenceStartMs;
      if (silenceDur > this.maxSilenceRun) this.maxSilenceRun = silenceDur;
    }

    this.totalSamples++;
    if (!this.vadActive) this.silenceAccumulator++;

    // Compute silence ratio in window
    const eventsInWindow = this.vadEvents.filter((e) => e.ts > cutoff);
    const silentEvents = eventsInWindow.filter((e) => !e.active).length;
    const silenceRatio = eventsInWindow.length > 0 ? silentEvents / eventsInWindow.length : 1;

    // Reactive silence after prompt
    let reactiveSilence = -1;
    if (this.reactiveSilenceStart > 0) {
      if (this.vadActive) {
        // Child responded
        reactiveSilence = (now - this.reactiveSilenceStart) / 1000;
        this.latencies.push(reactiveSilence);
        this.reactiveSilenceStart = -1;
      } else {
        reactiveSilence = (now - this.reactiveSilenceStart) / 1000;
      }
    }

    // Average latency
    const recentLatencies = this.latencies.slice(-10);
    const avgLatency = recentLatencies.length > 0
      ? recentLatencies.reduce((a, b) => a + b, 0) / recentLatencies.length
      : 0;

    // Count latencies > 6s in 25s window
    const latencyCutoff = now - this.windowMs;
    const nLatencyGt6s = this.latencies.filter(
      (l) => l > 6
    ).length;

    return {
      vad: this.vadActive,
      silenceRatio25: silenceRatio,
      maxSilenceRun25: this.maxSilenceRun / 1000,
      reactiveSilenceAfterPrompt: reactiveSilence,
      avgLatency,
      nLatencyGt6s25: nLatencyGt6s,
      rms: Math.min(rms * 5, 1),  // normalize to 0-1 range
      peak: Math.min(peak * 3, 1),
      peakNorm,
    };
  }

  stop(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.audioContext?.close();
    this.audioContext = null;
    this.analyser = null;
    this.stream = null;
  }

  private emptyFeatures(): AudioFeatures {
    return {
      vad: false,
      silenceRatio25: 1,
      maxSilenceRun25: 0,
      reactiveSilenceAfterPrompt: -1,
      avgLatency: 0,
      nLatencyGt6s25: 0,
      rms: 0,
      peak: 0,
      peakNorm: 0,
    };
  }
}
