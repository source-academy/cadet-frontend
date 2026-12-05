import { compressToUTF16 } from 'lz-string';
import { describe, expect, test } from 'vitest';

import type { OverallState } from './ApplicationTypes';
import { defaultState } from './ApplicationTypes';
import { createStore } from './store';
import type { SavedState } from './storedState';

const mockChangedStoredState: SavedState = {
  achievements: [],
  featureFlags: {},
  session: {
    accessToken: 'yep',
    refreshToken: 'refresherOrb',
    role: undefined,
    name: 'Jeff',
    userId: 1,
    githubAccessToken: 'githubAccessToken',
  },
  playgroundIsFolderModeEnabled: true,
  playgroundActiveEditorTabIndex: {
    value: 1,
  },
  playgroundEditorTabs: [
    {
      filePath: '/playground/a.js',
      value: `import { square } from './b.js'; square(5);`,
      breakpoints: [],
      highlightedLines: [],
    },
    {
      filePath: '/playground/b.js',
      value: 'export const square = x => x * x;',
      breakpoints: [],
      highlightedLines: [],
    },
  ],
};

const mockChangedState: OverallState = {
  ...defaultState,
  session: {
    ...defaultState.session,
    accessToken: 'yep',
    refreshToken: 'refresherOrb',
    role: undefined,
    name: 'Jeff',
    userId: 1,
    githubAccessToken: 'githubAccessToken',
  },
  workspaces: {
    ...defaultState.workspaces,
    playground: {
      ...defaultState.workspaces.playground,
      isFolderModeEnabled: true,
      activeEditorTabIndex: 1,
      editorTabs: [
        {
          filePath: '/playground/a.js',
          value: `import { square } from './b.js'; square(5);`,
          breakpoints: [],
          highlightedLines: [],
        },
        {
          filePath: '/playground/b.js',
          value: 'export const square = x => x * x;',
          breakpoints: [],
          highlightedLines: [],
        },
      ],
    },
  },
};

describe('createStore() function', () => {
  test('has defaultState when initialised', () => {
    localStorage.removeItem('storedState');
    expect(createStore().getState()).toEqual(defaultState);
  });
  test('has correct getState() when called with storedState', () => {
    localStorage.setItem('storedState', compressToUTF16(JSON.stringify(mockChangedStoredState)));

    /**
     * Jest toEqual is unable to compare equality of functions (in the Octokit object).
     * Thus we simply check that it is defined when loading storedState.
     *
     * See https://github.com/facebook/jest/issues/8166
     */
    const received = createStore().getState() as any;
    const octokit = received.session.githubOctokitObject.octokit;
    delete received.session.githubOctokitObject.octokit;

    expect(received).toEqual(mockChangedState);
    expect(octokit).toBeDefined();
    localStorage.removeItem('storedState');
  });
});
