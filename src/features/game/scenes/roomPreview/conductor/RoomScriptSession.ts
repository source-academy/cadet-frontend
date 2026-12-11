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

function withinTime<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} within ${ms} ms.`)), ms);
    promise.then(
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

  static async start<TObject>(options: RoomScriptSessionOptions<TObject>) {
    const files: Record<string, string> = { [ENTRY_POINT]: withRegistrations(options.studentCode) };
    const evaluatorUrl = URL.createObjectURL(await (await fetch(options.evaluatorPath)).blob());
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

    try {
      await moduleLoaderPlugin.onModuleDirectoryURLChange(options.modulesDirectoryUrl);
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

      await withinTime(
        link.start(ENTRY_POINT),
        options.startBudgetMs ?? DEFAULT_START_BUDGET_MS,
        'The room script did not finish starting',
      );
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
