import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';

import { editDevice, registerDevice } from '../../commons/sagas/RequestsSaga';
import RemoteExecutionDeviceDialog from './RemoteExecutionDeviceDialog';

vi.mock('src/commons/hooks/useAppDispatch', () => ({ useAppDispatch: () => vi.fn() }));
vi.mock('../../commons/sagas/RequestsSaga', () => ({
  editDevice: vi.fn(),
  registerDevice: vi.fn(),
}));
vi.mock('react-qr-reader', () => ({ QrReader: () => null }));

beforeEach(() => vi.clearAllMocks());

test('validates empty fields, then submits their current values', async () => {
  const onClose = vi.fn();
  render(<RemoteExecutionDeviceDialog isOpen onClose={onClose} />);
  const submit = await screen.findByRole('button', { name: 'Add' });

  fireEvent.click(submit);
  expect(registerDevice).not.toHaveBeenCalled();
  expect(submit).toBeDisabled();

  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'My EV3' } });
  fireEvent.change(screen.getByLabelText('Secret'), { target: { value: 'device-secret' } });
  fireEvent.click(submit);

  await waitFor(() =>
    expect(registerDevice).toHaveBeenCalledWith({
      title: 'My EV3',
      type: 'EV3',
      secret: 'device-secret',
    }),
  );
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});

test('edits a device using its initial values and the updated title', async () => {
  const device = { id: 42, title: 'Old name', type: 'EV3', secret: 'existing-secret' };
  render(<RemoteExecutionDeviceDialog isOpen onClose={vi.fn()} deviceToEdit={device} />);
  const name = await screen.findByLabelText('Name');
  expect(name).toHaveValue('Old name');
  expect(screen.getByLabelText('Secret')).toHaveValue('existing-secret');

  fireEvent.change(name, { target: { value: 'New name' } });
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

  await waitFor(() => expect(editDevice).toHaveBeenCalledWith({ id: 42, title: 'New name' }));
  expect(registerDevice).not.toHaveBeenCalled();
});
