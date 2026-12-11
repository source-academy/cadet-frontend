import type { ConfigValue, GameCommand, GameObjectId, ObjectConfig } from './protocol';

/** What the applier needs from the room. `TObject` is the engine's own game object type. */
export type RoomScene<TObject> = {
  hasImage(key: string): boolean;
  hasSound(key: string): boolean;
  registerImage(key: string, url: string): void;
  registerSound(key: string, url: string): void;
  registerSpritesheet(key: string, url: string, config: ObjectConfig): void;
  createImage(x: number, y: number, key: string): TObject;
  createText(x: number, y: number, text: string, config: ObjectConfig): TObject;
  createRect(
    x: number,
    y: number,
    width: number,
    height: number,
    fill: number,
    alpha: number,
  ): TObject;
  createEllipse(
    x: number,
    y: number,
    width: number,
    height: number,
    fill: number,
    alpha: number,
  ): TObject;
  createContainer(x: number, y: number): TObject;
  createAward(x: number, y: number, awardKey: string): TObject;
  addToScene(obj: TObject): void;
  addToContainer(container: TObject, obj: TObject): void;
  destroy(obj: TObject): void;
  setPosition(obj: TObject, x: number, y: number): void;
  setDisplaySize(obj: TObject, x: number, y: number): void;
  setOrigin(obj: TObject, x: number, y: number): void;
  setScale(obj: TObject, x: number, y: number): void;
  setRotation(obj: TObject, rad: number): void;
  setFlip(obj: TObject, x: boolean, y: boolean): void;
  setAlpha(obj: TObject, alpha: number): void;
  setInteractive(obj: TObject, config: ObjectConfig): void;
  addTween(obj: TObject, config: ObjectConfig): void;
  createAnim(config: ObjectConfig): void;
  playAnim(obj: TObject, key: string): void;
  /** The frame configs of all frames of a loaded spritesheet. */
  spritesheetFrames(key: string): unknown;
  playSound(key: string, config: ObjectConfig): void;
  /** Returns a function that removes the listener. */
  addObjectListener(obj: TObject, event: string, callback: () => void): () => void;
  addKeyListener(key: string | number, event: string, callback: () => void): () => void;
};

function isSpritesheetFrames(value: ConfigValue): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    '$spritesheetFrames' in value
  );
}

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

  /** Turns the callbacks and the spritesheet frames of a config back into what the engine needs. */
  private resolve(value: ConfigValue): unknown {
    if (Array.isArray(value)) {
      return value.flatMap(element => {
        const frames = isSpritesheetFrames(element) ? this.resolve(element) : undefined;
        return Array.isArray(frames) ? frames : [this.resolve(element)];
      });
    }
    if (typeof value !== 'object' || value === null) {
      return value;
    }
    if (typeof value.$callback === 'number') {
      const listenerId = value.$callback;
      return () => this.onListenerFired(listenerId);
    }
    if (typeof value.$spritesheetFrames === 'string') {
      return this.scene.spritesheetFrames(value.$spritesheetFrames);
    }
    return Object.fromEntries(
      Object.entries(value).map(([name, element]) => [name, this.resolve(element)]),
    );
  }

  private config(config: ObjectConfig): ObjectConfig {
    return this.resolve(config) as ObjectConfig;
  }

  private applyOne(command: GameCommand): void {
    const { scene } = this;
    switch (command.type) {
      case 'load_image':
        scene.registerImage(command.key, command.url);
        break;
      case 'load_sound':
        scene.registerSound(command.key, command.url);
        break;
      case 'load_spritesheet':
        scene.registerSpritesheet(command.key, command.url, command.config);
        break;
      case 'create_image':
        if (!scene.hasImage(command.assetKey)) {
          throw new Error(`${command.assetKey} is not associated with any image`);
        }
        this.objects.set(command.id, scene.createImage(command.x, command.y, command.assetKey));
        break;
      case 'create_text':
        this.objects.set(
          command.id,
          scene.createText(command.x, command.y, command.text, this.config(command.config)),
        );
        break;
      case 'create_rect':
        this.objects.set(
          command.id,
          scene.createRect(
            command.x,
            command.y,
            command.width,
            command.height,
            command.fill,
            command.alpha,
          ),
        );
        break;
      case 'create_ellipse':
        this.objects.set(
          command.id,
          scene.createEllipse(
            command.x,
            command.y,
            command.width,
            command.height,
            command.fill,
            command.alpha,
          ),
        );
        break;
      case 'create_container':
        this.objects.set(command.id, scene.createContainer(command.x, command.y));
        break;
      case 'create_award':
        this.objects.set(command.id, scene.createAward(command.x, command.y, command.awardKey));
        break;
      case 'add':
        scene.addToScene(this.object(command.id));
        break;
      case 'add_to_container':
        scene.addToContainer(this.object(command.container), this.object(command.id));
        break;
      case 'destroy':
        scene.destroy(this.object(command.id));
        this.objects.delete(command.id);
        break;
      case 'set_position':
        scene.setPosition(this.object(command.id), command.x, command.y);
        break;
      case 'set_display_size':
        scene.setDisplaySize(this.object(command.id), command.x, command.y);
        break;
      case 'set_origin':
        scene.setOrigin(this.object(command.id), command.x, command.y);
        break;
      case 'set_scale':
        scene.setScale(this.object(command.id), command.x, command.y);
        break;
      case 'set_rotation':
        scene.setRotation(this.object(command.id), command.rad);
        break;
      case 'set_flip':
        scene.setFlip(this.object(command.id), command.x, command.y);
        break;
      case 'set_alpha':
        scene.setAlpha(this.object(command.id), command.alpha);
        break;
      case 'set_interactive':
        scene.setInteractive(this.object(command.id), this.config(command.config));
        break;
      case 'add_tween':
        scene.addTween(this.object(command.id), this.config(command.config));
        break;
      case 'create_anim':
        scene.createAnim(this.config(command.config));
        break;
      case 'play_anim':
        scene.playAnim(this.object(command.id), command.key);
        break;
      case 'play_sound':
        if (!scene.hasSound(command.key)) {
          throw new Error(`${command.key} is not associated with any sound`);
        }
        scene.playSound(command.key, this.config(command.config));
        break;
      case 'add_listener':
        this.removers.set(
          command.listenerId,
          scene.addObjectListener(this.object(command.id), command.event, () =>
            this.onListenerFired(command.listenerId),
          ),
        );
        break;
      case 'add_keyboard_listener':
        this.removers.set(
          command.listenerId,
          scene.addKeyListener(command.key, command.event, () =>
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
