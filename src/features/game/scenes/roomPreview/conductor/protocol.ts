// Mirrors src/bundles/game/src/protocol.ts of source-academy/modules; the two must change together.
export const GAME_CHANNEL_ID = 'sourceacademy-game-channel';

/** A game object the student holds. The Phaser object itself stays with the host. */
export type GameObjectId = number;

export type GameObjectKind = 'image' | 'text';

export type GameCommand =
  | { type: 'load_image'; key: string; url: string }
  | { type: 'load_sound'; key: string; url: string }
  | { type: 'create_image'; id: GameObjectId; x: number; y: number; assetKey: string }
  | { type: 'create_text'; id: GameObjectId; x: number; y: number; text: string }
  | { type: 'add'; id: GameObjectId }
  | { type: 'destroy'; id: GameObjectId }
  | { type: 'set_position'; id: GameObjectId; x: number; y: number }
  | { type: 'set_alpha'; id: GameObjectId; alpha: number }
  | { type: 'play_sound'; key: string }
  | { type: 'add_listener'; listenerId: number; id: GameObjectId; event: string }
  | { type: 'add_keyboard_listener'; listenerId: number; key: string | number; event: string }
  | { type: 'remove_listener'; listenerId: number };

/** Sent by the module to the host: everything the student's code did since the last batch. */
export type GameCommandBatch = { type: 'commands'; commands: GameCommand[] };

/** Sent by the module when it has loaded; the host answers with `init`. */
export type GameReadyMessage = { type: 'ready' };

/** Sent by the host in answer to `ready`. */
export type GameInitMessage = {
  type: 'init';
  screenSize: { x: number; y: number };
  screenDisplaySize: { x: number; y: number };
  /** `prepend_remote_url(key)` is this followed by `key` without its leading slash. */
  remotePathPrefix: string;
};

/** Sent by the host after it has evaluated a chunk such as `update();`. */
export type GameFlushMessage = { type: 'flush' };

/** Sent by the host when a listener the module registered fires. */
export type GameEventMessage = { type: 'event'; listenerId: number };

/** The functions of the student's program that the host calls. */
export type RoomScriptName = 'preload' | 'create' | 'update';

/** Sent by the host to call one of the functions the program registered with `register_room_script`. */
export type GameCallMessage = { type: 'call'; name: RoomScriptName };

/** Sent by the module, before the batch of commands, when the student's code failed. */
export type GameErrorMessage = { type: 'error'; message: string };

export type GameHostMessage =
  | GameInitMessage
  | GameFlushMessage
  | GameEventMessage
  | GameCallMessage;

export type GameChannelMessage =
  | GameCommandBatch
  | GameReadyMessage
  | GameErrorMessage
  | GameHostMessage;
