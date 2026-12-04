import { cloneDeep, isEqual } from 'lodash-es';
import { v4 } from 'uuid';

import AchievementInferencer from '../../commons/achievement/utils/AchievementInferencer';
import type { AchievementGoal, AchievementItem, GoalDefinition } from './AchievementTypes';

export type AchievementDraftSnapshot = {
  readonly inferencer: AchievementInferencer;
  readonly isDirty: boolean;
  readonly deletedAchievementUuids: readonly string[];
  readonly deletedGoalUuids: readonly string[];
};

type DraftOperation =
  | { type: 'upsertAchievement'; value: AchievementItem }
  | { type: 'upsertGoal'; value: GoalDefinition }
  | { type: 'removeAchievement'; uuid: string }
  | { type: 'removeGoal'; uuid: string };

function applyOperation(inferencer: AchievementInferencer, operation: DraftOperation) {
  switch (operation.type) {
    case 'upsertAchievement':
      inferencer.modifyAchievement(cloneDeep(operation.value));
      break;
    case 'upsertGoal':
      inferencer.modifyGoalDefinition(cloneDeep(operation.value));
      break;
    case 'removeAchievement':
      inferencer.removeAchievement(operation.uuid);
      break;
    case 'removeGoal':
      inferencer.removeGoalDefinition(operation.uuid);
      break;
  }
}

/** Owns editable data independently of fetched Redux values and publishes immutable snapshots. */
class AchievementDraftStore {
  private readonly listeners = new Set<() => void>();
  private sourceAchievements: AchievementItem[];
  private sourceGoals: AchievementGoal[];
  private snapshot: AchievementDraftSnapshot;
  private operations: DraftOperation[] = [];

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
    // Rebase pending commands on each independently arriving collection. Stable UUIDs let
    // creations survive initial fetches; replaying deletions also cleans newly fetched references.
    const inferencer = new AchievementInferencer(achievements, goals);
    this.operations.forEach(operation => applyOperation(inferencer, operation));
    if (
      this.snapshot.isDirty &&
      isEqual(inferencer.getAllAchievements(), this.snapshot.inferencer.getAllAchievements()) &&
      isEqual(inferencer.getAllGoals(), this.snapshot.inferencer.getAllGoals())
    ) {
      return;
    }
    this.setSnapshot({ ...this.snapshot, inferencer });
  }

  insertAchievement = (achievement: AchievementItem) => {
    let uuid = v4();
    while (this.snapshot.inferencer.hasAchievement(uuid)) {
      uuid = v4();
    }
    this.update({ type: 'upsertAchievement', value: { ...cloneDeep(achievement), uuid } });
    return uuid;
  };

  insertGoalDefinition = (goal: GoalDefinition) => {
    let uuid = v4();
    while (this.snapshot.inferencer.hasGoal(uuid)) {
      uuid = v4();
    }
    this.update({ type: 'upsertGoal', value: { ...cloneDeep(goal), uuid } });
    return uuid;
  };

  modifyAchievement = (achievement: AchievementItem) =>
    this.update({ type: 'upsertAchievement', value: cloneDeep(achievement) });

  modifyGoalDefinition = (goal: GoalDefinition) =>
    this.update({ type: 'upsertGoal', value: cloneDeep(goal) });

  removeAchievement = (uuid: string) => this.update({ type: 'removeAchievement', uuid });
  removeGoalDefinition = (uuid: string) => this.update({ type: 'removeGoal', uuid });

  markPublished = () => {
    this.operations = [];
    this.setSnapshot({
      ...this.snapshot,
      isDirty: false,
      deletedAchievementUuids: [],
      deletedGoalUuids: [],
    });
  };

  private update(operation: DraftOperation): void {
    const previous = this.snapshot;
    const inferencer = new AchievementInferencer(
      previous.inferencer.getAllAchievements(),
      previous.inferencer.getAllGoals(),
    );
    applyOperation(inferencer, operation);
    this.operations.push(operation);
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
  }

  private setSnapshot(snapshot: AchievementDraftSnapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach(listener => listener());
  }
}

export default AchievementDraftStore;
