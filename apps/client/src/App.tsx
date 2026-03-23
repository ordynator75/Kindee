// ============================================================
// App — root component, manages app state (start → session)
// ============================================================

import React, { useState } from 'react';
import type { AgeGroup } from '@kindee/shared';
import { StartScreen } from './components/StartScreen';
import { SessionView } from './components/SessionView';

type AppState =
  | { phase: 'start' }
  | { phase: 'session'; childName: string; ageGroup: AgeGroup; interests: string[] };

export function App() {
  const [state, setState] = useState<AppState>({ phase: 'start' });

  if (state.phase === 'start') {
    return (
      <StartScreen
        onStart={(childName, ageGroup, interests) =>
          setState({ phase: 'session', childName, ageGroup, interests })
        }
      />
    );
  }

  return (
    <SessionView
      childName={state.childName}
      ageGroup={state.ageGroup}
      interests={state.interests}
      onEnd={() => setState({ phase: 'start' })}
    />
  );
}
