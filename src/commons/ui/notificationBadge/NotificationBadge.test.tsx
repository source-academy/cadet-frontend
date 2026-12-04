import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import NotificationBadge from './NotificationBadge';

test('renders caller-provided notifications and forwards removal without an application provider', async () => {
  const onRemove = vi.fn();
  render(
    <NotificationBadge
      notifications={[{ id: 'custom-id', message: <strong>Custom notification</strong> }]}
      onRemove={onRemove}
      hoverOpenDelay={0}
      hoverCloseDelay={0}
    />,
  );
  expect(screen.getByTestId('NotificationBadge')).toHaveTextContent('1');
  fireEvent.mouseEnter(screen.getByTestId('NotificationBadge').parentElement!);
  const message = await screen.findByText('Custom notification');
  fireEvent.click(message.closest('.bp6-tag')!.querySelector('button')!);
  expect(onRemove).toHaveBeenCalledExactlyOnceWith('custom-id');
});

test('supports an empty list and read-only counts', () => {
  const { rerender } = render(<NotificationBadge notifications={[]} />);
  expect(screen.queryByTestId('NotificationBadge')).not.toBeInTheDocument();
  rerender(<NotificationBadge notifications={[{ id: 1, message: 'Read only' }]} disableHover />);
  expect(screen.getByTestId('NotificationBadge')).toHaveTextContent('1');
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
