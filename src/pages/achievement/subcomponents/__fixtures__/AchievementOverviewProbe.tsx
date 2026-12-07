import { useContext } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';

import { observe } from './achievementObserver';

function AchievementOverviewProbe() {
  observe(useContext(AchievementContext));
  return null;
}

export default AchievementOverviewProbe;
