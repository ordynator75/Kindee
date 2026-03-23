// ============================================================
// Hysteresis — prevents rapid oscillation between states
// ============================================================

import type { HysteresisThreshold } from '@kindee/shared';

export class HysteresisTracker {
  private active = false;

  constructor(private threshold: HysteresisThreshold) {}

  /** Update with new value, returns whether condition is active */
  update(value: number): boolean {
    if (this.active) {
      // Must drop below exitLow to deactivate
      if (value < this.threshold.exitLow) {
        this.active = false;
      }
    } else {
      // Must exceed enterHigh to activate
      if (value > this.threshold.enterHigh) {
        this.active = true;
      }
    }
    return this.active;
  }

  isActive(): boolean {
    return this.active;
  }

  reset(): void {
    this.active = false;
  }
}
