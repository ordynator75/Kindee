// ============================================================
// Dwell Timer — enforces minimum time in each state
// ============================================================

export class DwellTimer {
  private stateEnteredAt: number = 0;
  private lastExitTimes: Map<string, number> = new Map();

  constructor(private now: () => number = Date.now) {}

  enterState(state: string): void {
    this.stateEnteredAt = this.now();
  }

  exitState(state: string): void {
    this.lastExitTimes.set(state, this.now());
  }

  /** Check if we've been in current state long enough to leave */
  canExit(minDwellMs: number): boolean {
    return (this.now() - this.stateEnteredAt) >= minDwellMs;
  }

  /** Check if enough time has passed since we last left a state (cooldown) */
  canEnter(state: string, cooldownMs: number): boolean {
    const lastExit = this.lastExitTimes.get(state);
    if (lastExit === undefined) return true;
    return (this.now() - lastExit) >= cooldownMs;
  }

  /** Get time spent in current state */
  getDwellTime(): number {
    return this.now() - this.stateEnteredAt;
  }

  getStateEnteredAt(): number {
    return this.stateEnteredAt;
  }
}
