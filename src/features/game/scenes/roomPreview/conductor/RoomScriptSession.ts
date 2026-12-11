import { createConductor } from '../../../../conductor/createConductor';
import { createRoomScriptLink } from './createRoomScriptLink';
import { GameCommandApplier, type RoomScene } from './GameCommandApplier';
import { GameHostPlugin } from './GameHostPlugin';
import type { GameInitMessage, RoomScriptName } from './protocol';
import { RoomScriptHost } from './RoomScriptHost';

export type RoomScriptSessionOptions<TObject> = {
  /** Where to fetch the Source evaluator that runs the student's program in a worker. */
  evaluatorPath: string;
  /** Url of `modules.json`, from which the `game` module is loaded. */
  modulesDirectoryUrl: string;
  studentCode: string;
  scene: RoomScene<TObject>;
  init: GameInitMessage;
  /** How long one chunk or event may run before the worker is given up on. */
  budgetMs?: number;
  onError: (error: Error) => void;
  /** What the student's program displays. */
  onOutput?: (message: string) => void;
};

const ENTRY_POINT = '/room.js';
const DEFAULT_BUDGET_MS = 5000;

const ROOM_SCRIPT_NAMES: RoomScriptName[] = ['preload', 'create', 'update'];

/**
 * A program with imports runs in a scope of its own, so later chunks cannot see its functions.
 * The program therefore registers the ones it defines with the `game` module, which calls them
 * when the host asks.
 */
function withRegistrations(studentCode: string): string {
  const defined = ROOM_SCRIPT_NAMES.filter(name =>
    new RegExp(`(^|[^\\w$.])function\\s+${name}\\s*\\(`).test(studentCode),
  );
  const registrations = defined.map(name => `register_room_script('${name}', ${name});`);
  return [
    `${studentCode}\n`,
    "import { register_room_script } from 'game';",
    ...registrations,
  ].join('\n');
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

    try {
      await link.start(ENTRY_POINT);
    } catch (error) {
      terminate();
      throw error;
    }
    return new RoomScriptSession(host, applier as GameCommandApplier<unknown>, terminate);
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
    this.applier.dispose();
    this.terminate();
  }
}
