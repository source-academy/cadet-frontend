import { cloneDeep } from 'lodash-es';

import AchievementInferencer from '../../commons/achievement/utils/AchievementInferencer';
import type { AchievementGoal, AchievementItem, GoalDefinition } from './AchievementTypes';

export type AchievementDraftSnapshot = {
  readonly inferencer: AchievementInferencer;
  readonly isDirty: boolean;
  readonly deletedAchievementUuids: readonly string[];
  readonly deletedGoalUuids: readonly string[];
};

/** Owns editable data independently of fetched Redux values and publishes immutable snapshots. */
class AchievementDraftStore {
  private readonly listeners = new Set<() => void>();
  private sourceAchievements: AchievementItem[];
  private sourceGoals: AchievementGoal[];
  private snapshot: AchievementDraftSnapshot;

  constructor(achievements: AchievementItem[], goals: AchievementGoal[]) {
    this.sourceAchievements = achievements;
    this.sourceGoals = goals;
    this.snapshot = {
      inferencer: new AchievementInferencer(achievements, goals),
      isDirty: false,
      deletedAchievementUuids: [],
      deletedGoalUuids: [],
    };
  }

  getSnapshot = () => this.snapshot;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  receiveSources(achievements: AchievementItem[], goals: AchievementGoal[]) {
    if (this.sourceAchievements === achievements && this.sourceGoals === goals) {
      return;
    }
    this.sourceAchievements = achievements;
    this.sourceGoals = goals;
    // A background fetch must not replace unpublished work, including pending deletions.
    if (this.snapshot.isDirty) {
      return;
    }
    this.setSnapshot({
      ...this.snapshot,
      inferencer: new AchievementInferencer(achievements, goals),
    });
  }

  insertAchievement = (achievement: AchievementItem) =>
    this.update(inferencer => inferencer.insertAchievement(cloneDeep(achievement)));

  insertGoalDefinition = (goal: GoalDefinition) =>
    this.update(inferencer => inferencer.insertGoalDefinition(cloneDeep(goal)));

  modifyAchievement = (achievement: AchievementItem) =>
    this.update(inferencer => inferencer.modifyAchievement(cloneDeep(achievement)));

  modifyGoalDefinition = (goal: GoalDefinition) =>
    this.update(inferencer => inferencer.modifyGoalDefinition(cloneDeep(goal)));

  removeAchievement = (uuid: string) =>
    this.update(inferencer => inferencer.removeAchievement(uuid));

  removeGoalDefinition = (uuid: string) =>
    this.update(inferencer => inferencer.removeGoalDefinition(uuid));

  markPublished = () => {
    this.setSnapshot({
      ...this.snapshot,
      isDirty: false,
      deletedAchievementUuids: [],
      deletedGoalUuids: [],
    });
  };

  private update<T>(mutate: (inferencer: AchievementInferencer) => T): T {
    const previous = this.snapshot;
    const inferencer = new AchievementInferencer(
      previous.inferencer.getAllAchievements(),
      previous.inferencer.getAllGoals(),
    );
    const result = mutate(inferencer);
    this.setSnapshot({
      inferencer,
      isDirty: true,
      deletedAchievementUuids: [
        ...new Set([...previous.deletedAchievementUuids, ...inferencer.getAchievementsToDelete()]),
      ],
      deletedGoalUuids: [
        ...new Set([...previous.deletedGoalUuids, ...inferencer.getGoalsToDelete()]),
      ],
    });
    return result;
  }

  private setSnapshot(snapshot: AchievementDraftSnapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach(listener => listener());
  }
}

export default AchievementDraftStore;
