// ============================================================
// Activity Registry — maps tags/direction to available activities
// ============================================================

import type { Direction, ActivityDefinition } from '@kindee/shared';
import { BaseActivity } from './base-activity.js';
import { SimonSaysActivity } from './simon-says.js';
import { BreathingExerciseActivity } from './breathing-exercise.js';
import { StoryPromptActivity } from './story-prompt.js';
import { FreeDanceActivity } from './free-dance.js';

/** Direction → preferred activity tags */
const DIRECTION_TAGS: Record<Direction, string[]> = {
  maintain: ['creative', 'structured', 'energize'],
  de_escalate: ['calm', 'sensory'],
  re_structure: ['structured', 'calm'],
  re_enter: ['energize', 'structured'],
  hands_off: [],
};

const ALL_ACTIVITIES: BaseActivity[] = [
  new SimonSaysActivity(),
  new BreathingExerciseActivity(),
  new StoryPromptActivity(),
  new FreeDanceActivity(),
];

export function selectActivity(
  direction: Direction,
  ageYears: number,
  excludeId?: string
): BaseActivity | null {
  if (direction === 'hands_off') {
    return null;
  }

  const preferredTags = DIRECTION_TAGS[direction];
  const eligible = ALL_ACTIVITIES.filter((a) => {
    const def = a.definition;
    if (def.id === excludeId) return false;
    if (ageYears < def.ageRange[0] || ageYears > def.ageRange[1]) return false;
    return true;
  });

  if (eligible.length === 0) return null;

  // Score by tag overlap
  const scored = eligible.map((a) => {
    const tagOverlap = a.definition.tags.filter((t) =>
      preferredTags.includes(t)
    ).length;
    return { activity: a, score: tagOverlap };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick best match (with some randomness among top scorers)
  const topScore = scored[0].score;
  const topCandidates = scored.filter((s) => s.score === topScore);
  const pick = topCandidates[Math.floor(Math.random() * topCandidates.length)];

  return pick.activity;
}

export function getActivityById(id: string): BaseActivity | undefined {
  return ALL_ACTIVITIES.find((a) => a.definition.id === id);
}

export function getAllActivities(): ActivityDefinition[] {
  return ALL_ACTIVITIES.map((a) => a.definition);
}
