import { compressToUTF16 } from 'lz-string';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { defaultState } from './ApplicationTypes';
import type { SavedState } from './storedState';
import { loadStoredState, saveState } from './storedState';

vi.mock('../utils/notifications/NotificationsHelper', () => ({ showWarningMessage: vi.fn() }));
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const mockShortDefaultState: SavedState = {
  session: {
    accessToken: defaultState.session.accessToken,
    refreshToken: defaultState.session.refreshToken,
    courseRegId: defaultState.session.courseRegId,
    role: defaultState.session.role,
    group: defaultState.session.group,
    name: defaultState.session.name,
    userId: defaultState.session.userId,
    courses: defaultState.session.courses,
    courseId: defaultState.session.courseId,
    courseName: defaultState.session.courseName,
    courseShortName: defaultState.session.courseShortName,
    viewable: defaultState.session.viewable,
    enableGame: defaultState.session.enableGame,
    enableAchievements: defaultState.session.enableAchievements,
    enableOverallLeaderboard: defaultState.session.enableOverallLeaderboard,
    enableContestLeaderboard: defaultState.session.enableContestLeaderboard,
    moduleHelpText: defaultState.session.moduleHelpText,
    assetsPrefix: defaultState.session.assetsPrefix,
    assessmentConfigurations: defaultState.session.assessmentConfigurations,
  },
  achievements: defaultState.achievement.achievements,
  featureFlags: defaultState.featureFlags.modifiedFlags,
  playgroundIsFolderModeEnabled: defaultState.workspaces.playground.isFolderModeEnabled,
  playgroundActiveEditorTabIndex: {
    value: defaultState.workspaces.playground.activeEditorTabIndex,
  },
  playgroundEditorTabs: defaultState.workspaces.playground.editorTabs,
};

describe('loadStoredState() function', () => {
  test('runs normally', () => {
    localStorage.setItem('storedState', compressToUTF16(JSON.stringify(mockShortDefaultState)));
    expect(loadStoredState()).toEqual(mockShortDefaultState);
    localStorage.removeItem('storedState');
  });
  test('returns undefined when there is no stored state', () => {
    localStorage.removeItem('storedState');
    expect(loadStoredState()).toBe(undefined);
  });
});

describe('saveState() function', () => {
  test('Runs normally', () => {
    saveState(defaultState);
    expect(localStorage.getItem('storedState')).toBe(
      compressToUTF16(JSON.stringify(mockShortDefaultState)),
    );
    localStorage.removeItem('storedState');
  });
});

test('backs up the original and recovers valid editor tabs while remapping the active tab', () => {
  const tab = { value: 'const keep = 1;', breakpoints: [], highlightedLines: [] };
  const stored = {
    ...mockShortDefaultState,
    session: { accessToken: 12 },
    featureFlags: [],
    playgroundEditorTabs: [null, tab],
    playgroundActiveEditorTabIndex: { value: 1 },
  };
  const original = compressToUTF16(JSON.stringify(stored));
  localStorage.setItem('storedState', original);
  expect(loadStoredState()).toMatchObject({
    session: {},
    featureFlags: {},
    playgroundEditorTabs: [tab],
    playgroundActiveEditorTabIndex: { value: 0 },
  });
  expect(localStorage.getItem('storedState.backup')).toBe(original);
  expect(localStorage.getItem('storedState')).toBe(original);
});

test('backs up undecodable data and incomplete objects instead of trusting them', () => {
  localStorage.setItem('storedState', compressToUTF16('not JSON'));
  expect(loadStoredState()).toBeUndefined();
  expect(localStorage.getItem('storedState.backup')).toBe(compressToUTF16('not JSON'));
  localStorage.setItem('storedState', compressToUTF16('{}'));
  expect(loadStoredState()?.session).toEqual({});
});

test('rejects invalid nested session settings and feature flag types', () => {
  const stored = {
    ...mockShortDefaultState,
    session: { courses: [{ courseId: '1' }] },
    featureFlags: { 'directory.language.enable': 'false' },
  };
  localStorage.setItem('storedState', compressToUTF16(JSON.stringify(stored)));
  expect(loadStoredState()).toMatchObject({ session: {}, featureFlags: {} });
});

test('revives persisted achievement dates', async () => {
  const { mockAchievements } = await import('../mocks/AchievementMocks');
  localStorage.setItem(
    'storedState',
    compressToUTF16(JSON.stringify({ ...mockShortDefaultState, achievements: mockAchievements })),
  );
  expect(loadStoredState()?.achievements).toEqual(mockAchievements);
});

test('recovers a usable single-file editor when every tab is invalid', () => {
  localStorage.setItem(
    'storedState',
    compressToUTF16(
      JSON.stringify({
        ...mockShortDefaultState,
        playgroundIsFolderModeEnabled: false,
        playgroundEditorTabs: [],
        playgroundActiveEditorTabIndex: { value: null },
      }),
    ),
  );
  expect(loadStoredState()).toMatchObject({
    playgroundActiveEditorTabIndex: { value: 0 },
    playgroundEditorTabs: [{ value: '', highlightedLines: [], breakpoints: [] }],
  });
});
