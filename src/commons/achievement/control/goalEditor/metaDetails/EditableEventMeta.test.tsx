import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import {
  type EventMeta,
  EventType,
  GoalType,
} from '../../../../../features/achievement/AchievementTypes';
import EditableEventMeta from './EditableEventMeta';

test('adding an event creates a new list without mutating the current goal', () => {
  const eventMeta: EventMeta = {
    type: GoalType.EVENT,
    eventNames: [EventType.ERROR],
    targetCount: 1,
  };
  Object.freeze(eventMeta.eventNames);
  Object.freeze(eventMeta);
  const changeMeta = vi.fn();
  render(<EditableEventMeta eventMeta={eventMeta} changeMeta={changeMeta} />);

  fireEvent.click(screen.getByRole('button', { name: 'Add Event' }));

  expect(changeMeta).toHaveBeenCalledWith({
    ...eventMeta,
    eventNames: [EventType.ERROR, EventType.RUN_CODE],
  });
  expect(eventMeta.eventNames).toEqual([EventType.ERROR]);
});
