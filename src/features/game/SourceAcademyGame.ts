import * as Phaser from 'phaser';
import type { AwardProperty } from 'src/features/game/awards/GameAwardsTypes';
import { Constants } from 'src/features/game/commons/CommonConstants';
import type { AssetPath, ItemId } from 'src/features/game/commons/CommonTypes';
import type GameSaveManager from 'src/features/game/save/GameSaveManager';
import type GameSoundManager from 'src/features/game/sound/GameSoundManager';
import { mandatory } from 'src/features/game/utils/GameUtils';
import { GameSimulatorState } from 'src/features/gameSimulator/GameSimulatorTypes';

import type { AchievementGoal, AchievementItem } from '../achievement/AchievementTypes';
import GameChapterMocks from './chapter/GameChapterMocks';
import type { GameChapter } from './chapter/GameChapterTypes';
import type GameUserStateManager from './state/GameUserStateManager';

export type AccountInfo = {
  accessToken: string;
  refreshToken: string;
  role: string;
  name: string;
};

export enum GameType {
  Simulator = 'Simulator',
  Game = 'Game',
}

export type GameServices = {
  createSaveManager: () => GameSaveManager;
  createSoundManager: () => GameSoundManager;
  createUserStateManager: () => GameUserStateManager;
  fetchGameChapters: () => Promise<GameChapter[]>;
  getRoomPreviewCode: () => Promise<string>;
};

type GlobalGameProps = {
  accountInfo: AccountInfo | undefined;
  achievements: AchievementItem[] | undefined;
  awardsMapping: Map<ItemId, AwardProperty>;
  currentSceneRef?: Phaser.Scene;
  gameChapters: GameChapter[];
  gameType: GameType;
  goals: AchievementGoal[] | undefined;
  isUsingMock: boolean;
  roomCode: string;
  roomPreviewMapping: Map<ItemId, AssetPath>;
  saveManager: GameSaveManager;
  setGameSimState: (value: React.SetStateAction<string>) => void;
  soundManager: GameSoundManager;
  ssChapterSimFilenames: string[];
  userStateManager: GameUserStateManager;
};

export default class SourceAcademyGame extends Phaser.Game {
  static instance: SourceAcademyGame;
  protected global: GlobalGameProps;
  public isMounted: boolean;

  constructor(
    config: Phaser.Types.Core.GameConfig,
    gameType: GameType,
    private readonly services: GameServices,
  ) {
    super(config);
    SourceAcademyGame.instance = this;
    this.isMounted = true;
    this.global = {
      awardsMapping: new Map<ItemId, AwardProperty>(),
      accountInfo: undefined,
      achievements: undefined,
      currentSceneRef: undefined,
      gameChapters: [],
      gameType: gameType,
      goals: undefined,
      isUsingMock: false,
      roomCode: '',
      roomPreviewMapping: new Map<ItemId, AssetPath>(),
      saveManager: services.createSaveManager(),
      setGameSimState: Constants.nullFunction,
      soundManager: services.createSoundManager(),
      ssChapterSimFilenames: [],
      userStateManager: services.createUserStateManager(),
    };
  }

  static getInstance = () => mandatory(SourceAcademyGame.instance);

  public stopAllSounds() {
    this.sound.stopAll();
  }

  public setAccountInfo(acc: AccountInfo | undefined) {
    this.global.accountInfo = acc;
  }

  public setAchievements(achievements: AchievementItem[]) {
    this.global.achievements = achievements;
  }

  public setAwardsMapping(awardsMapping: Map<ItemId, AwardProperty>) {
    this.global.awardsMapping = awardsMapping;
  }

  public addAwardMapping(awardId: ItemId, awardProp: AwardProperty) {
    this.global.awardsMapping.set(awardId, awardProp);
  }

  public setGoals(goals: AchievementGoal[]) {
    this.global.goals = goals;
  }

  public setGameSimStateSetter(setGameSimState: (value: React.SetStateAction<string>) => void) {
    this.setGameSimState = setGameSimState;
  }

  public setRoomPreviewMapping(mapping: Map<ItemId, AssetPath>) {
    this.global.roomPreviewMapping = mapping;
  }

  public async loadGameChapters() {
    this.global.gameChapters = await this.services.fetchGameChapters();
  }

  public async loadRoomCode() {
    this.global.roomCode = await this.services.getRoomPreviewCode();
  }

  public setGameSimState(state: GameSimulatorState) {
    this.global.setGameSimState(state);
  }

  public setCurrentSceneRef(scene: Phaser.Scene) {
    this.global.currentSceneRef = scene;
  }

  public toggleUsingMock(value?: boolean) {
    if (value === undefined) {
      this.global.isUsingMock = !this.global.isUsingMock;
    } else {
      this.global.isUsingMock = value;
    }
  }

  public setChapterSimStack(checkpointFilenames: string[]) {
    this.global.ssChapterSimFilenames = checkpointFilenames.reverse();
  }

  public getAwardsMapping = () => mandatory(this.global.awardsMapping);
  public getAccountInfo = () => mandatory(this.global.accountInfo);
  public getAchievements = () => mandatory(this.global.achievements);
  public getSoundManager = () => mandatory(this.global.soundManager);
  public getGoals = () => mandatory(this.global.goals);
  public getRoomPreviewMapping = () => mandatory(this.global.roomPreviewMapping);
  public getUserStateManager = () => mandatory(this.global.userStateManager);
  public getSaveManager = () => mandatory(this.global.saveManager);
  public getCurrentSceneRef = () => mandatory(this.global.currentSceneRef);
  public isGameType = (gameType: GameType) => this.global.gameType === gameType;
  public getSSChapterSimFilenames = () => this.global.ssChapterSimFilenames;
  public getIsUsingMock = () => this.global.isUsingMock;
  public getRoomCode = () => this.global.roomCode;
  public getGameChapters = () =>
    this.global.isUsingMock ? GameChapterMocks : this.global.gameChapters;
}
