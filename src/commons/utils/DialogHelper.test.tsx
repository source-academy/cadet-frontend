import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { closeDialog, promisifyDialog, showDialog, showSimpleConfirmDialog } from './DialogHelper';

type Props = {
  message: string;
  onConfirm: () => void;
};

function TestDialog({ message, onConfirm }: Props) {
  return <button onClick={onConfirm}>{message}</button>;
}

afterEach(async () => {
  await act(async () => closeDialog());
});

test('shows a dialog before the functional host has mounted and closes it once', async () => {
  const onClose = vi.fn();
  await act(async () => showDialog(<p>First dialog</p>, onClose));
  expect(screen.getByText('First dialog')).toBeInTheDocument();

  await act(async () => closeDialog());
  await act(async () => closeDialog());

  expect(screen.queryByText('First dialog')).not.toBeInTheDocument();
  expect(onClose).toHaveBeenCalledOnce();
});

test('replaces the displayed dialog and calls only the current close callback', async () => {
  const firstClose = vi.fn();
  const secondClose = vi.fn();
  await act(async () => showDialog(<p>First dialog</p>, firstClose));
  await act(async () => showDialog(<p>Second dialog</p>, secondClose));

  expect(screen.queryByText('First dialog')).not.toBeInTheDocument();
  expect(screen.getByText('Second dialog')).toBeInTheDocument();

  await act(async () => closeDialog());
  expect(firstClose).not.toHaveBeenCalled();
  expect(secondClose).toHaveBeenCalledOnce();
});

test('promisifyDialog accepts a function component and closes it after resolving', async () => {
  let result!: Promise<string>;
  await act(async () => {
    result = promisifyDialog<Props, string>(TestDialog, resolve => ({
      message: 'Confirm result',
      onConfirm: () => resolve('confirmed'),
    }));
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm result' }));

  await expect(result).resolves.toBe('confirmed');
  await waitFor(() => expect(screen.queryByText('Confirm result')).not.toBeInTheDocument());
});

test('closing a promisified dialog rejects its promise without closing twice', async () => {
  let result!: Promise<string>;
  await act(async () => {
    result = promisifyDialog<Props, string>(TestDialog, () => ({
      message: 'Cancel result',
      onConfirm: vi.fn(),
    }));
  });
  const rejected = expect(result).rejects.toBeUndefined();
  await act(async () => closeDialog());

  await rejected;
  expect(screen.queryByText('Cancel result')).not.toBeInTheDocument();
});

test('the existing confirmation helper still resolves the selected choice', async () => {
  let result!: Promise<boolean>;
  await act(async () => {
    result = showSimpleConfirmDialog({ title: 'Confirm action', contents: 'Continue?' });
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Yes' }));

  await expect(result).resolves.toBe(true);
  await waitFor(() => expect(screen.queryByText('Continue?')).not.toBeInTheDocument());
});
