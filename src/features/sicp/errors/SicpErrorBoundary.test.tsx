import { render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import SicpErrorBoundary from './SicpErrorBoundary';

const error = new Error('Failed to render textbook content');

function ThrowingChild(): never {
  throw error;
}

afterEach(() => vi.restoreAllMocks());

test('renders healthy children', () => {
  render(
    <SicpErrorBoundary>
      <p>Textbook content</p>
    </SicpErrorBoundary>,
  );
  expect(screen.getByText('Textbook content')).toBeInTheDocument();
  expect(screen.queryByTestId('sicp-unexpected-error')).not.toBeInTheDocument();
});

test('catches a child render error, shows the existing fallback and logs it', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { rerender } = render(
    <SicpErrorBoundary>
      <ThrowingChild />
    </SicpErrorBoundary>,
  );

  expect(screen.getByTestId('sicp-unexpected-error')).toBeInTheDocument();
  expect(log).toHaveBeenCalledWith(
    'Uncaught error:',
    error,
    expect.objectContaining({ componentStack: expect.any(String) }),
  );

  rerender(
    <SicpErrorBoundary>
      <p>New content</p>
    </SicpErrorBoundary>,
  );
  expect(screen.getByTestId('sicp-unexpected-error')).toBeInTheDocument();
  expect(screen.queryByText('New content')).not.toBeInTheDocument();
});
