import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { expect, test, vi } from 'vitest';

import { achievementTemplate } from '../../../commons/achievement/control/achievementEditor/AchievementTemplate';
import { createStore } from '../../../commons/application/store';
import AchievementActions from '../../../features/achievement/AchievementActions';
import { Component as AchievementControl } from './AchievementControl';

vi.mock('../../../commons/navigation/NavigationPrompt', async () => ({
  default: (await import('src/commons/utils/__fixtures__/EmptyComponent')).default,
}));
vi.mock(
  '../../../commons/achievement/control/GoalEditor',
  () => import('src/commons/utils/__fixtures__/EmptyComponent'),
);
vi.mock(
  '../../../commons/achievement/control/AchievementPreview',
  () => import('./__fixtures__/AchievementPreviewFixture'),
);
vi.mock(
  '../../../commons/achievement/control/AchievementEditor',
  () => import('./__fixtures__/AchievementEditorFixture'),
);

test('preview follows repeated edits automatically and publishes the preserved draft after refetch', () => {
  const store = createStore();
  const dispatch = vi.spyOn(store, 'dispatch');
  render(
    <Provider store={store}>
      <AchievementControl />
    </Provider>,
  );
  const achievement = { ...achievementTemplate, uuid: 'achievement', title: 'Original' };
  act(() => {
    store.dispatch(AchievementActions.saveAchievements([achievement]));
  });
  expect(screen.getByText('Original')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit achievement' }));
  fireEvent.click(screen.getByRole('button', { name: 'Edit achievement' }));
  expect(screen.getByText('Original!!')).toBeInTheDocument();
  act(() => {
    store.dispatch(AchievementActions.saveAchievements([{ ...achievement, title: 'Remote' }]));
  });
  expect(screen.getByText('Original!!')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
  expect(dispatch).toHaveBeenCalledWith(
    expect.objectContaining({
      type: AchievementActions.bulkUpdateAchievements.type,
      payload: [expect.objectContaining({ uuid: achievement.uuid, title: 'Original!!' })],
    }),
  );
  expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
  expect(achievement.title).toBe('Original');
});
