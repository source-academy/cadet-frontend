import { afterAll, expect, test, vi } from 'vitest';

import Entry from './Entry';

const { game, start, text } = vi.hoisted(() => {
  const start = vi.fn();
  const text = vi.fn();
  vi.stubGlobal('Phaser', {
    Scene: class Scene {
      scene = { start };
      add = { text };
      load = { image: vi.fn(), text: vi.fn(), bitmapFont: vi.fn() };
    },
    GameObjects: { BitmapText: { ALIGN_CENTER: 1 } },
  });
  return {
    start,
    text,
    game: {
      setCurrentSceneRef: vi.fn(),
      loadGameChapters: vi.fn(),
      loadRoomCode: vi.fn(),
      getSaveManager: () => ({
        loadLastSaveState: vi.fn().mockRejectedValue(new Error('Invalid save')),
      }),
      getSoundManager: () => ({ loadSoundAssetMap: vi.fn() }),
    },
  };
});

vi.mock('../../SourceAcademyGame', () => ({ default: { getInstance: () => game } }));
vi.mock('../../effects/LoadingScreen', () => ({ addLoadingScreen: vi.fn() }));

afterAll(() => vi.unstubAllGlobals());

test('waits for loading and stops scene creation visibly when the save is invalid', async () => {
  let finishLoading!: () => void;
  game.loadGameChapters.mockReturnValue(
    new Promise<void>(resolve => {
      finishLoading = resolve;
    }),
  );
  const entry = new Entry();
  entry.preload();
  const creation = entry.create();
  expect(start).not.toHaveBeenCalled();
  expect(text).not.toHaveBeenCalled();
  finishLoading();
  await creation;
  expect(text).toHaveBeenCalledWith(
    30,
    30,
    expect.stringContaining('saved progress has not been changed'),
  );
  expect(start).not.toHaveBeenCalled();
});
