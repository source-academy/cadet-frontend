import * as Phaser from 'phaser';

import { screenSize } from '../game/commons/CommonConstants';
import CheckpointTransition from '../game/scenes/checkpointTransition/CheckpointTransition';
import GameManager from '../game/scenes/gameManager/GameManager';
import GameSimulatorMenu from './GameSimulatorMenu';

export const gameSimulatorConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.CANVAS,
  width: screenSize.x,
  height: screenSize.y,
  physics: {
    default: 'arcade',
  },
  scale: {
    mode: Phaser.Scale.FIT,
    parent: 'game-display',
  },
  fps: {
    target: 24,
  },
  scene: [GameSimulatorMenu, GameManager, CheckpointTransition],
};
