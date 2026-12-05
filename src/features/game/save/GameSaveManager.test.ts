import { afterAll, beforeEach, expect, test, vi } from 'vitest';

import GameSaveManager from './GameSaveManager';
import { loadData, saveData } from './GameSaveRequests';

const { emptySave } = vi.hoisted(() => {
  vi.stubGlobal('Phaser', { GameObjects: { BitmapText: { ALIGN_CENTER: 1 } } });
  return {
    emptySave: {
      gameSaveStates: {},
      userSaveState: {
        settings: { bgmVolume: 1, sfxVolume: 1, skipConfirm: true },
        recentlyPlayedCheckpoint: [-1, -1] as [number, number],
        collectibles: [],
        largestCompletedChapter: -1,
      },
    },
  };
});

vi.mock('../scenes/gameManager/GameManager', () => ({ default: class GameManager {} }));
vi.mock('../SourceAcademyGame', () => ({
  default: { getInstance: () => ({ getCurrentSceneRef: () => null }) },
}));
vi.mock('./GameSaveHelper', () => ({
  createEmptySaveState: () => structuredClone(emptySave),
  createEmptyGameSaveState: vi.fn(),
  gameStateToJson: vi.fn(),
}));
vi.mock('./GameSaveRequests', () => ({ loadData: vi.fn(), saveData: vi.fn() }));

beforeEach(() => vi.resetAllMocks());
afterAll(() => vi.unstubAllGlobals());

test('prevents every save path from overwriting progress after loading fails', async () => {
  const manager = new GameSaveManager();
  vi.mocked(loadData).mockRejectedValue(new Error('Invalid save'));
  await expect(manager.loadLastSaveState()).rejects.toThrow('Invalid save');
  await expect(manager.saveSettings(emptySave.userSaveState.settings)).rejects.toThrow(
    'load successfully',
  );
  await expect(manager.saveGame()).rejects.toThrow('load successfully');
  await expect(manager.saveChapterComplete(1)).rejects.toThrow('load successfully');
  expect(saveData).not.toHaveBeenCalled();
});

test('allows writes after a successful load and blocks them after a failed reload', async () => {
  const manager = new GameSaveManager();
  vi.mocked(loadData).mockResolvedValue(structuredClone(emptySave));
  await manager.loadLastSaveState();
  const settings = { bgmVolume: 0.5, sfxVolume: 0.2, skipConfirm: false };
  await manager.saveSettings(settings);
  expect(saveData).toHaveBeenCalledTimes(1);
  expect(manager.getSettings()).toEqual(settings);
  vi.mocked(loadData).mockRejectedValue(new Error('Invalid save'));
  await expect(manager.loadLastSaveState()).rejects.toThrow();
  await expect(manager.saveSettings(emptySave.userSaveState.settings)).rejects.toThrow();
  expect(saveData).toHaveBeenCalledTimes(1);
  expect(manager.getSettings()).toEqual(settings);
});

test('keeps simulator settings in memory without loading or overwriting the remote save', async () => {
  const manager = new GameSaveManager('memory');
  await manager.loadLastSaveState();
  const settings = { bgmVolume: 0.25, sfxVolume: 0, skipConfirm: false };
  await manager.saveSettings(settings);
  expect(manager.getSettings()).toEqual(settings);
  expect(loadData).not.toHaveBeenCalled();
  expect(saveData).not.toHaveBeenCalled();
});
