import * as Phaser from 'phaser';

import type { RoomScene } from './GameCommandApplier';

export type RoomObject =
  | Phaser.GameObjects.Sprite
  | Phaser.GameObjects.Text
  | Phaser.GameObjects.Rectangle
  | Phaser.GameObjects.Ellipse
  | Phaser.GameObjects.Container;

type Flippable = Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;
type HasOrigin = Exclude<RoomObject, Phaser.GameObjects.Container>;

/** The assets that the student's `load_*` calls registered, which `RoomPreview` loads in `create()`. */
export type RoomAssetMaps = {
  images: Map<string, string>;
  sounds: Map<string, string>;
  spritesheets: Map<string, [string, object]>;
};

export type PhaserRoomSceneOptions = {
  /** Creates the award object, with the verification tag for an award the student has earned. */
  createAward: (x: number, y: number, awardKey: string) => Phaser.GameObjects.Sprite;
};

export function createPhaserRoomScene(
  scene: Phaser.Scene,
  assets: RoomAssetMaps,
  options: PhaserRoomSceneOptions,
): RoomScene<RoomObject> {
  return {
    hasImage: key => assets.images.has(key) || assets.spritesheets.has(key),
    hasSound: key => assets.sounds.has(key),
    registerImage: (key, url) => assets.images.set(key, url),
    registerSound: (key, url) => assets.sounds.set(key, url),
    registerSpritesheet: (key, url, config) => assets.spritesheets.set(key, [url, config]),
    createImage: (x, y, key) => new Phaser.GameObjects.Sprite(scene, x, y, key),
    createText: (x, y, text, config) => new Phaser.GameObjects.Text(scene, x, y, text, config),
    createRect: (x, y, width, height, fill, alpha) =>
      new Phaser.GameObjects.Rectangle(scene, x, y, width, height, fill, alpha),
    createEllipse: (x, y, width, height, fill, alpha) =>
      new Phaser.GameObjects.Ellipse(scene, x, y, width, height, fill, alpha),
    createContainer: (x, y) => new Phaser.GameObjects.Container(scene, x, y),
    createAward: options.createAward,
    addToScene: obj => {
      scene.add.existing(obj);
    },
    addToContainer: (container, obj) => {
      (container as Phaser.GameObjects.Container).add(obj);
    },
    destroy: obj => obj.destroy(),
    setPosition: (obj, x, y) => {
      obj.setPosition(x, y);
    },
    setDisplaySize: (obj, x, y) => {
      obj.setDisplaySize(x, y);
    },
    setOrigin: (obj, x, y) => {
      (obj as HasOrigin).setOrigin(x, y);
    },
    setScale: (obj, x, y) => {
      obj.setScale(x, y);
    },
    setRotation: (obj, rad) => {
      obj.setRotation(rad);
    },
    setFlip: (obj, x, y) => {
      (obj as Flippable).setFlip(x, y);
    },
    setAlpha: (obj, alpha) => {
      obj.setAlpha(alpha);
    },
    setInteractive: (obj, config) => {
      obj.setInteractive(config);
    },
    addTween: (obj, config) => {
      scene.tweens.add({ targets: obj, ...config });
    },
    createAnim: config => {
      if (typeof scene.anims.create(config) === 'boolean') {
        throw new Error('The animation could not be created.');
      }
    },
    playAnim: (obj, key) => {
      (obj as Phaser.GameObjects.Sprite).play(key);
    },
    spritesheetFrames: key => scene.anims.generateFrameNumbers(key, {}),
    playSound: (key, config) => {
      scene.sound.play(key, config);
    },
    addObjectListener: (obj, event, callback) => {
      obj.addListener(event, callback);
      return () => {
        obj.removeListener(event, callback);
      };
    },
    addKeyListener: (key, event, callback) => {
      const keyObject = scene.input.keyboard!.addKey(key);
      keyObject.addListener(event, callback);
      return () => {
        keyObject.removeListener(event, callback);
      };
    },
  };
}
