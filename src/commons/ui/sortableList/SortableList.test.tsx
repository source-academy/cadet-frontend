import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import SortableList from './SortableList';

test('renders caller-provided item content while retaining sortable identifiers', () => {
  render(
    <SortableList
      items={['file-a', 'file-b']}
      onSortEnd={vi.fn()}
      renderItem={id => <span>Label for {id}</span>}
    />,
  );
  expect(screen.getByText('Label for file-a')).toBeInTheDocument();
  expect(screen.getByText('Label for file-b')).toBeInTheDocument();
});
