import { fireEvent, render, screen } from '@testing-library/react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';
import { describe, expect, test, vi } from 'vitest';

import AchievementInferencer from '../utils/AchievementInferencer';
import AchievementEditor from './AchievementEditor';
import GoalEditor from './GoalEditor';

type MockAdderProps = { setNewUuid: (uuid: string) => void };
type MockCardProps = { uuid: string; removeCard: (uuid: string) => void };

vi.mock('./achievementEditor/AchievementAdder', () => ({
  default: function MockAdder({ setNewUuid }: MockAdderProps) {
    return <button onClick={() => setNewUuid('new')}>Add new</button>;
  },
}));
vi.mock('./goalEditor/GoalAdder', () => ({
  default: function MockAdder({ setNewUuid }: MockAdderProps) {
    return <button onClick={() => setNewUuid('new')}>Add new</button>;
  },
}));
vi.mock('./achievementEditor/EditableCard', () => ({
  default: function MockCard({ uuid, removeCard }: MockCardProps) {
    return (
      <li>
        {uuid}
        <button onClick={() => removeCard(uuid)}>Remove {uuid}</button>
      </li>
    );
  },
}));
vi.mock('./goalEditor/EditableGoal', () => ({
  default: function MockGoal({ uuid, removeCard }: MockCardProps) {
    return (
      <li>
        {uuid}
        <button onClick={() => removeCard(uuid)}>Remove {uuid}</button>
      </li>
    );
  },
}));

describe.each([
  {
    name: 'achievements',
    Editor: AchievementEditor,
    method: 'listSortedAchievementUuids' as const,
  },
  { name: 'goals', Editor: GoalEditor, method: 'getAllGoalUuids' as const },
])('$name editor', ({ Editor, method }) => {
  test('loads data that arrives after mounting and updates additions and removals', () => {
    const inferencer = new AchievementInferencer([], []);
    const list = vi.spyOn(inferencer, method).mockReturnValue([]);
    const view = () => (
      <AchievementContext.Provider value={inferencer}>
        <Editor requestPublish={vi.fn()} />
      </AchievementContext.Provider>
    );
    const { rerender } = render(view());
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);

    list.mockReturnValue(['loaded']);
    rerender(view());
    expect(screen.getByRole('button', { name: 'Remove loaded' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add new' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Remove new' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove loaded' }));
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  test('does not carry cards from one mounted editor into another', () => {
    const first = new AchievementInferencer([], []);
    const second = new AchievementInferencer([], []);
    vi.spyOn(first, method).mockReturnValue(['first']);
    vi.spyOn(second, method).mockReturnValue(['second']);

    render(
      <>
        <AchievementContext.Provider value={first}>
          <Editor requestPublish={vi.fn()} />
        </AchievementContext.Provider>
        <AchievementContext.Provider value={second}>
          <Editor requestPublish={vi.fn()} />
        </AchievementContext.Provider>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Remove first' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove second' })).toBeInTheDocument();
  });
});
