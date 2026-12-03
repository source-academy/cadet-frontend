import { describe, expect, test, vi } from 'vitest';

import { achievementTemplate } from '../../commons/achievement/control/achievementEditor/AchievementTemplate';
import AchievementDraftStore from './AchievementDraftStore';
import { type AchievementGoal, GoalType } from './AchievementTypes';

const achievement = { ...achievementTemplate, uuid: 'achievement', title: 'Original' };
const goal: AchievementGoal = {
  uuid: 'goal',
  text: 'Goal',
  achievementUuids: [],
  meta: { type: GoalType.MANUAL, targetCount: 1 },
  count: 0,
  targetCount: 1,
  completed: false,
};

describe('AchievementDraftStore', () => {
  test('publishes a new snapshot for every edit without mutating earlier snapshots or Redux inputs', () => {
    const store = new AchievementDraftStore([achievement], [goal]);
    const notify = vi.fn();
    const unsubscribe = store.subscribe(notify);
    const original = store.getSnapshot();
    store.modifyAchievement({ ...achievement, title: 'First edit' });
    const first = store.getSnapshot();
    store.modifyAchievement({ ...achievement, title: 'Second edit' });
    expect(notify).toHaveBeenCalledTimes(2);
    expect(first.isDirty).toBe(true);
    expect(original.inferencer.getAchievement(achievement.uuid).title).toBe('Original');
    expect(first.inferencer.getAchievement(achievement.uuid).title).toBe('First edit');
    expect(store.getSnapshot().inferencer.getAchievement(achievement.uuid).title).toBe(
      'Second edit',
    );
    expect(achievement.title).toBe('Original');
    unsubscribe();
    store.modifyGoalDefinition({ ...goal, text: 'Edited goal' });
    expect(notify).toHaveBeenCalledTimes(2);
  });

  test('accepts asynchronously fetched data while clean and preserves unpublished work on refetch', () => {
    const store = new AchievementDraftStore([], []);
    store.receiveSources([achievement], [goal]);
    expect(store.getSnapshot().inferencer.hasAchievement(achievement.uuid)).toBe(true);
    store.modifyAchievement({ ...achievement, title: 'Unpublished' });
    const dirty = store.getSnapshot();
    store.receiveSources([{ ...achievement, title: 'Refetched' }], [{ ...goal }]);
    expect(store.getSnapshot()).toBe(dirty);
    expect(store.getSnapshot().inferencer.getAchievement(achievement.uuid).title).toBe(
      'Unpublished',
    );
    store.markPublished();
    store.receiveSources([{ ...achievement, title: 'Published' }], [goal]);
    expect(store.getSnapshot().inferencer.getAchievement(achievement.uuid).title).toBe('Published');
    expect(store.getSnapshot().isDirty).toBe(false);
  });

  test('keeps deletion queues across later edits and refetches until publication', () => {
    const store = new AchievementDraftStore([achievement], [goal]);
    store.removeGoalDefinition(goal.uuid);
    store.modifyAchievement({ ...achievement, title: 'Still editing' });
    store.removeAchievement(achievement.uuid);
    store.receiveSources([achievement], [goal]);
    expect(store.getSnapshot().deletedGoalUuids).toEqual([goal.uuid]);
    expect(store.getSnapshot().deletedAchievementUuids).toEqual([achievement.uuid]);
    expect(store.getSnapshot().inferencer.getAllAchievements()).toEqual([]);
    store.markPublished();
    expect(store.getSnapshot().deletedGoalUuids).toEqual([]);
    expect(store.getSnapshot().deletedAchievementUuids).toEqual([]);
  });

  test('creates independent entries without mutating shared templates', () => {
    const store = new AchievementDraftStore([], []);
    const first = store.insertAchievement(achievementTemplate);
    const second = store.insertAchievement(achievementTemplate);
    expect(first).not.toBe(second);
    expect(store.getSnapshot().inferencer.getAllAchievementUuids()).toEqual([first, second]);
    expect(achievementTemplate.uuid).toBe('');
  });
});
