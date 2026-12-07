import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import ControlBarSaveButton from './ControlBarSaveButton';

test('renders save button', () => {
  render(<ControlBarSaveButton key="save" onClickSave={vi.fn()} />);
  expect(screen.getByText('Save')).toBeDefined();
});

test('renders save button with unsaved changes', () => {
  render(<ControlBarSaveButton key="save" hasUnsavedChanges onClickSave={vi.fn()} />);
  expect(screen.getByText('Save')).toBeDefined();
});

test('renders disabled save button', () => {
  render(<ControlBarSaveButton key="save" isDisabled onClickSave={vi.fn()} />);
  const button = screen.getByRole('button');
  expect(button).toBeDefined();
});
