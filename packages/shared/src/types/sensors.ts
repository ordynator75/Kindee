// ============================================================
// Sensory layer types — features extracted from audio/video/dialog
// ============================================================

/** Audio features from microphone (A-channel) */
export interface AudioFeatures {
  // A1 — VAD / silence
  vad: boolean;                       // voice activity detected
  silenceRatio25: number;             // silence fraction in 25s window [0-1]
  maxSilenceRun25: number;            // longest continuous silence in 25s (seconds)
  reactiveSilenceAfterPrompt: number; // silence from prompt_end to first VAD (seconds), -1 if no prompt

  // A2 — Reaction latency
  avgLatency: number;                 // avg prompt_end → VAD_start (seconds)
  nLatencyGt6s25: number;             // count of latencies >6s in 25s window

  // A3 — Volume / amplitude
  rms: number;                        // RMS amplitude [0-1]
  peak: number;                       // peak amplitude [0-1]
  peakNorm: number;                   // peak / noise_floor

  // A6 — Overlap (optional, for CONFLICT)
  overlapRatio8?: number;
  overlapEvents8?: number;

  // A7 — NLU-light (optional)
  callCount25?: number;               // "hej", avatar name, "jesteś?"
  negationCount25?: number;           // "nie", "nie chcę"
}

/** Video features from camera (K-channel) */
export interface VideoFeatures {
  // K1 — Presence / distance
  presenceRatio25: number;            // fraction of time child is in frame [0-1]
  presenceRatio90: number;
  distanceProxy: number;              // estimated distance [0-1, 0=close, 1=far]
  closeRatio25: number;               // time spent close [0-1]

  // K2 — Movement / optical flow
  flowNormMean8: number;              // normalized motion in 8s window [0-1]
  activeRatio25: number;              // fraction of time with activity [0-1]
  displacements25: number;            // large displacement events in 25s

  // K5 — People count (optional, for CONFLICT)
  facesCountMed8?: number;
}

/** Dialog / system features (C-channel) */
export interface DialogFeatures {
  // C1 — Prompt timestamps
  lastPromptEnd: number;              // timestamp ms (monotonic)
  promptsSentLast90s: number;         // count

  // C2 — Prompts to response
  promptToResponse: number;           // prompts in current episode until reaction
  episodeFailed: boolean;             // no response within 25s episode
}

/** Confidence scores for sensor channels */
export interface SensorConfidence {
  audio: number;  // [0-1] based on SNR, VAD stability
  video: number;  // [0-1] based on tracking stability, lighting
}

/** Complete sensor frame sent from client to server */
export interface SensorFrame {
  timestamp: number;           // monotonic ms
  sessionId: string;
  audio: AudioFeatures;
  video: VideoFeatures;
  dialog: DialogFeatures;
  confidence: SensorConfidence;
}

/** Smoothed frame after server-side temporal averaging */
export interface SmoothedFrame extends SensorFrame {
  smoothingFactor: number;
}
