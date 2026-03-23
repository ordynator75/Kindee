// ============================================================
// Video Pipeline — camera-based feature extraction
// Presence detection, motion estimation, displacement tracking
// ============================================================

import type { VideoFeatures } from '@kindee/shared';

const ANALYSIS_WIDTH = 160;
const ANALYSIS_HEIGHT = 120;
const MOTION_THRESHOLD = 15; // pixel difference threshold
const DISPLACEMENT_THRESHOLD = 0.4; // 40% of frame width

export class VideoPipeline {
  private video: HTMLVideoElement | null = null;
  private canvas: OffscreenCanvas;
  private ctx: OffscreenCanvasRenderingContext2D;
  private stream: MediaStream | null = null;

  // Previous frame for motion detection
  private prevPixels: Uint8ClampedArray | null = null;
  private baselinePixels: Uint8ClampedArray | null = null;

  // Rolling state
  private presenceHistory: Array<{ ts: number; present: boolean }> = [];
  private motionHistory: Array<{ ts: number; level: number }> = [];
  private displacementEvents: Array<{ ts: number }> = [];
  private lastCentroid: { x: number; y: number } | null = null;
  private lastCentroidTime: number = 0;

  constructor() {
    this.canvas = new OffscreenCanvas(ANALYSIS_WIDTH, ANALYSIS_HEIGHT);
    this.ctx = this.canvas.getContext('2d')!;
  }

  async start(): Promise<boolean> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
      });
      this.video = document.createElement('video');
      this.video.srcObject = this.stream;
      this.video.playsInline = true;
      await this.video.play();

      // Capture baseline (empty frame) after short delay
      setTimeout(() => this.captureBaseline(), 1000);
      return true;
    } catch (err) {
      console.warn('[Video] Failed to start:', err);
      return false;
    }
  }

  private captureBaseline(): void {
    if (!this.video) return;
    this.ctx.drawImage(this.video, 0, 0, ANALYSIS_WIDTH, ANALYSIS_HEIGHT);
    const imageData = this.ctx.getImageData(0, 0, ANALYSIS_WIDTH, ANALYSIS_HEIGHT);
    this.baselinePixels = new Uint8ClampedArray(imageData.data);
  }

  /** Extract current features — call at ~4Hz */
  extract(): VideoFeatures {
    if (!this.video || this.video.readyState < 2) return this.emptyFeatures();

    const now = performance.now();
    this.ctx.drawImage(this.video, 0, 0, ANALYSIS_WIDTH, ANALYSIS_HEIGHT);
    const imageData = this.ctx.getImageData(0, 0, ANALYSIS_WIDTH, ANALYSIS_HEIGHT);
    const pixels = imageData.data;

    // --- Presence detection (diff from baseline) ---
    let presenceDiff = 0;
    if (this.baselinePixels) {
      for (let i = 0; i < pixels.length; i += 4) {
        const dr = Math.abs(pixels[i] - this.baselinePixels[i]);
        const dg = Math.abs(pixels[i + 1] - this.baselinePixels[i + 1]);
        const db = Math.abs(pixels[i + 2] - this.baselinePixels[i + 2]);
        if (dr + dg + db > 60) presenceDiff++;
      }
    }
    const totalPixels = (ANALYSIS_WIDTH * ANALYSIS_HEIGHT);
    const presenceScore = presenceDiff / totalPixels;
    const isPresent = presenceScore > 0.05;

    this.presenceHistory.push({ ts: now, present: isPresent });

    // --- Motion detection (frame diff) ---
    let motionLevel = 0;
    if (this.prevPixels) {
      let motionPixels = 0;
      let centroidX = 0;
      let centroidY = 0;
      let centroidCount = 0;

      for (let i = 0; i < pixels.length; i += 4) {
        const dr = Math.abs(pixels[i] - this.prevPixels[i]);
        const dg = Math.abs(pixels[i + 1] - this.prevPixels[i + 1]);
        const db = Math.abs(pixels[i + 2] - this.prevPixels[i + 2]);
        if (dr + dg + db > MOTION_THRESHOLD * 3) {
          motionPixels++;
          const pixelIdx = i / 4;
          const x = pixelIdx % ANALYSIS_WIDTH;
          const y = Math.floor(pixelIdx / ANALYSIS_WIDTH);
          centroidX += x;
          centroidY += y;
          centroidCount++;
        }
      }

      motionLevel = motionPixels / totalPixels;

      // Track centroid for displacement detection
      if (centroidCount > 0) {
        const cx = centroidX / centroidCount / ANALYSIS_WIDTH;
        const cy = centroidY / centroidCount / ANALYSIS_HEIGHT;

        if (this.lastCentroid) {
          const dist = Math.sqrt(
            (cx - this.lastCentroid.x) ** 2 + (cy - this.lastCentroid.y) ** 2
          );
          const dt = (now - this.lastCentroidTime) / 1000;
          if (dist > DISPLACEMENT_THRESHOLD && dt < 3) {
            this.displacementEvents.push({ ts: now });
          }
        }

        this.lastCentroid = { x: cx, y: cy };
        this.lastCentroidTime = now;
      }
    }

    this.motionHistory.push({ ts: now, level: motionLevel });
    this.prevPixels = new Uint8ClampedArray(pixels);

    // --- Compute windowed features ---
    const w25 = now - 25_000;
    const w8 = now - 8_000;
    const w90 = now - 90_000;

    // Prune old data
    this.presenceHistory = this.presenceHistory.filter((e) => e.ts > w90);
    this.motionHistory = this.motionHistory.filter((e) => e.ts > w90);
    this.displacementEvents = this.displacementEvents.filter((e) => e.ts > w25);

    // Presence ratios
    const presence25 = this.presenceHistory.filter((e) => e.ts > w25);
    const presenceRatio25 = presence25.length > 0
      ? presence25.filter((e) => e.present).length / presence25.length
      : 0;

    const presence90 = this.presenceHistory;
    const presenceRatio90 = presence90.length > 0
      ? presence90.filter((e) => e.present).length / presence90.length
      : 0;

    // Motion in 8s window
    const motion8 = this.motionHistory.filter((e) => e.ts > w8);
    const flowNormMean8 = motion8.length > 0
      ? Math.min(motion8.reduce((a, e) => a + e.level, 0) / motion8.length * 10, 1)
      : 0;

    // Active ratio (motion > small threshold in 25s)
    const motion25 = this.motionHistory.filter((e) => e.ts > w25);
    const activeRatio25 = motion25.length > 0
      ? motion25.filter((e) => e.level > 0.01).length / motion25.length
      : 0;

    // Displacements in 25s
    const displacements25 = this.displacementEvents.length;

    return {
      presenceRatio25,
      presenceRatio90,
      distanceProxy: 0.5, // TODO: estimate from face size
      closeRatio25: isPresent ? 0.5 : 0,
      flowNormMean8,
      activeRatio25,
      displacements25,
    };
  }

  /** Get the video element for display */
  getVideoElement(): HTMLVideoElement | null {
    return this.video;
  }

  stop(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    if (this.video) {
      this.video.srcObject = null;
    }
    this.video = null;
    this.stream = null;
  }

  private emptyFeatures(): VideoFeatures {
    return {
      presenceRatio25: 0,
      presenceRatio90: 0,
      distanceProxy: 1,
      closeRatio25: 0,
      flowNormMean8: 0,
      activeRatio25: 0,
      displacements25: 0,
    };
  }
}
