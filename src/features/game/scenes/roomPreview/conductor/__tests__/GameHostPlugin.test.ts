import { describe, expect, it, vi } from 'vitest';

import { GameHostPlugin } from '../GameHostPlugin';
import { GAME_CHANNEL_ID, type GameChannelMessage } from '../protocol';

function setup() {
  let receive: (message: GameChannelMessage) => void = () => {};
  const channel = {
    send: vi.fn(),
    subscribe: vi.fn((subscriber: (message: GameChannelMessage) => void) => {
      receive = subscriber;
    }),
    unsubscribe: vi.fn(),
    close: vi.fn(),
    name: GAME_CHANNEL_ID,
  };
  const plugin = new GameHostPlugin({} as never, [channel] as never);
  return { plugin, channel, receive: (message: GameChannelMessage) => receive(message) };
}

describe(GameHostPlugin, () => {
  it('attaches to the game channel', () => {
    expect(GameHostPlugin.channelAttach).toEqual([GAME_CHANNEL_ID]);
  });

  it('sends host messages over the channel', () => {
    const { plugin, channel } = setup();
    plugin.send({ type: 'flush' });
    expect(channel.send).toHaveBeenCalledWith({ type: 'flush' });
  });

  it('passes command batches to subscribers until they unsubscribe', () => {
    const { plugin, receive } = setup();
    const handler = vi.fn();
    const unsubscribe = plugin.subscribe(handler);

    receive({ type: 'commands', commands: [{ type: 'add', id: 0 }] });
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    receive({ type: 'commands', commands: [] });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('tells its subscribers when the module reports that it has loaded', () => {
    const { plugin, receive } = setup();
    const ready = vi.fn();
    plugin.onReady(ready);

    receive({ type: 'ready' });

    expect(ready).toHaveBeenCalledTimes(1);
  });

  it("passes on the error of the student's code", () => {
    const { plugin, receive } = setup();
    const onError = vi.fn();
    plugin.onError(onError);

    receive({ type: 'error', message: 'boom' });

    expect(onError).toHaveBeenCalledWith('boom');
  });

  it('ignores messages that are meant for the module', () => {
    const { plugin, receive } = setup();
    const handler = vi.fn();
    plugin.subscribe(handler);

    receive({ type: 'flush' });
    receive({ type: 'event', listenerId: 1 });

    expect(handler).not.toHaveBeenCalled();
  });
});
