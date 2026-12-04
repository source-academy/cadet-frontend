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
  test.each(['achievements-first', 'goals-first'])(
    'preserves early creations when initial data arrives %s',
    order => {
      const store = new AchievementDraftStore([], []);
      const localAchievement = store.insertAchievement({
        ...achievementTemplate,
        title: 'Local draft',
      });
      const localGoal = store.insertGoalDefinition({ ...goal, text: 'Local goal' });
      if (order === 'achievements-first') {
        store.receiveSources([achievement], []);
      } else {
        store.receiveSources([], [goal]);
      }
      store.receiveSources([achievement], [goal]);
      const snapshot = store.getSnapshot();
      expect(snapshot.inferencer.getAllAchievementUuids()).toEqual([
        achievement.uuid,
        localAchievement,
      ]);
      expect(snapshot.inferencer.getAllGoals().map(goal => goal.uuid)).toEqual([
        goal.uuid,
        localGoal,
      ]);
      expect(snapshot.inferencer.getAchievement(localAchievement).title).toBe('Local draft');
      expect(snapshot.isDirty).toBe(true);
    },
  );

  test('preserves remote entries, local edits and deletions across independently fetched collections', () => {
    const store = new AchievementDraftStore([achievement], []);
    store.modifyAchievement({ ...achievement, title: 'Local edit' });
    store.receiveSources([achievement, { ...achievement, uuid: 'remote' }], [goal]);
    expect(store.getSnapshot().inferencer.getAchievement(achievement.uuid).title).toBe(
      'Local edit',
    );
    expect(store.getSnapshot().inferencer.hasAchievement('remote')).toBe(true);
    store.removeAchievement(achievement.uuid);
    store.receiveSources(
      [achievement, { ...achievement, uuid: 'remote', prerequisiteUuids: [achievement.uuid] }],
      [goal],
    );
    expect(store.getSnapshot().inferencer.hasAchievement(achievement.uuid)).toBe(false);
    expect(store.getSnapshot().inferencer.getAchievement('remote').prerequisiteUuids).toEqual([]);
    expect(store.getSnapshot().deletedAchievementUuids).toEqual([achievement.uuid]);
  });

  test('replays goal deletions against achievements that arrive later', () => {
    const store = new AchievementDraftStore([], [goal]);
    store.removeGoalDefinition(goal.uuid);
    store.receiveSources([{ ...achievement, goalUuids: [goal.uuid] }], [goal]);
    const snapshot = store.getSnapshot();
    expect(snapshot.inferencer.getAchievement(achievement.uuid).goalUuids).toEqual([]);
    expect(snapshot.inferencer.hasGoal(goal.uuid)).toBe(false);
    expect(snapshot.deletedGoalUuids).toEqual([goal.uuid]);
  });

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
