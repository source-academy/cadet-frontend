import { frontendifyAchievementItem } from 'src/commons/achievement/utils/AchievementBackender';
import { mockAchievements, mockGoals } from 'src/commons/mocks/AchievementMocks';
import { expect, test } from 'vitest';

import {
  AchievementGoalSchema,
  AchievementGoalsSchema,
  AchievementItemSchema,
  AchievementItemsSchema,
} from './AchievementSchemas';

test('decodes serialized achievement dates and existing goal variants', () => {
  expect(AchievementItemsSchema.parse(JSON.parse(JSON.stringify(mockAchievements)))).toEqual(
    mockAchievements,
  );
  expect(AchievementGoalsSchema.safeParse(JSON.parse(JSON.stringify(mockGoals)))).toMatchObject({
    success: true,
  });
});

test('missing and null dates remain absent rather than becoming invalid dates or the epoch', () => {
  expect(
    frontendifyAchievementItem({ ...mockAchievements[0], deadline: null, release: undefined }),
  ).toMatchObject({ deadline: undefined, release: undefined });
});

test.each(['bad date', '', '2025-02-30', '2025-02-30T12:00:00Z', 0, false])(
  'rejects invalid achievement date %s',
  deadline => {
    expect(AchievementItemSchema.safeParse({ ...mockAchievements[0], deadline }).success).toBe(
      false,
    );
  },
);

test('rejects malformed response arrays, nested views and goal metadata', () => {
  expect(AchievementItemsSchema.safeParse({ achievements: [] }).success).toBe(false);
  expect(AchievementItemSchema.safeParse({ ...mockAchievements[0], view: null }).success).toBe(
    false,
  );
  expect(
    AchievementGoalSchema.safeParse({
      ...mockGoals[0],
      meta: { type: 'Event', targetCount: 1, eventNames: ['unknown'] },
    }).success,
  ).toBe(false);
  expect(AchievementGoalSchema.safeParse({ ...mockGoals[0], count: '1' }).success).toBe(false);
});
