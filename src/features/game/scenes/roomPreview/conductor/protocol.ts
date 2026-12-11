// Mirrors src/bundles/game/src/protocol.ts of source-academy/modules; the two must change together.
export const GAME_CHANNEL_ID = 'sourceacademy-game-channel';

/** A game object the student holds. The Phaser object itself stays with the host. */
export type GameObjectId = number;

export type GameObjectKind = 'image' | 'text' | 'rect' | 'ellipse' | 'container' | 'award';

/**
 * A configuration that the student built, as data. A function in it (a tween's `on_complete`) is
 * `{ $callback: listenerId }`, which the host turns into a function that sends an `event`; the
 * frames of a spritesheet are `{ $spritesheetFrames: key }`, which the host expands.
 */
export type ConfigValue =
  | number
  | string
  | boolean
  | null
  | ConfigValue[]
  | { [key: string]: ConfigValue };
export type ObjectConfig = { [key: string]: ConfigValue };

export type GameCommand =
  | { type: 'load_image'; key: string; url: string }
  | { type: 'load_sound'; key: string; url: string }
  | { type: 'load_spritesheet'; key: string; url: string; config: ObjectConfig }
  | { type: 'create_image'; id: GameObjectId; x: number; y: number; assetKey: string }
  | {
      type: 'create_text';
      id: GameObjectId;
      x: number;
      y: number;
      text: string;
      config: ObjectConfig;
    }
  | {
      type: 'create_rect' | 'create_ellipse';
      id: GameObjectId;
      x: number;
      y: number;
      width: number;
      height: number;
      fill: number;
      alpha: number;
    }
  | { type: 'create_container'; id: GameObjectId; x: number; y: number }
  | { type: 'create_award'; id: GameObjectId; x: number; y: number; awardKey: string }
  | { type: 'add'; id: GameObjectId }
  | { type: 'add_to_container'; container: GameObjectId; id: GameObjectId }
  | { type: 'destroy'; id: GameObjectId }
  | {
      type: 'set_position' | 'set_display_size' | 'set_origin' | 'set_scale';
      id: GameObjectId;
      x: number;
      y: number;
    }
  | { type: 'set_flip'; id: GameObjectId; x: boolean; y: boolean }
  | { type: 'set_alpha'; id: GameObjectId; alpha: number }
  | { type: 'set_rotation'; id: GameObjectId; rad: number }
  | { type: 'set_interactive' | 'add_tween'; id: GameObjectId; config: ObjectConfig }
  | { type: 'create_anim'; config: ObjectConfig }
  | { type: 'play_anim'; id: GameObjectId; key: string }
  | { type: 'play_sound'; key: string; config: ObjectConfig }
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
