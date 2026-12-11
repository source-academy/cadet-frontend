import * as Phaser from 'phaser';

import type { RoomScene } from './GameCommandApplier';

export type RoomObject = Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;

/** The assets that the student's `load_*` calls registered, which `RoomPreview` loads in `create()`. */
export type RoomAssetMaps = {
  images: Map<string, string>;
  sounds: Map<string, string>;
  spritesheets: Map<string, [string, object]>;
};

export function createPhaserRoomScene(
  scene: Phaser.Scene,
  assets: RoomAssetMaps,
): RoomScene<RoomObject> {
  return {
    hasImage: key => assets.images.has(key) || assets.spritesheets.has(key),
    hasSound: key => assets.sounds.has(key),
    registerImage: (key, url) => assets.images.set(key, url),
    registerSound: (key, url) => assets.sounds.set(key, url),
    createImage: (x, y, key) => new Phaser.GameObjects.Sprite(scene, x, y, key),
    createText: (x, y, text) => new Phaser.GameObjects.Text(scene, x, y, text, {}),
    addToScene: obj => {
      scene.add.existing(obj);
    },
    destroy: obj => obj.destroy(),
    setPosition: (obj, x, y) => {
      obj.setPosition(x, y);
    },
    setAlpha: (obj, alpha) => {
      obj.setAlpha(alpha);
    },
    playSound: key => {
      scene.sound.play(key);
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
