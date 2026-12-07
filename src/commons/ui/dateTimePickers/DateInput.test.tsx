import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import DateInput from './DateInput';

const formatDate = (date: Date) => date.toISOString().slice(0, 10);
const parseDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? false : date;
};

describe('DateInput', () => {
  test('keeps an unfinished edit until the external value changes', () => {
    const props = { formatDate, parseDate, onChange: vi.fn(), value: '2026-12-04' };
    const { rerender } = render(<DateInput {...props} />);
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'unfinished' } });
    rerender(<DateInput {...props} />);
    expect(input).toHaveValue('unfinished');
    expect(props.onChange).not.toHaveBeenCalled();

    rerender(<DateInput {...props} value="2026-12-05" />);
    expect(input).toHaveValue('2026-12-05');

    rerender(<DateInput {...props} value={undefined} />);
    expect(input).toHaveValue('');
  });

  test('reports a valid typed date and validates unfinished input on blur', () => {
    const onChange = vi.fn();
    const onError = vi.fn();
    render(
      <DateInput
        formatDate={formatDate}
        parseDate={parseDate}
        onChange={onChange}
        onError={onError}
      />,
    );
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: '2026-12-04' } });
    expect(onChange).toHaveBeenCalledWith('2026-12-04T00:00:00.000Z');

    fireEvent.change(input, { target: { value: 'unfinished' } });
    fireEvent.blur(input);
    expect(onError).toHaveBeenCalledOnce();
  });
});
