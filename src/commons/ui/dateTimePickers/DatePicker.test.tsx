import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import EditableDate from '../../achievement/control/goalEditor/EditableDate';
import DatePicker from './DatePicker';

test('invalid dates stay unselected across renders without triggering change callbacks', () => {
  const onChange = vi.fn();
  const { rerender } = render(
    <DatePicker value={new Date('malformed')} onChange={onChange} showTimePicker />,
  );
  expect(screen.getByRole('grid')).toBeInTheDocument();
  expect(screen.getAllByRole('spinbutton')).toHaveLength(3);
  screen
    .getAllByRole<HTMLInputElement>('spinbutton')
    .forEach(input => expect(Number(input.value)).toBe(0));
  rerender(<DatePicker value={new Date(Number.NaN)} onChange={onChange} showTimePicker />);
  expect(screen.getByRole('grid')).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
});

test('external values can transition between valid, invalid, and missing dates', () => {
  const onChange = vi.fn();
  const { rerender } = render(<DatePicker onChange={onChange} showTimePicker />);
  rerender(
    <DatePicker value={new Date(2026, 11, 4, 14, 15, 16)} onChange={onChange} showTimePicker />,
  );
  expect(screen.getByDisplayValue('14')).toBeInTheDocument();
  expect(screen.getByDisplayValue('15')).toBeInTheDocument();
  expect(screen.getByDisplayValue('16')).toBeInTheDocument();
  rerender(<DatePicker value={new Date(Number.NaN)} onChange={onChange} showTimePicker />);
  screen
    .getAllByRole<HTMLInputElement>('spinbutton')
    .forEach(input => expect(Number(input.value)).toBe(0));
  rerender(<DatePicker onChange={onChange} showTimePicker />);
  expect(screen.getByRole('grid')).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
});

test('an achievement date dialog opens normally when its stored date is invalid', async () => {
  const changeDate = vi.fn();
  render(<EditableDate type="Deadline" date={new Date(Number.NaN)} changeDate={changeDate} />);
  fireEvent.click(screen.getByRole('button', { name: 'Deadline' }));
  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  expect(screen.getByRole('grid')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Remove Deadline' }));
  expect(changeDate).toHaveBeenCalledWith(undefined);
});
