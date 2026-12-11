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
  private readonly readyHandlers = new Set<() => void>();
  private readonly errorHandlers = new Set<(message: string) => void>();

  constructor(_conduit: IConduit, [channel]: IChannel<any>[]) {
    this.channel = channel as IChannel<GameChannelMessage>;
    this.channel.subscribe(message => {
      if (message.type === 'ready') {
        for (const handler of [...this.readyHandlers]) {
          handler();
        }
      } else if (message.type === 'error') {
        for (const handler of [...this.errorHandlers]) {
          handler(message.message);
        }
      } else if (message.type === 'commands') {
        for (const handler of [...this.handlers]) {
          handler(message);
        }
      }
    });
  }

  send(message: GameHostMessage): void {
    this.channel.send(message);
  }

  /** The module reports that it has loaded; this is the time to send `init`. */
  onReady(handler: () => void): void {
    this.readyHandlers.add(handler);
  }

  /** The student's code failed; the module still answers with its batch of commands. */
  onError(handler: (message: string) => void): void {
    this.errorHandlers.add(handler);
  }

  subscribe(handler: (batch: GameCommandBatch) => void): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }
}
