import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { GameCommand, GameCommandBatch, GameHostMessage } from '../protocol';
import { RoomScriptHost, type RoomScriptLink } from '../RoomScriptHost';

type Deferred = { promise: Promise<void>; resolve: () => void; reject: (error: Error) => void };

function deferred(): Deferred {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** A worker that replies to `flush` and `event` with whatever batch the test has queued. */
function setup(budgetMs = 1000) {
  const handlers = new Set<(batch: GameCommandBatch) => void>();
  const sent: GameHostMessage[] = [];
  const chunks: string[] = [];
  const chunkResults: Deferred[] = [];
  const replies: GameCommand[][] = [];

  const link: RoomScriptLink = {
    runChunk: code => {
      chunks.push(code);
      const result = deferred();
      chunkResults.push(result);
      return result.promise;
    },
    send: message => {
      sent.push(message);
      if (message.type === 'flush' || message.type === 'event') {
        const commands = replies.shift() ?? [];
        queueMicrotask(() => handlers.forEach(handler => handler({ type: 'commands', commands })));
      }
    },
    subscribe: handler => {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
  };

  const applied: GameCommand[][] = [];
  const errors: Error[] = [];
  const onTimeout = vi.fn();
  const host = new RoomScriptHost(link, commands => applied.push(commands), {
    budgetMs,
    onTimeout,
    onError: error => errors.push(error),
  });
  return { host, sent, chunks, chunkResults, replies, applied, errors, onTimeout };
}

const flushPromises = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe(RoomScriptHost, () => {
  it('runs a chunk, asks the module for its commands and applies them', async () => {
    const { host, sent, chunks, chunkResults, replies, applied } = setup();
    replies.push([{ type: 'load_image', key: 'k', url: 'u' }]);

    const done = host.run('preload();');
    await flushPromises();
    expect(chunks).toEqual(['preload();']);
    expect(sent).toEqual([]);

    chunkResults[0].resolve();
    await done;

    expect(sent).toEqual([{ type: 'flush' }]);
    expect(applied).toEqual([[{ type: 'load_image', key: 'k', url: 'u' }]]);
  });

  it('drops a frame tick while the previous operation has not finished', async () => {
    const { host, chunks, chunkResults } = setup();

    expect(host.tick()).toBe(true);
    await flushPromises();
    expect(host.tick()).toBe(false);
    expect(host.tick()).toBe(false);
    expect(chunks).toEqual(['update();']);

    chunkResults[0].resolve();
    await flushPromises();
    expect(host.tick()).toBe(true);
    await flushPromises();
    expect(chunks).toEqual(['update();', 'update();']);
  });

  it('runs listener events after the operation in progress, in order, and applies their commands', async () => {
    const { host, sent, chunkResults, replies, applied } = setup();
    replies.push([{ type: 'destroy', id: 0 }], [{ type: 'add', id: 1 }], [{ type: 'add', id: 2 }]);

    host.tick();
    await flushPromises();
    host.event(4);
    host.event(9);
    await flushPromises();
    expect(sent).toEqual([]);

    chunkResults[0].resolve();
    await flushPromises();

    expect(sent).toEqual([
      { type: 'flush' },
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
    await expect(host.run('create();')).rejects.toThrow('The room script was stopped.');
  });

  it('reports an error from a tick and keeps going', async () => {
    const { host, chunkResults, errors } = setup();

    host.tick();
    await flushPromises();
    chunkResults[0].reject(new Error('NameError: x'));
    await flushPromises();

    expect(errors.map(error => error.message)).toEqual(['NameError: x']);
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
});
