import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { z } from 'zod';

import { defaultWorkspaceSettings, WorkspaceSettingsSchema } from '../WorkspaceSettingsContext';
import { readLocalStorage, useLocalStorageState } from './useLocalStorageState';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test('backs up invalid settings before the hook writes defaults', async () => {
  const original = JSON.stringify({ editorBinding: 'invalid' });
  localStorage.setItem('workspace-settings-test', original);
  const { result, unmount } = renderHook(() =>
    useLocalStorageState(
      'workspace-settings-test',
      defaultWorkspaceSettings,
      WorkspaceSettingsSchema,
    ),
  );
  expect(result.current[0]).toEqual(defaultWorkspaceSettings);
  expect(localStorage.getItem('workspace-settings-test.backup')).toBe(original);
  await waitFor(() =>
    expect(JSON.parse(localStorage.getItem('workspace-settings-test')!)).toEqual(
      defaultWorkspaceSettings,
    ),
  );
  unmount();
});

test('validates primitive cached values and retains older distinct backups', () => {
  localStorage.setItem('textbook-test.backup', 'older data');
  localStorage.setItem('textbook-test', '[]');
  expect(readLocalStorage('textbook-test', '/default', z.string())).toBe('/default');
  expect(localStorage.getItem('textbook-test.backup')).toBe('older data');
  expect(localStorage.getItem('textbook-test.backup.1')).toBe('[]');
});

test('blocks automatic writes when backing up invalid settings fails', () => {
  localStorage.setItem('quota-test', 'broken json');
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Quota exceeded');
  });
  const { unmount } = renderHook(() => useLocalStorageState('quota-test', '', z.string()));
  expect(write).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem('quota-test')).toBe('broken json');
  unmount();
});
