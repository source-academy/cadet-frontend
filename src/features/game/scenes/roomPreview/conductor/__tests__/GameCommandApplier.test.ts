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
  const calls: unknown[][] = [];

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
    registerSpritesheet: (...args) => calls.push(['registerSpritesheet', ...args]),
    createRect: (...args) =>
      created[created.push({ name: 'rect', x: args[0], y: args[1], alpha: 1, inScene: false }) - 1],
    createEllipse: (...args) =>
      created[
        created.push({ name: 'ellipse', x: args[0], y: args[1], alpha: 1, inScene: false }) - 1
      ],
    createContainer: (x, y) =>
      created[created.push({ name: 'container', x, y, alpha: 1, inScene: false }) - 1],
    createAward: (x, y, key) =>
      created[created.push({ name: key, x, y, alpha: 1, inScene: false }) - 1],
    addToContainer: (container, obj) => calls.push(['addToContainer', container.name, obj.name]),
    setDisplaySize: (obj, x, y) => calls.push(['setDisplaySize', obj.name, x, y]),
    setOrigin: (obj, x, y) => calls.push(['setOrigin', obj.name, x, y]),
    setScale: (obj, x, y) => calls.push(['setScale', obj.name, x, y]),
    setRotation: (obj, rad) => calls.push(['setRotation', obj.name, rad]),
    setFlip: (obj, x, y) => calls.push(['setFlip', obj.name, x, y]),
    setInteractive: (obj, config) => calls.push(['setInteractive', obj.name, config]),
    addTween: (obj, config) => calls.push(['addTween', obj.name, config]),
    createAnim: config => calls.push(['createAnim', config]),
    playAnim: (obj, key) => calls.push(['playAnim', obj.name, key]),
    spritesheetFrames: key => [`frames of ${key}`],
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
  return { applier, created, errors, fired, callbacks, removers, played, calls };
}

describe(GameCommandApplier, () => {
  it('creates, places and shows objects', () => {
    const { applier, created } = setup();

    applier.apply([
      { type: 'load_image', key: 'bg', url: 'bg.png' },
      { type: 'create_image', id: 0, x: 1, y: 2, assetKey: 'bg' },
      { type: 'create_text', id: 1, x: 3, y: 4, text: 'hi', config: {} },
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
      { type: 'play_sound', key: 'nothing', config: {} },
      { type: 'create_text', id: 1, x: 0, y: 0, text: 'still here', config: {} },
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
      { type: 'play_sound', key: 'ding', config: {} },
    ]);

    expect(played).toEqual(['ding']);
    expect(errors).toEqual([]);
  });

  it('forgets a destroyed object', () => {
    const { applier, errors } = setup();

    applier.apply([
      { type: 'create_text', id: 0, x: 0, y: 0, text: 'a', config: {} },
      { type: 'destroy', id: 0 },
      { type: 'add', id: 0 },
    ]);

    expect(errors.map(error => error.message)).toEqual(['No game object with id 0']);
  });

  it('tells the host which listener fired, and stops when it is removed', () => {
    const { applier, fired, callbacks, removers } = setup();

    applier.apply([
      { type: 'create_text', id: 0, x: 0, y: 0, text: 'btn', config: {} },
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

  it('applies the commands for shapes, containers, awards and setters', () => {
    const { applier, created, calls, errors } = setup();

    applier.apply([
      { type: 'create_rect', id: 0, x: 1, y: 2, width: 3, height: 4, fill: 5, alpha: 1 },
      { type: 'create_container', id: 1, x: 0, y: 0 },
      { type: 'create_award', id: 2, x: 9, y: 9, awardKey: 'a1' },
      { type: 'add_to_container', container: 1, id: 0 },
      { type: 'set_display_size', id: 0, x: 10, y: 20 },
      { type: 'set_origin', id: 0, x: 0.5, y: 0.5 },
      { type: 'set_scale', id: 0, x: 2, y: 2 },
      { type: 'set_rotation', id: 0, rad: 1 },
      { type: 'set_flip', id: 0, x: true, y: false },
    ]);

    expect(errors).toEqual([]);
    expect(created.map(obj => obj.name)).toEqual(['rect', 'container', 'a1']);
    expect(calls).toEqual([
      ['addToContainer', 'container', 'rect'],
      ['setDisplaySize', 'rect', 10, 20],
      ['setOrigin', 'rect', 0.5, 0.5],
      ['setScale', 'rect', 2, 2],
      ['setRotation', 'rect', 1],
      ['setFlip', 'rect', true, false],
    ]);
  });

  it('turns the callbacks and spritesheet frames of a config back into what the engine needs', () => {
    const { applier, calls, fired, errors } = setup();

    applier.apply([
      { type: 'create_rect', id: 0, x: 0, y: 0, width: 1, height: 1, fill: 0, alpha: 1 },
      {
        type: 'add_tween',
        id: 0,
        config: {
          x: 100,
          nested: [{ onDone: { $callback: 3 } }],
          frames: [{ $spritesheetFrames: 'walk' }, { key: 'idle' }],
        },
      },
    ]);

    expect(errors).toEqual([]);
    const [, , config] = calls[0] as [string, string, any];
    expect(config.x).toBe(100);
    expect(config.frames).toEqual(['frames of walk', { key: 'idle' }]);
    config.nested[0].onDone();
    expect(fired).toHaveBeenCalledWith(3);
  });

  it('registers spritesheets and creates and plays animations', () => {
    const { applier, calls, errors } = setup();

    applier.apply([
      { type: 'load_spritesheet', key: 'walk', url: 'w.png', config: { frameWidth: 8 } },
      { type: 'create_anim', config: { key: 'walking' } },
    ]);

    expect(errors).toEqual([]);
    expect(calls).toEqual([
      ['registerSpritesheet', 'walk', 'w.png', { frameWidth: 8 }],
      ['createAnim', { key: 'walking' }],
    ]);
  });
});
