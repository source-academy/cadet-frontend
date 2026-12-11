import { createConductor } from '../../../../conductor/createConductor';
import { createRoomScriptLink } from './createRoomScriptLink';
import { GameCommandApplier, type RoomScene } from './GameCommandApplier';
import { GameHostPlugin } from './GameHostPlugin';
import type { GameInitMessage, RoomScriptName } from './protocol';
import { RoomScriptHost } from './RoomScriptHost';
import { withRegistrations } from './withRegistrations';

export type RoomScriptSessionOptions<TObject> = {
  /** Where to fetch the Source evaluator that runs the student's program in a worker. */
  evaluatorPath: string;
  /** Url of `modules.json`, from which the `game` module is loaded. */
  modulesDirectoryUrl: string;
  studentCode: string;
  scene: RoomScene<TObject>;
  init: GameInitMessage;
  /** How long one call or event may run before the worker is given up on. */
  budgetMs?: number;
  /** How long loading the module and running the program's top level may take. */
  startBudgetMs?: number;
  onError: (error: Error) => void;
  /** What the student's program displays. */
  onOutput?: (message: string) => void;
};

const ENTRY_POINT = '/room.js';
const DEFAULT_BUDGET_MS = 5000;
const DEFAULT_START_BUDGET_MS = 30000;

function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

/**
 * The student's room script, running in a worker. `start` runs the program; then the game calls
 * `preload` and `create` and, every frame, `tick()` (which calls `update`).
 */
export class RoomScriptSession {
  private constructor(
    private readonly host: RoomScriptHost,
    private readonly applier: GameCommandApplier<unknown>,
    private readonly terminate: () => void,
  ) {}

  /** Rejects, and gives up on the worker, when starting takes longer than `startBudgetMs`. */
  static async start<TObject>(options: RoomScriptSessionOptions<TObject>) {
    const startBudgetMs = options.startBudgetMs ?? DEFAULT_START_BUDGET_MS;
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        controller.abort(
          new Error(`The room script did not finish starting within ${startBudgetMs} ms.`),
        ),
      startBudgetMs,
    );
    try {
      return await RoomScriptSession.setUp(options, controller.signal);
    } finally {
      clearTimeout(timer);
    }
  }

  private static async setUp<TObject>(
    options: RoomScriptSessionOptions<TObject>,
    signal: AbortSignal,
  ) {
    const files: Record<string, string> = { [ENTRY_POINT]: withRegistrations(options.studentCode) };
    const evaluatorUrl = URL.createObjectURL(
      await (await fetch(options.evaluatorPath, { signal })).blob(),
    );
    const { hostPlugin, conduit, moduleLoaderPlugin } = createConductor(
      evaluatorUrl,
      async fileName => files[fileName],
      async () => {},
    );
    let terminated = false;
    const terminate = () => {
      if (terminated) {
        return;
      }
      terminated = true;
      conduit.terminate();
      URL.revokeObjectURL(evaluatorUrl);
    };

    signal.addEventListener('abort', terminate, { once: true });
    try {
      await untilAborted(
        moduleLoaderPlugin.onModuleDirectoryURLChange(options.modulesDirectoryUrl),
        signal,
      );
      const gamePlugin = hostPlugin.registerPlugin(GameHostPlugin);
      const link = createRoomScriptLink(hostPlugin, gamePlugin, {
        onOutput: options.onOutput,
        onError: options.onError,
      });

      // The host and the applier refer to each other: events from the room go to the host, and
      // what the host receives goes to the applier.
      // eslint-disable-next-line prefer-const
      let host: RoomScriptHost;
      const applier = new GameCommandApplier(
        options.scene,
        listenerId => host.event(listenerId),
        options.onError,
      );
      host = new RoomScriptHost(link, commands => applier.apply(commands), {
        budgetMs: options.budgetMs ?? DEFAULT_BUDGET_MS,
        onTimeout: terminate,
        onError: options.onError,
      });
      gamePlugin.onError(message => options.onError(new Error(message)));
      gamePlugin.onReady(() => host.init(options.init));

      await untilAborted(link.start(ENTRY_POINT), signal);
      return new RoomScriptSession(host, applier as GameCommandApplier<unknown>, terminate);
    } catch (error) {
      terminate();
      throw error;
    }
  }

  /** Calls `preload` or `create` and applies what it did to the room. */
  call(name: RoomScriptName): Promise<void> {
    return this.host.call(name);
  }

  /** Calls `update` unless the previous call has not finished. Returns whether it ran. */
  tick(): boolean {
    return this.host.tick();
  }

  dispose(): void {
    this.host.stop();
    this.applier.dispose();
    this.terminate();
  }
}
