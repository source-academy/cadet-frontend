import { useEffect, useState, useSyncExternalStore } from 'react';

import AchievementDraftStore from './AchievementDraftStore';
import type { AchievementGoal, AchievementItem } from './AchievementTypes';

export function useAchievementDraft(
  achievements: AchievementItem[],
  goals: AchievementGoal[],
  courseId?: number,
) {
  const [session, setSession] = useState(() => ({
    courseId,
    store: new AchievementDraftStore(achievements, goals),
  }));
  if (session.courseId !== courseId) {
    setSession({ courseId, store: new AchievementDraftStore(achievements, goals) });
  }
  const { store } = session;
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => store.receiveSources(achievements, goals), [store, achievements, goals]);
  return [store, snapshot] as const;
}
