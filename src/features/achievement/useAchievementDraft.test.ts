import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';

import { achievementTemplate } from '../../commons/achievement/control/achievementEditor/AchievementTemplate';
import type { AchievementGoal } from './AchievementTypes';
import { useAchievementDraft } from './useAchievementDraft';

test('subscribers update on repeated edits and a source refresh cannot discard the draft', () => {
  const achievement = { ...achievementTemplate, uuid: 'achievement', title: 'Original' };
  const initialProps = { achievements: [achievement], goals: [] as AchievementGoal[], courseId: 1 };
  const { result, rerender } = renderHook(
    ({ achievements, goals, courseId }) => useAchievementDraft(achievements, goals, courseId),
    { initialProps },
  );
  const store = result.current[0];
  act(() => store.modifyAchievement({ ...achievement, title: 'First edit' }));
  const first = result.current[1].inferencer;
  act(() => store.modifyAchievement({ ...achievement, title: 'Second edit' }));
  expect(result.current[1].inferencer).not.toBe(first);
  expect(result.current[1].inferencer.getAchievement(achievement.uuid).title).toBe('Second edit');
  rerender({ ...initialProps, achievements: [{ ...achievement, title: 'Remote' }] });
  expect(result.current[0]).toBe(store);
  expect(result.current[1].inferencer.getAchievement(achievement.uuid).title).toBe('Second edit');
  rerender({ ...initialProps, courseId: 2 });
  expect(result.current[0]).not.toBe(store);
  expect(result.current[1].isDirty).toBe(false);
  expect(result.current[1].inferencer.getAchievement(achievement.uuid).title).toBe('Original');
});
