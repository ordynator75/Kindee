// ============================================================
// TTS Player — browser SpeechSynthesis wrapper
// ============================================================

export class TTSPlayer {
  private synth = window.speechSynthesis;
  private speaking = false;
  private onStartCb: (() => void) | null = null;
  private onEndCb: ((timestampMs: number) => void) | null = null;

  onSpeakStart(cb: () => void): void {
    this.onStartCb = cb;
  }

  onSpeakEnd(cb: (timestampMs: number) => void): void {
    this.onEndCb = cb;
  }

  speak(text: string, options?: { rate?: number; pitch?: number; lang?: string }): void {
    // Cancel any ongoing speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options?.lang ?? 'pl-PL';
    utterance.rate = options?.rate ?? 0.9;
    utterance.pitch = options?.pitch ?? 1.0;

    // Try to find a Polish voice
    const voices = this.synth.getVoices();
    const plVoice = voices.find((v) => v.lang.startsWith('pl'));
    if (plVoice) utterance.voice = plVoice;

    utterance.onstart = () => {
      this.speaking = true;
      this.onStartCb?.();
    };

    utterance.onend = () => {
      this.speaking = false;
      this.onEndCb?.(performance.now());
    };

    utterance.onerror = () => {
      this.speaking = false;
      this.onEndCb?.(performance.now());
    };

    this.synth.speak(utterance);
  }

  cancel(): void {
    this.synth.cancel();
    this.speaking = false;
  }

  isSpeaking(): boolean {
    return this.speaking;
  }
}
