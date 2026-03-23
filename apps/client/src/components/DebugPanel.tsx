// ============================================================
// DebugPanel — shows live FSM state, budget, and sensor info
// ============================================================

import React from 'react';
import type { StateSyncMsg } from '@kindee/shared';

interface Props {
  stateSync: StateSyncMsg;
}

const styles = {
  panel: {
    position: 'absolute' as const,
    top: '60px',
    left: '20px',
    background: 'rgba(0,0,0,0.85)',
    borderRadius: '12px',
    padding: '1rem',
    fontSize: '0.75rem',
    fontFamily: 'monospace',
    color: '#A29BFE',
    maxWidth: '320px',
    border: '1px solid rgba(162,155,254,0.2)',
  },
  section: {
    marginBottom: '0.75rem',
  },
  label: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: '0.65rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    marginBottom: '0.25rem',
  },
  value: {
    color: '#fff',
    fontWeight: 600,
  },
  stateTag: (state: string) => ({
    display: 'inline-block',
    padding: '0.25rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: 700,
    background: {
      zabawa: 'rgba(0,206,201,0.2)',
      flow: 'rgba(108,92,231,0.3)',
      high_activation: 'rgba(253,203,110,0.3)',
      disorganization: 'rgba(255,100,100,0.3)',
      low_responsiveness: 'rgba(162,155,254,0.2)',
    }[state] ?? 'rgba(255,255,255,0.1)',
    color: {
      zabawa: '#00CEC9',
      flow: '#6C5CE7',
      high_activation: '#FDCB6E',
      disorganization: '#FF6464',
      low_responsiveness: '#A29BFE',
    }[state] ?? '#fff',
  }),
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '0.2rem',
  },
};

function formatMs(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
}

export function DebugPanel({ stateSync }: Props) {
  const { fsm, budget, dp, activeActivity, sessionElapsedMs } = stateSync;

  return (
    <div style={styles.panel}>
      <div style={styles.section}>
        <div style={styles.label}>FSM State</div>
        <span style={styles.stateTag(fsm.state)}>
          {fsm.state.toUpperCase()}
        </span>
        {fsm.reasonCode && (
          <span style={{ marginLeft: '0.5rem', color: 'rgba(255,255,255,0.4)' }}>
            ({fsm.reasonCode})
          </span>
        )}
      </div>

      <div style={styles.section}>
        <div style={styles.label}>Decision Policy</div>
        <div style={styles.row}>
          <span>Direction</span>
          <span style={styles.value}>{dp.direction}</span>
        </div>
        <div style={styles.row}>
          <span>Goal</span>
          <span style={styles.value}>{dp.goal}</span>
        </div>
      </div>

      <div style={styles.section}>
        <div style={styles.label}>Autonomy Budget</div>
        <div style={styles.row}>
          <span>Level</span>
          <span style={styles.value}>A{budget.autonomyLevel}</span>
        </div>
        <div style={styles.row}>
          <span>Max prompts/min</span>
          <span style={styles.value}>{budget.maxPromptsPerMinute}</span>
        </div>
        <div style={styles.row}>
          <span>Intensity</span>
          <span style={styles.value}>{(budget.maxStimulusIntensity * 100).toFixed(0)}%</span>
        </div>
      </div>

      <div style={styles.section}>
        <div style={styles.label}>Style</div>
        <div style={styles.row}>
          <span>Structure</span>
          <span style={styles.value}>{(dp.style.structure * 100).toFixed(0)}%</span>
        </div>
        <div style={styles.row}>
          <span>Warmth</span>
          <span style={styles.value}>{(dp.style.warmth * 100).toFixed(0)}%</span>
        </div>
        <div style={styles.row}>
          <span>Withdrawal</span>
          <span style={styles.value}>{(dp.style.withdrawal * 100).toFixed(0)}%</span>
        </div>
      </div>

      <div style={styles.section}>
        <div style={styles.row}>
          <span style={styles.label}>Activity</span>
          <span style={styles.value}>{activeActivity ?? 'none'}</span>
        </div>
        <div style={styles.row}>
          <span style={styles.label}>Session</span>
          <span style={styles.value}>{formatMs(sessionElapsedMs)}</span>
        </div>
      </div>
    </div>
  );
}
