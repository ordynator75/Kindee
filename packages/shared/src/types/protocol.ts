// ============================================================
// WebSocket protocol — client ↔ server messages
// ============================================================

import type { SensorFrame } from './sensors';
import type { AvatarCommand } from './activity';
import type { FSMSnapshot } from './fsm';
import type { InterventionBudget } from './autonomy';
import type { DPOutput } from './policy';
import type { AgeGroup } from './activity';

// ---- Client → Server messages ----

export interface SessionStartMsg {
  type: 'session_start';
  childName: string;
  ageGroup: AgeGroup;
  interests?: string[];
  parentNotes?: string;
}

export interface SensorFrameMsg {
  type: 'sensor_frame';
  frame: SensorFrame;
}

export interface SessionEndMsg {
  type: 'session_end';
  reason: 'parent_stop' | 'child_stop' | 'timeout';
}

export type ClientMessage = SessionStartMsg | SensorFrameMsg | SessionEndMsg;

// ---- Server → Client messages ----

export interface SessionReadyMsg {
  type: 'session_ready';
  sessionId: string;
  avatarConfig: {
    name: string;
    appearance: string;
  };
}

export interface AvatarCommandMsg {
  type: 'avatar_command';
  command: AvatarCommand;
  promptId: string;
  promptStart: number;
}

export interface StateSyncMsg {
  type: 'state_sync';
  fsm: FSMSnapshot;
  budget: InterventionBudget;
  dp: DPOutput;
  activeActivity: string | null;
  sessionElapsedMs: number;
}

export interface SessionPausedMsg {
  type: 'session_paused';
  reason: 'inactivity' | 'safety' | 'duration_limit';
}

export interface SessionEndedMsg {
  type: 'session_ended';
  summary: {
    durationMs: number;
    stateDistribution: Record<string, number>;
    interventionCount: number;
    autonomyLevel: number;
  };
}

export type ServerMessage =
  | SessionReadyMsg
  | AvatarCommandMsg
  | StateSyncMsg
  | SessionPausedMsg
  | SessionEndedMsg;
