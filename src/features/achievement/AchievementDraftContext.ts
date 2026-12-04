import { createContext, useContext } from 'react';

import type AchievementDraftStore from './AchievementDraftStore';

export const AchievementDraftContext = createContext<AchievementDraftStore | null>(null);

export function useAchievementDraftActions() {
  const draft = useContext(AchievementDraftContext);
  if (!draft) {
    throw new Error('Achievement editors require an AchievementDraftContext provider');
  }
  return draft;
}
