import {
  AchievementGoalSchema,
  AchievementItemSchema,
} from 'src/features/achievement/AchievementSchemas';

import type {
  AchievementItem,
  GoalDefinition,
} from '../../../features/achievement/AchievementTypes';
import { GoalType } from '../../../features/achievement/AchievementTypes';

export const backendifyGoalDefinition = (goal: GoalDefinition) => ({
  targetCount: goal.meta.type === GoalType.ASSESSMENT ? 1 : goal.meta.targetCount,
  meta: goal.meta,
  text: goal.text,
  type: goal.meta.type,
  uuid: goal.uuid,
});

export const frontendifyAchievementGoal = (goal: unknown) => AchievementGoalSchema.parse(goal);

export const frontendifyAchievementItem = (achievement: unknown) =>
  AchievementItemSchema.parse(achievement);

export const backendifyAchievementItem = (achievement: AchievementItem) => ({
  ...achievement,
  deadline: achievement.deadline ? achievement.deadline : null,
  release: achievement.release ? achievement.release : null,
});
