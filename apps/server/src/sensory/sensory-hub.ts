// ============================================================
// Sensory Hub — receives SensorFrames, applies temporal smoothing
// ============================================================

import type { SensorFrame, SmoothedFrame, AudioFeatures, VideoFeatures } from '@kindee/shared';

const EMA_ALPHA = 0.3; // exponential moving average factor (higher = more recent)

function emaSmooth(current: number, previous: number): number {
  return EMA_ALPHA * current + (1 - EMA_ALPHA) * previous;
}

function smoothAudio(current: AudioFeatures, prev: AudioFeatures): AudioFeatures {
  return {
    ...current,
    silenceRatio25: emaSmooth(current.silenceRatio25, prev.silenceRatio25),
    maxSilenceRun25: emaSmooth(current.maxSilenceRun25, prev.maxSilenceRun25),
    avgLatency: emaSmooth(current.avgLatency, prev.avgLatency),
    rms: emaSmooth(current.rms, prev.rms),
    peak: emaSmooth(current.peak, prev.peak),
    peakNorm: emaSmooth(current.peakNorm, prev.peakNorm),
  };
}

function smoothVideo(current: VideoFeatures, prev: VideoFeatures): VideoFeatures {
  return {
    ...current,
    presenceRatio25: emaSmooth(current.presenceRatio25, prev.presenceRatio25),
    flowNormMean8: emaSmooth(current.flowNormMean8, prev.flowNormMean8),
    activeRatio25: emaSmooth(current.activeRatio25, prev.activeRatio25),
    displacements25: emaSmooth(current.displacements25, prev.displacements25),
  };
}

export class SensoryHub {
  private lastFrame: SmoothedFrame | null = null;

  process(raw: SensorFrame): SmoothedFrame {
    if (!this.lastFrame) {
      const smoothed: SmoothedFrame = { ...raw, smoothingFactor: EMA_ALPHA };
      this.lastFrame = smoothed;
      return smoothed;
    }

    const smoothed: SmoothedFrame = {
      ...raw,
      audio: smoothAudio(raw.audio, this.lastFrame.audio),
      video: smoothVideo(raw.video, this.lastFrame.video),
      smoothingFactor: EMA_ALPHA,
    };

    this.lastFrame = smoothed;
    return smoothed;
  }

  reset(): void {
    this.lastFrame = null;
  }
}
