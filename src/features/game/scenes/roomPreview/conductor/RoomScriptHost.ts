import type {
  GameCommand,
  GameCommandBatch,
  GameHostMessage,
  GameInitMessage,
  RoomScriptName,
} from './protocol';

/** The worker that runs the student's script, as the host sees it. */
export type RoomScriptLink = {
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
 * lowers its own frame rate and nothing piles up), while calls and listener events wait their
 * turn. Each operation is answered by the module with the commands it recorded, which go to
 * `apply`.
 */
export class RoomScriptHost {
  private pending = 0;
  private lane: Promise<void> = Promise.resolve();
  private dead = false;
  private stopped = false;
  private cancelActive?: () => void;
  private unsubscribeBatch?: () => void;

  constructor(
    private readonly link: RoomScriptLink,
    private readonly apply: (commands: GameCommand[]) => void,
    private readonly options: RoomScriptHostOptions,
  ) {}

  init(message: GameInitMessage): void {
    this.link.send(message);
  }

  /** Calls `preload`, `create` or `update` of the student's program, and applies what it did. */
  call(name: RoomScriptName): Promise<void> {
    return this.ask({ type: 'call', name });
  }

  /** Calls `update` unless the previous operation has not finished. Returns whether it ran. */
  tick(): boolean {
    if (this.dead || this.pending > 0) {
      return false;
    }
    this.call('update').catch(error => this.report(error));
    return true;
  }

  /** Lets the student's listener run. */
  event(listenerId: number): void {
    this.ask({ type: 'event', listenerId }).catch(error => this.report(error));
  }

  /** Gives up on what is running, without reporting it, and refuses further work. */
  stop(): void {
    this.stopped = true;
    this.dead = true;
    this.unsubscribeBatch?.();
    this.cancelActive?.();
  }

  private report(error: unknown): void {
    if (!this.stopped) {
      this.options.onError(toError(error));
    }
  }

  private ask(message: GameHostMessage): Promise<void> {
    return this.enqueue(async () => {
      const batch = this.nextBatch();
      this.link.send(message);
      this.apply((await batch).commands);
    });
  }

  private nextBatch(): Promise<GameCommandBatch> {
    return new Promise(resolve => {
      const unsubscribe = this.link.subscribe(batch => {
        unsubscribe();
        this.unsubscribeBatch = undefined;
        resolve(batch);
      });
      this.unsubscribeBatch = unsubscribe;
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
      const settle = () => {
        clearTimeout(timer);
        this.cancelActive = undefined;
      };
      this.cancelActive = () => {
        settle();
        resolve();
      };
      operation().then(
        value => {
          settle();
          resolve(value);
        },
        error => {
          settle();
          reject(error);
        },
      );
    });
  }
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
