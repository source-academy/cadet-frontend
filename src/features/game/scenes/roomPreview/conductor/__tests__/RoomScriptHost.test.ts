import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { GameCommand, GameCommandBatch, GameHostMessage } from '../protocol';
import { RoomScriptHost, type RoomScriptLink } from '../RoomScriptHost';

/** A worker that answers a message only when the test calls `answer`. */
function setup(budgetMs = 1000) {
  const handlers = new Set<(batch: GameCommandBatch) => void>();
  const sent: GameHostMessage[] = [];

  const link: RoomScriptLink = {
    send: message => {
      sent.push(message);
    },
    subscribe: handler => {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
  };
  const answer = (commands: GameCommand[] = []) =>
    handlers.forEach(handler => handler({ type: 'commands', commands }));

  const applied: GameCommand[][] = [];
  const errors: Error[] = [];
  const onTimeout = vi.fn();
  const host = new RoomScriptHost(link, commands => applied.push(commands), {
    budgetMs,
    onTimeout,
    onError: error => errors.push(error),
  });
  return { host, sent, answer, applied, errors, onTimeout };
}

const flushPromises = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe(RoomScriptHost, () => {
  it('asks the module to call a function and applies the commands it answers with', async () => {
    const { host, sent, answer, applied } = setup();

    const done = host.call('preload');
    await flushPromises();
    expect(sent).toEqual([{ type: 'call', name: 'preload' }]);
    expect(applied).toEqual([]);

    answer([{ type: 'load_image', key: 'k', url: 'u' }]);
    await done;

    expect(applied).toEqual([[{ type: 'load_image', key: 'k', url: 'u' }]]);
  });

  it('drops a frame tick while the previous operation has not finished', async () => {
    const { host, sent, answer } = setup();

    expect(host.tick()).toBe(true);
    await flushPromises();
    expect(host.tick()).toBe(false);
    expect(host.tick()).toBe(false);
    expect(sent).toEqual([{ type: 'call', name: 'update' }]);

    answer();
    await flushPromises();
    expect(host.tick()).toBe(true);
    await flushPromises();
    expect(sent).toHaveLength(2);
  });

  it('runs listener events after the operation in progress, in order, and applies their commands', async () => {
    const { host, sent, answer, applied } = setup();

    host.tick();
    await flushPromises();
    host.event(4);
    host.event(9);
    await flushPromises();
    expect(sent).toEqual([{ type: 'call', name: 'update' }]);

    answer([{ type: 'destroy', id: 0 }]);
    await flushPromises();
    answer([{ type: 'add', id: 1 }]);
    await flushPromises();
    answer([{ type: 'add', id: 2 }]);
    await flushPromises();

    expect(sent).toEqual([
      { type: 'call', name: 'update' },
      { type: 'event', listenerId: 4 },
      { type: 'event', listenerId: 9 },
    ]);
    expect(applied).toEqual([
      [{ type: 'destroy', id: 0 }],
      [{ type: 'add', id: 1 }],
      [{ type: 'add', id: 2 }],
    ]);
  });

  it('gives up on a worker that exceeds its budget, and refuses further work', async () => {
    const { host, onTimeout, errors } = setup(500);

    host.tick();
    await vi.advanceTimersByTimeAsync(500);

    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(errors.map(error => error.message)).toEqual([
      'The room script ran for more than 500 ms.',
    ]);
    expect(host.tick()).toBe(false);
    await expect(host.call('create')).rejects.toThrow('The room script was stopped.');
  });

  it('reports an error from applying a tick and keeps going', async () => {
    const errors: Error[] = [];
    const handlers = new Set<(batch: GameCommandBatch) => void>();
    const host = new RoomScriptHost(
      {
        send: () => {},
        subscribe: handler => {
          handlers.add(handler);
          return () => handlers.delete(handler);
        },
      },
      () => {
        throw new Error('cannot apply');
      },
      { budgetMs: 1000, onTimeout: vi.fn(), onError: error => errors.push(error) },
    );

    host.tick();
    await flushPromises();
    handlers.forEach(handler => handler({ type: 'commands', commands: [] }));
    await flushPromises();

    expect(errors.map(error => error.message)).toEqual(['cannot apply']);
    expect(host.tick()).toBe(true);
  });

  it('sends the init message straight away', () => {
    const { host, sent } = setup();
    host.init({
      type: 'init',
      screenSize: { x: 1, y: 2 },
      screenDisplaySize: { x: 3, y: 4 },
      remotePathPrefix: 'p/',
    });
    expect(sent).toHaveLength(1);
  });

  it('does not report a timeout for work that is cancelled by stop, and ignores later work', async () => {
    const { host, onTimeout, errors } = setup(500);

    host.tick();
    await flushPromises();
    host.stop();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onTimeout).not.toHaveBeenCalled();
    expect(errors).toEqual([]);
    expect(host.tick()).toBe(false);
    host.event(1);
    await flushPromises();
    expect(errors).toEqual([]);
  });
});
