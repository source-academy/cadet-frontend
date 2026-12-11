import type { GameCommand, GameCommandBatch, GameHostMessage, GameInitMessage } from './protocol';

/** The worker that runs the student's script, as the host sees it. */
export type RoomScriptLink = {
  /** Runs a chunk of code (for example `update();`) and settles when the chunk has finished. */
  runChunk(code: string): Promise<void>;
  send(message: GameHostMessage): void;
  /** Returns a function that unsubscribes. */
  subscribe(handler: (batch: GameCommandBatch) => void): () => void;
};

export type RoomScriptHostOptions = {
  /** How long one chunk or event may run before the worker is given up on. */
  budgetMs: number;
  /** Called once when the budget was exceeded; the caller terminates the worker. */
  onTimeout: () => void;
  onError: (error: Error) => void;
};

/**
 * Drives the student's script from the game loop. The worker runs one thing at a time, so
 * everything goes through one lane: a frame tick is dropped when the lane is busy (a slow script
 * lowers its own frame rate and nothing piles up), while listener events and the script's own
 * chunks wait their turn. After each operation the host asks the module for the commands that
 * the operation recorded, and hands them to `apply`.
 */
export class RoomScriptHost {
  private pending = 0;
  private lane: Promise<void> = Promise.resolve();
  private dead = false;

  constructor(
    private readonly link: RoomScriptLink,
    private readonly apply: (commands: GameCommand[]) => void,
    private readonly options: RoomScriptHostOptions,
  ) {}

  init(message: GameInitMessage): void {
    this.link.send(message);
  }

  /** Runs a chunk such as `preload();` or the student's own program, and applies what it did. */
  run(code: string): Promise<void> {
    return this.enqueue(async () => {
      const batch = this.nextBatch();
      await this.link.runChunk(code);
      this.link.send({ type: 'flush' });
      this.apply((await batch).commands);
    });
  }

  /** Runs `update();` unless the previous operation has not finished. Returns whether it ran. */
  tick(): boolean {
    if (this.dead || this.pending > 0) {
      return false;
    }
    this.run('update();').catch(error => this.options.onError(toError(error)));
    return true;
  }

  /** Lets the student's listener run. The module reports what it did without being asked. */
  event(listenerId: number): void {
    this.enqueue(async () => {
      const batch = this.nextBatch();
      this.link.send({ type: 'event', listenerId });
      this.apply((await batch).commands);
    }).catch(error => this.options.onError(toError(error)));
  }

  private nextBatch(): Promise<GameCommandBatch> {
    return new Promise(resolve => {
      const unsubscribe = this.link.subscribe(batch => {
        unsubscribe();
        resolve(batch);
      });
    });
  }

  private enqueue(operation: () => Promise<void>): Promise<void> {
    if (this.dead) {
      return Promise.reject(new Error('The room script was stopped.'));
    }
    this.pending++;
    const result = this.lane.then(() => this.withinBudget(operation));
    this.lane = result.then(
      () => undefined,
      () => undefined,
    );
    return result.finally(() => {
      this.pending--;
    });
  }

  private withinBudget(operation: () => Promise<void>): Promise<void> {
    if (this.dead) {
      return Promise.reject(new Error('The room script was stopped.'));
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.dead = true;
        this.options.onTimeout();
        reject(new Error(`The room script ran for more than ${this.options.budgetMs} ms.`));
      }, this.options.budgetMs);
      operation().then(
        value => {
          clearTimeout(timer);
          resolve(value);
        },
        error => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  }
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
