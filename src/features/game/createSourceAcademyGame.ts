import * as Phaser from 'phaser';
import GameSaveManager from 'src/features/game/save/GameSaveManager';
import AwardsHall from 'src/features/game/scenes/awardsHall/AwardsHall';
import Bindings from 'src/features/game/scenes/bindings/Bindings';
import ChapterSelect from 'src/features/game/scenes/chapterSelect/ChapterSelect';
import CheckpointTransition from 'src/features/game/scenes/checkpointTransition/CheckpointTransition';
import GameManager from 'src/features/game/scenes/gameManager/GameManager';
import MainMenu from 'src/features/game/scenes/mainMenu/MainMenu';
import RoomPreview from 'src/features/game/scenes/roomPreview/RoomPreview';
import Settings from 'src/features/game/scenes/settings/Settings';
import GameSoundManager from 'src/features/game/sound/GameSoundManager';

import { fetchGameChapters } from './chapter/GameChapterHelpers';
import { screenSize } from './commons/CommonConstants';
import Entry from './scenes/entry/Entry';
import { getRoomPreviewCode } from './scenes/roomPreview/RoomPreviewHelper';
import SourceAcademyGame, { GameType } from './SourceAcademyGame';
import GameUserStateManager from './state/GameUserStateManager';

export function createGame(config: Phaser.Types.Core.GameConfig, gameType: GameType) {
  return new SourceAcademyGame(config, gameType, {
    createSaveManager: () => new GameSaveManager(gameType === GameType.Game ? 'remote' : 'memory'),
    createSoundManager: () => new GameSoundManager(),
    createUserStateManager: () => new GameUserStateManager(),
    fetchGameChapters,
    getRoomPreviewCode,
  });
}

const config: Phaser.Types.Core.GameConfig = {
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
  scene: [
    Entry,
    MainMenu,
    Settings,
    ChapterSelect,
    GameManager,
    CheckpointTransition,
    AwardsHall,
    RoomPreview,
    Bindings,
  ],
};

export const createSourceAcademyGame = () => {
  return createGame(config, GameType.Game);
};
