// ============================================================
// Avatar Animator — manages animation states and transitions
// ============================================================

import type { AnimationType } from '@kindee/shared';

export interface AvatarState {
  currentAnimation: AnimationType;
  emotion: 'happy' | 'calm' | 'excited' | 'encouraging' | 'listening';
  speaking: boolean;
  animationProgress: number; // 0-1
  bodyScale: number;         // for breathing effect
  mouthOpen: number;         // 0-1 for speech
  armAngle: number;          // radians
  headTilt: number;          // radians
  eyeBlink: boolean;
}

const ANIMATION_DURATIONS: Partial<Record<AnimationType, number>> = {
  wave: 2000,
  nod: 1000,
  dance: 3000,
  breathe: 4000,
  clap: 1500,
  celebrate: 2500,
  think: 2000,
  encourage: 1500,
  point: 1500,
  listen: 3000,
};

export class AvatarAnimator {
  private state: AvatarState = {
    currentAnimation: 'idle',
    emotion: 'happy',
    speaking: false,
    animationProgress: 0,
    bodyScale: 1,
    mouthOpen: 0,
    armAngle: 0,
    headTilt: 0,
    eyeBlink: false,
  };

  private animationStart = 0;
  private animationDuration = 0;
  private queuedAnimation: AnimationType | null = null;
  private blinkTimer = 0;
  private nextBlink = 2000 + Math.random() * 3000;

  /** Queue a new animation */
  play(animation: AnimationType, durationMs?: number): void {
    this.queuedAnimation = null;
    this.state.currentAnimation = animation;
    this.animationStart = performance.now();
    this.animationDuration = durationMs ?? ANIMATION_DURATIONS[animation] ?? 2000;
  }

  setSpeaking(speaking: boolean): void {
    this.state.speaking = speaking;
  }

  setEmotion(emotion: AvatarState['emotion']): void {
    this.state.emotion = emotion;
  }

  /** Update per frame (~60fps), returns current state for rendering */
  update(deltaMs: number): AvatarState {
    const now = performance.now();
    const elapsed = now - this.animationStart;
    const progress = Math.min(elapsed / this.animationDuration, 1);

    this.state.animationProgress = progress;

    // Animation complete → back to idle
    if (progress >= 1 && this.state.currentAnimation !== 'idle') {
      this.state.currentAnimation = 'idle';
      this.animationStart = now;
      this.animationDuration = Infinity;
    }

    // Breathing effect (always active)
    const breathCycle = Math.sin(now / 1500) * 0.02;
    this.state.bodyScale = 1 + breathCycle;

    // Blink
    this.blinkTimer += deltaMs;
    if (this.blinkTimer > this.nextBlink) {
      this.state.eyeBlink = true;
      if (this.blinkTimer > this.nextBlink + 150) {
        this.state.eyeBlink = false;
        this.blinkTimer = 0;
        this.nextBlink = 2000 + Math.random() * 3000;
      }
    }

    // Speaking mouth animation
    if (this.state.speaking) {
      this.state.mouthOpen = 0.3 + Math.sin(now / 100) * 0.3;
    } else {
      this.state.mouthOpen = Math.max(0, this.state.mouthOpen - deltaMs * 0.01);
    }

    // Animation-specific body updates
    this.updateAnimationBody(progress, now);

    return { ...this.state };
  }

  private updateAnimationBody(progress: number, now: number): void {
    switch (this.state.currentAnimation) {
      case 'wave':
        this.state.armAngle = Math.sin(progress * Math.PI * 4) * 0.5;
        break;
      case 'nod':
        this.state.headTilt = Math.sin(progress * Math.PI * 3) * 0.15;
        break;
      case 'dance':
        this.state.bodyScale = 1 + Math.sin(progress * Math.PI * 6) * 0.05;
        this.state.armAngle = Math.sin(progress * Math.PI * 4) * 0.8;
        this.state.headTilt = Math.sin(progress * Math.PI * 3) * 0.1;
        break;
      case 'breathe':
        this.state.bodyScale = 1 + Math.sin(progress * Math.PI * 2) * 0.05;
        break;
      case 'clap':
        this.state.armAngle = Math.abs(Math.sin(progress * Math.PI * 6)) * -0.5;
        break;
      case 'celebrate':
        this.state.armAngle = Math.sin(progress * Math.PI * 8) * 0.7;
        this.state.bodyScale = 1 + Math.sin(progress * Math.PI * 4) * 0.04;
        break;
      case 'think':
        this.state.headTilt = 0.1;
        this.state.armAngle = -0.3;
        break;
      case 'listen':
        this.state.headTilt = Math.sin(now / 2000) * 0.05;
        break;
      case 'encourage':
        this.state.armAngle = Math.sin(progress * Math.PI * 2) * 0.4;
        this.state.headTilt = Math.sin(progress * Math.PI) * 0.1;
        break;
      case 'point':
        this.state.armAngle = -0.8 + progress * 0.3;
        break;
      default: // idle
        this.state.armAngle *= 0.95;
        this.state.headTilt *= 0.95;
        break;
    }
  }
}
