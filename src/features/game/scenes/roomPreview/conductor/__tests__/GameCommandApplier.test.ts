import { describe, expect, it, type Mock, vi } from 'vitest';

import { GameCommandApplier, type RoomScene } from '../GameCommandApplier';

type FakeObject = { name: string; x: number; y: number; alpha: number; inScene: boolean };

function setup() {
  const images = new Set<string>();
  const sounds = new Set<string>();
  const created: FakeObject[] = [];
  const removers: Record<string, Mock<() => void>> = {};
  const callbacks: Record<string, () => void> = {};
  const played: string[] = [];

  const scene: RoomScene<FakeObject> = {
    hasImage: key => images.has(key),
    hasSound: key => sounds.has(key),
    registerImage: key => images.add(key),
    registerSound: key => sounds.add(key),
    createImage: (x, y, key) => {
      const obj = { name: key, x, y, alpha: 1, inScene: false };
      created.push(obj);
      return obj;
    },
    createText: (x, y, text) => {
      const obj = { name: text, x, y, alpha: 1, inScene: false };
      created.push(obj);
      return obj;
    },
    addToScene: obj => {
      obj.inScene = true;
    },
    destroy: obj => {
      obj.inScene = false;
    },
    setPosition: (obj, x, y) => {
      obj.x = x;
      obj.y = y;
    },
    setAlpha: (obj, alpha) => {
      obj.alpha = alpha;
    },
    playSound: key => played.push(key),
    addObjectListener: (obj, event, callback) => {
      const name = `${obj.name}:${event}`;
      callbacks[name] = callback;
      removers[name] = vi.fn<() => void>();
      return removers[name];
    },
    addKeyListener: (key, event, callback) => {
      const name = `key ${key}:${event}`;
      callbacks[name] = callback;
      removers[name] = vi.fn<() => void>();
      return removers[name];
    },
  };
  const fired = vi.fn();
  const errors: Error[] = [];
  const applier = new GameCommandApplier(scene, fired, error => errors.push(error));
  return { applier, created, errors, fired, callbacks, removers, played };
}

describe(GameCommandApplier, () => {
  it('creates, places and shows objects', () => {
    const { applier, created } = setup();

    applier.apply([
      { type: 'load_image', key: 'bg', url: 'bg.png' },
      { type: 'create_image', id: 0, x: 1, y: 2, assetKey: 'bg' },
      { type: 'create_text', id: 1, x: 3, y: 4, text: 'hi' },
      { type: 'set_position', id: 0, x: 10, y: 20 },
      { type: 'set_alpha', id: 1, alpha: 0.5 },
      { type: 'add', id: 0 },
    ]);

    expect(created).toEqual([
      { name: 'bg', x: 10, y: 20, alpha: 1, inScene: true },
      { name: 'hi', x: 3, y: 4, alpha: 0.5, inScene: false },
    ]);
  });

  it('reports a command that cannot be applied and still applies the rest', () => {
    const { applier, created, errors } = setup();

    applier.apply([
      { type: 'create_image', id: 0, x: 0, y: 0, assetKey: 'missing' },
      { type: 'set_position', id: 7, x: 0, y: 0 },
      { type: 'play_sound', key: 'nothing' },
      { type: 'create_text', id: 1, x: 0, y: 0, text: 'still here' },
    ]);

    expect(errors.map(error => error.message)).toEqual([
      'missing is not associated with any image',
      'No game object with id 7',
      'nothing is not associated with any sound',
    ]);
    expect(created.map(obj => obj.name)).toEqual(['still here']);
  });

  it('plays only sounds that were loaded', () => {
    const { applier, played, errors } = setup();

    applier.apply([
      { type: 'load_sound', key: 'ding', url: 'ding.mp3' },
      { type: 'play_sound', key: 'ding' },
    ]);

    expect(played).toEqual(['ding']);
    expect(errors).toEqual([]);
  });

  it('forgets a destroyed object', () => {
    const { applier, errors } = setup();

    applier.apply([
      { type: 'create_text', id: 0, x: 0, y: 0, text: 'a' },
      { type: 'destroy', id: 0 },
      { type: 'add', id: 0 },
    ]);

    expect(errors.map(error => error.message)).toEqual(['No game object with id 0']);
  });

  it('tells the host which listener fired, and stops when it is removed', () => {
    const { applier, fired, callbacks, removers } = setup();

    applier.apply([
      { type: 'create_text', id: 0, x: 0, y: 0, text: 'btn' },
      { type: 'add_listener', listenerId: 5, id: 0, event: 'pointerdown' },
      { type: 'add_keyboard_listener', listenerId: 6, key: 'SPACE', event: 'down' },
    ]);
    callbacks['btn:pointerdown']();
    callbacks['key SPACE:down']();
    expect(fired.mock.calls).toEqual([[5], [6]]);

    applier.apply([{ type: 'remove_listener', listenerId: 5 }]);
    expect(removers['btn:pointerdown']).toHaveBeenCalledTimes(1);
    expect(removers['key SPACE:down']).not.toHaveBeenCalled();
  });

  it('removes every listener when disposed', () => {
    const { applier, removers } = setup();

    applier.apply([
      { type: 'add_keyboard_listener', listenerId: 0, key: 'A', event: 'down' },
      { type: 'add_keyboard_listener', listenerId: 1, key: 'B', event: 'down' },
    ]);
    applier.dispose();

    expect(removers['key A:down']).toHaveBeenCalledTimes(1);
    expect(removers['key B:down']).toHaveBeenCalledTimes(1);
  });
});
