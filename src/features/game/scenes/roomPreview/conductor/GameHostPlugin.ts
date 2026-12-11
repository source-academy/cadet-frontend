import type { IChannel, IConduit, IPlugin } from '@sourceacademy/conductor/conduit';

import {
  GAME_CHANNEL_ID,
  type GameChannelMessage,
  type GameCommandBatch,
  type GameHostMessage,
} from './protocol';

/** The host half of the `game` module: the channel to the module in the worker. */
export class GameHostPlugin implements IPlugin {
  readonly id = 'game-host';
  static readonly channelAttach = [GAME_CHANNEL_ID];

  private readonly channel: IChannel<GameChannelMessage>;
  private readonly handlers = new Set<(batch: GameCommandBatch) => void>();

  constructor(_conduit: IConduit, [channel]: IChannel<any>[]) {
    this.channel = channel as IChannel<GameChannelMessage>;
    this.channel.subscribe(message => {
      if (message.type !== 'commands') {
        return;
      }
      for (const handler of [...this.handlers]) {
        handler(message);
      }
    });
  }

  send(message: GameHostMessage): void {
    this.channel.send(message);
  }

  subscribe(handler: (batch: GameCommandBatch) => void): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }
}
