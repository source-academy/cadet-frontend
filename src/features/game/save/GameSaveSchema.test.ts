import { expect, test } from 'vitest';

import { FullSaveStateSchema, parseGameSaveResponse } from './GameSaveSchema';

const save = {
  gameSaveStates: {
    '1': {
      lastCheckpointPlayed: 0,
      currentPhase: 'Explore',
      chapterNewlyCompleted: false,
      incompleteTasks: [],
      completedTasks: ['task'],
      completedObjectives: [],
      triggeredInteractions: [],
      triggeredStateChangeActions: [],
      quizScores: [['quiz', 2]],
    },
  },
  userSaveState: {
    settings: { bgmVolume: 1, sfxVolume: 0.5, skipConfirm: true },
    recentlyPlayedCheckpoint: [1, 0],
    collectibles: ['key'],
    largestCompletedChapter: -1,
  },
};

test('loads complete saves and retains progress and the new-player sentinel', () => {
  expect(parseGameSaveResponse({ courseRegistration: { gameStates: save } })).toEqual(save);
});

test.each([null, {}])('accepts the empty-save sentinel %j', gameStates => {
  expect(parseGameSaveResponse({ courseRegistration: { gameStates } })).toBeUndefined();
});

test.each([
  [],
  '',
  false,
  { userSaveState: {} },
  {
    ...save,
    userSaveState: {
      ...save.userSaveState,
      settings: { bgmVolume: 2, sfxVolume: 1, skipConfirm: true },
    },
  },
])('rejects malformed saves without mutating them', gameStates => {
  const before = JSON.stringify(gameStates);
  expect(() => parseGameSaveResponse({ courseRegistration: { gameStates } })).toThrow();
  expect(JSON.stringify(gameStates)).toBe(before);
});

test('rejects malformed envelopes, phases, checkpoint tuples and chapter keys', () => {
  expect(() => parseGameSaveResponse({ error: 'unavailable' })).toThrow();
  expect(
    FullSaveStateSchema.safeParse({ ...save, gameSaveStates: { nope: save.gameSaveStates[1] } })
      .success,
  ).toBe(false);
  expect(
    FullSaveStateSchema.safeParse({
      ...save,
      gameSaveStates: { '1': { ...save.gameSaveStates[1], currentPhase: 'Unknown' } },
    }).success,
  ).toBe(false);
  expect(
    FullSaveStateSchema.safeParse({
      ...save,
      userSaveState: { ...save.userSaveState, recentlyPlayedCheckpoint: [1] },
    }).success,
  ).toBe(false);
});
