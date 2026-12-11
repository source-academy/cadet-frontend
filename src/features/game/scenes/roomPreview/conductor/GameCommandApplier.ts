import type { GameCommand, GameObjectId } from './protocol';

/** What the applier needs from the room. `TObject` is the engine's own game object type. */
export type RoomScene<TObject> = {
  hasImage(key: string): boolean;
  hasSound(key: string): boolean;
  registerImage(key: string, url: string): void;
  registerSound(key: string, url: string): void;
  createImage(x: number, y: number, key: string): TObject;
  createText(x: number, y: number, text: string): TObject;
  addToScene(obj: TObject): void;
  destroy(obj: TObject): void;
  setPosition(obj: TObject, x: number, y: number): void;
  setAlpha(obj: TObject, alpha: number): void;
  playSound(key: string): void;
  /** Returns a function that removes the listener. */
  addObjectListener(obj: TObject, event: string, callback: () => void): () => void;
  addKeyListener(key: string | number, event: string, callback: () => void): () => void;
};

/**
 * Applies the commands that the student's script recorded in its worker to the room. A command
 * that cannot be applied is reported and skipped; the rest of the batch still runs, because the
 * script that issued it has already moved on.
 */
export class GameCommandApplier<TObject> {
  private readonly objects = new Map<GameObjectId, TObject>();
  private readonly removers = new Map<number, () => void>();

  constructor(
    private readonly scene: RoomScene<TObject>,
    private readonly onListenerFired: (listenerId: number) => void,
    private readonly onError: (error: Error) => void,
  ) {}

  apply(commands: GameCommand[]): void {
    for (const command of commands) {
      try {
        this.applyOne(command);
      } catch (error) {
        this.onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  dispose(): void {
    for (const remove of this.removers.values()) {
      remove();
    }
    this.removers.clear();
    this.objects.clear();
  }

  private object(id: GameObjectId): TObject {
    const obj = this.objects.get(id);
    if (obj === undefined) {
      throw new Error(`No game object with id ${id}`);
    }
    return obj;
  }

  private applyOne(command: GameCommand): void {
    switch (command.type) {
      case 'load_image':
        this.scene.registerImage(command.key, command.url);
        break;
      case 'load_sound':
        this.scene.registerSound(command.key, command.url);
        break;
      case 'create_image':
        if (!this.scene.hasImage(command.assetKey)) {
          throw new Error(`${command.assetKey} is not associated with any image`);
        }
        this.objects.set(
          command.id,
          this.scene.createImage(command.x, command.y, command.assetKey),
        );
        break;
      case 'create_text':
        this.objects.set(command.id, this.scene.createText(command.x, command.y, command.text));
        break;
      case 'add':
        this.scene.addToScene(this.object(command.id));
        break;
      case 'destroy':
        this.scene.destroy(this.object(command.id));
        this.objects.delete(command.id);
        break;
      case 'set_position':
        this.scene.setPosition(this.object(command.id), command.x, command.y);
        break;
      case 'set_alpha':
        this.scene.setAlpha(this.object(command.id), command.alpha);
        break;
      case 'play_sound':
        if (!this.scene.hasSound(command.key)) {
          throw new Error(`${command.key} is not associated with any sound`);
        }
        this.scene.playSound(command.key);
        break;
      case 'add_listener':
        this.removers.set(
          command.listenerId,
          this.scene.addObjectListener(this.object(command.id), command.event, () =>
            this.onListenerFired(command.listenerId),
          ),
        );
        break;
      case 'add_keyboard_listener':
        this.removers.set(
          command.listenerId,
          this.scene.addKeyListener(command.key, command.event, () =>
            this.onListenerFired(command.listenerId),
          ),
        );
        break;
      case 'remove_listener':
        this.removers.get(command.listenerId)?.();
        this.removers.delete(command.listenerId);
        break;
    }
  }
}
