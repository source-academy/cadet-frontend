import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import ControlBarShareButton from './ControlBarShareButton';

function shareProps() {
  return {
    queryString: 'https://example.com/playground#program',
    shareLink: { status: 'idle' as const },
    handleGenerateLz: vi.fn(),
    handleShortenURL: vi.fn(),
    handleResetShareLink: vi.fn(),
  };
}

afterEach(() => vi.restoreAllMocks());

describe('ControlBarShareButton', () => {
  test('submits a custom keyword, shows loading and displays the generated link', async () => {
    const props = shareProps();
    const { rerender } = render(<ControlBarShareButton {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(props.handleGenerateLz).toHaveBeenCalledOnce();
    expect(props.handleResetShareLink).toHaveBeenCalledWith();
    const input = await screen.findByPlaceholderText('custom string (optional)');
    fireEvent.change(input, { target: { value: 'my-program' } });
    fireEvent.click(screen.getByRole('button', { name: 'Get Link' }));

    expect(props.handleShortenURL).toHaveBeenCalledWith('my-program');
    rerender(<ControlBarShareButton {...props} shareLink={{ status: 'generating' }} />);
    expect(screen.getByText('Generating Shareable Link...')).toBeInTheDocument();

    rerender(
      <ControlBarShareButton
        {...props}
        shareLink={{ status: 'ready', url: 'https://example.com/my-program' }}
      />,
    );
    expect(await screen.findByDisplayValue('https://example.com/my-program')).toHaveAttribute(
      'readonly',
    );
    expect(screen.queryByText('Generating Shareable Link...')).not.toBeInTheDocument();
  });

  test('resets the keyword and loading state when shortening fails', async () => {
    const props = shareProps();
    const { rerender } = render(<ControlBarShareButton {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    fireEvent.change(await screen.findByPlaceholderText('custom string (optional)'), {
      target: { value: 'taken' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Get Link' }));

    rerender(<ControlBarShareButton {...props} shareLink={{ status: 'generating' }} />);
    rerender(<ControlBarShareButton {...props} shareLink={{ status: 'failed' }} />);

    expect(await screen.findByPlaceholderText('custom string (optional)')).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: 'Get Link' }));
    expect(props.handleShortenURL).toHaveBeenLastCalledWith('');
    rerender(<ControlBarShareButton {...props} shareLink={{ status: 'generating' }} />);
    expect(screen.getByText('Generating Shareable Link...')).toBeInTheDocument();
  });

  test('selects the SICP link when the copy button is clicked', async () => {
    const props = shareProps();
    const select = vi.spyOn(HTMLInputElement.prototype, 'select');
    render(<ControlBarShareButton {...props} isSicp />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    const input = await screen.findByDisplayValue(props.queryString);
    const copyButton = input.parentElement?.querySelector('button');
    expect(copyButton).not.toBeNull();
    fireEvent.click(copyButton!);

    await waitFor(() => expect(select).toHaveBeenCalledOnce());
    expect(input).toHaveFocus();
    expect(props.handleShortenURL).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(input).toHaveValue(props.queryString);
  });
});
