import { store } from 'src/commons/application/store';
import { selectDirectoryModulesUrl } from 'src/features/directory/flagDirectoryModulesUrl';

import ImageAssets from '../../assets/ImageAssets';
import { getAwardProp } from '../../awards/GameAwardsHelper';
import GameAwardsManager from '../../awards/GameAwardsManager';
import { Constants, screenCenter, screenSize } from '../../commons/CommonConstants';
import CommonTextHover from '../../commons/CommonTextHover';
import type { ItemId } from '../../commons/CommonTypes';
import GameDashboardManager from '../../dashboard/GameDashboardManager';
import { DashboardPage } from '../../dashboard/GameDashboardTypes';
import { addLoadingScreen } from '../../effects/LoadingScreen';
import GameEscapeManager from '../../escape/GameEscapeManager';
import GameInputManager from '../../input/GameInputManager';
import GameLayerManager from '../../layer/GameLayerManager';
import { Layer } from '../../layer/GameLayerTypes';
import GamePhaseManager from '../../phase/GamePhaseManager';
import { GamePhaseType } from '../../phase/GamePhaseTypes';
import SourceAcademyGame from '../../SourceAcademyGame';
import GameToolbarManager from '../../toolbar/GameToolbarManager';
import { createButton } from '../../utils/ButtonUtils';
import { mandatory, toS3Path } from '../../utils/GameUtils';
import { loadImage, loadSound, loadSpritesheet } from '../../utils/LoaderUtils';
import { resizeOverflow } from '../../utils/SpriteUtils';
import { createPhaserRoomScene } from './conductor/createPhaserRoomScene';
import { RoomScriptSession } from './conductor/RoomScriptSession';
import { RoomConstants, roomDefaultCode } from './RoomPreviewConstants';
import { createCMRGamePhases, createVerifiedHoverContainer } from './RoomPreviewHelper';

const SOURCE_LANGUAGE_ID = 'source4';

function getSourceEvaluatorPath(): string {
  const language = store
    .getState()
    .languageDirectory.languages.find(l => l.id === SOURCE_LANGUAGE_ID);
  const evaluator = language?.evaluators.find(e => e.id === `${SOURCE_LANGUAGE_ID}Default`);
  if (evaluator?.path === undefined) {
    throw new Error('The language directory has no evaluator for Source §4.');
  }
  return evaluator.path;
}

function reportRoomScriptError(error: unknown) {
  console.error('Room script:', error);
}

/**
 * This scene uses the students code as part of its code.
 *
 * Additionally, the scene shares some common functionality as
 * GameManager, in that it incorporates escape menu and collectible
 * menu.
 *
 * Student code is not executed within a layer manager as
 * there are features that do not work well with container
 * e.g. mask, animations.
 *
 * Hence, student code will be executed and added to the scene
 * as per normal. Meanwhile, UI parts of this scene will still
 * make use of the layer manager; separate from student code.
 */
export default class RoomPreview extends Phaser.Scene {
  private layerManager?: GameLayerManager;
  private inputManager?: GameInputManager;
  private phaseManager?: GamePhaseManager;
  private escapeManager?: GameEscapeManager;
  private collectibleManager?: GameAwardsManager;
  private achievementManager?: GameAwardsManager;
  private toolbarManager?: GameToolbarManager;
  private dashboardManager?: GameDashboardManager;

  private studentCode: string;
  private preloadImageMap: Map<string, string>;
  private preloadSoundMap: Map<string, string>;
  private preloadSpritesheetMap: Map<
    string,
    [string, Phaser.Types.Loader.FileTypes.ImageFrameConfig]
  >;

  private verifCont: Phaser.GameObjects.Container | undefined;

  private session?: RoomScriptSession;
  private sceneLoaded = false;
  private shutDown = false;

  constructor() {
    super('RoomPreview');
    this.preloadImageMap = new Map<string, string>();
    this.preloadSoundMap = new Map<string, string>();
    this.preloadSpritesheetMap = new Map<
      string,
      [string, Phaser.Types.Loader.FileTypes.ImageFrameConfig]
    >();
    this.studentCode = roomDefaultCode;
  }

  public init() {
    SourceAcademyGame.getInstance().setCurrentSceneRef(this);
    this.studentCode = SourceAcademyGame.getInstance().getRoomCode();
    this.shutDown = false;
    const onGone = () => {
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, onGone);
      this.events.off(Phaser.Scenes.Events.DESTROY, onGone);
      this.shutDown = true;
      this.disposeSession();
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, onGone);
    this.events.once(Phaser.Scenes.Events.DESTROY, onGone);
  }

  public preload() {
    addLoadingScreen(this);

    // Initialise one verified tag to be used throughout the CMR
    this.verifCont = createVerifiedHoverContainer(this);
  }

  public async create() {
    this.renderDefaultBackground();

    /**
     * Phaser does not wait for an asynchronous preload(), so the student's `preload` is
     * called here: it only fills the maps of asset keys and paths that are loaded next.
     */
    await this.startRoomScript();
    if (this.shutDown) {
      return;
    }
    await this.callRoomScript('preload');
    if (this.shutDown) {
      return;
    }

    // Preload all necessary assets
    await Promise.all(
      Array.from(this.preloadImageMap).map(async ([key, path]) => {
        await loadImage(this, key, path);
      }),
    );
    await Promise.all(
      Array.from(this.preloadSoundMap).map(async ([key, path]) => {
        await loadSound(this, key, path);
      }),
    );
    await Promise.all(
      Array.from(this.preloadSpritesheetMap).map(async ([key, [path, config]]) => {
        await loadSpritesheet(this, key, path, config);
      }),
    );

    const roomRefreshHover = new CommonTextHover(
      this,
      RoomConstants.refreshButton.x - 200,
      RoomConstants.refreshButton.y - 30,
      'Refresh Room',
    );

    const refreshButton = createButton(this, {
      assetKey: ImageAssets.chapterRepeatButton.key,
      onUp: async () => {
        await SourceAcademyGame.getInstance().loadRoomCode();
        this.studentCode = SourceAcademyGame.getInstance().getRoomCode();
        this.getLayerManager().clearAllLayers();
        this.disposeSession();
        this.sound.stopAll();
        this.sceneLoaded = false;
        this.scene.restart();
      },
      onHover: () => roomRefreshHover.setVisible(true),
      onOut: () => roomRefreshHover.setVisible(false),
    }).setPosition(RoomConstants.refreshButton.x, RoomConstants.refreshButton.y);

    if (this.shutDown) {
      return;
    }
    await this.callRoomScript('create');
    if (this.shutDown) {
      return;
    }
    SourceAcademyGame.getInstance().getSoundManager().playBgMusic(Constants.nullInteractionId);

    // Initialise managers after students `create()`
    // This is primarily to ensure layer manager's layer
    // are on top of the displayed room objects
    this.initialiseManagers();

    // Binding keyboard triggers require managers to be initialised
    this.bindKeyboardTriggers();

    // Add verified tag
    this.getLayerManager().addToLayer(Layer.UI, this.getVerifCont());
    this.getLayerManager().addToLayer(Layer.UI, refreshButton);
    this.getLayerManager().addToLayer(Layer.UI, roomRefreshHover);

    this.getToolbarManager().renderToolbarContainer();
    this.sceneLoaded = true;
  }

  public update() {
    if (this.sceneLoaded) {
      this.session?.tick();
    }
  }

  /** The student's program runs in a worker, so a failure of it leaves the rest of the room usable. */
  private async startRoomScript() {
    try {
      const session = await RoomScriptSession.start({
        evaluatorPath: getSourceEvaluatorPath(),
        modulesDirectoryUrl: selectDirectoryModulesUrl(store.getState()),
        studentCode: this.studentCode,
        scene: createPhaserRoomScene(
          this,
          {
            images: this.preloadImageMap,
            sounds: this.preloadSoundMap,
            spritesheets: this.preloadSpritesheetMap,
          },
          { createAward: (x, y, key) => this.createAward(x, y, key as ItemId) },
        ),
        init: {
          type: 'init',
          screenSize,
          screenDisplaySize: {
            x: this.scale.displaySize.width,
            y: this.scale.displaySize.height,
          },
          remotePathPrefix: toS3Path('', true),
        },
        onOutput: message => console.log(message),
        onError: reportRoomScriptError,
      });
      if (this.shutDown) {
        session.dispose();
      } else {
        this.session = session;
      }
    } catch (error) {
      reportRoomScriptError(error);
    }
  }

  private async callRoomScript(name: 'preload' | 'create') {
    try {
      await this.session?.call(name);
    } catch (error) {
      reportRoomScriptError(error);
    }
  }

  private disposeSession() {
    this.session?.dispose();
    this.session = undefined;
  }

  /**
   * Bind the escape menu and dashboard to keyboard keys.
   */
  private bindKeyboardTriggers() {
    this.getInputManager().registerKeyboardListener(
      Phaser.Input.Keyboard.KeyCodes.ESC,
      'up',
      async () => {
        if (this.getPhaseManager().isCurrentPhaseTerminal()) {
          await this.getPhaseManager().popPhase();
        } else {
          await this.getPhaseManager().pushPhase(GamePhaseType.EscapeMenu);
        }
      },
    );
    this.getInputManager().registerKeyboardListener(
      Phaser.Input.Keyboard.KeyCodes.TAB,
      'up',
      async () => {
        if (this.getPhaseManager().isCurrentPhase(GamePhaseType.Dashboard)) {
          await this.getPhaseManager().popPhase();
        } else if (this.getPhaseManager().isCurrentPhaseTerminal()) {
          await this.getPhaseManager().swapPhase(GamePhaseType.Dashboard);
        } else {
          await this.getPhaseManager().pushPhase(GamePhaseType.Dashboard);
        }
      },
    );
  }

  /**
   * Clean up on related managers
   */
  public cleanUp() {
    this.disposeSession();
    this.getInputManager().clearListeners();
    this.getLayerManager().clearAllLayers();
  }

  /**
   * Create an award based on the given award key.
   * The award key is associated with an awardProperty,
   * which in turn will be used as the source of information for
   * the award.
   *
   * If the award is a valid key and the student already has
   * the award, the resulting object will have a verification
   * tag that pops up when student hovers over it.
   *
   * Else, we return a default image of a cookie; without
   * the verification tag.
   *
   * @param x x position of the award
   * @param y y position of the award
   * @param awardKey key associated with the award
   */
  private createAward(x: number, y: number, awardKey: ItemId) {
    const achievements = this.getUserStateManager().getAchievements();
    const collectibles = this.getUserStateManager().getCollectibles();
    const defaultAward = new Phaser.GameObjects.Sprite(this, x, y, ImageAssets.cookies.key);

    if (!achievements.includes(awardKey) && !collectibles.includes(awardKey)) {
      return defaultAward;
    }

    const awardProp = getAwardProp(awardKey);
    if (!awardProp.completed) {
      return defaultAward;
    }

    const award = new Phaser.GameObjects.Sprite(this, x, y, awardProp.assetKey);
    return this.attachVerificationTag(award);
  }

  /**
   * Attach a verification tag to the sprite.
   * When user hovers on the sprite, a verification will appear
   * on the image.
   *
   * Used to verify autheticity of the award.
   *
   * @param sprite sprite to attach the verification tag to
   */
  private attachVerificationTag(sprite: Phaser.GameObjects.Sprite) {
    const verifCont = this.getVerifCont();

    sprite.setInteractive({ pixelPerfect: true, useHandCursor: true });
    sprite.addListener(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () =>
      verifCont.setVisible(true),
    );
    sprite.addListener(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
      verifCont.setVisible(false),
    );
    sprite.addListener(
      Phaser.Input.Events.GAMEOBJECT_POINTER_MOVE,
      (pointer: Phaser.Input.Pointer) => {
        verifCont.x = pointer.x + 10;
        verifCont.y = pointer.y - 10;
      },
    );
    return sprite;
  }

  /**
   * Render starting background for the room.
   */
  private renderDefaultBackground() {
    const backgroundAsset = new Phaser.GameObjects.Image(
      this,
      screenCenter.x,
      screenCenter.y,
      this.getDefaultBackgroundKey(),
    );
    resizeOverflow(backgroundAsset, screenSize.x, screenSize.y);

    // Don't use layer manager because it does not exist at this point
    this.add.existing(backgroundAsset);
  }

  /**
   * Returns the background key to be used, based on the user's assessment
   * progression.
   */
  private getDefaultBackgroundKey() {
    // Once reversed, the first element is the submitted assessment with the most recent close date
    const completedAssessmentIds = this.getUserStateManager().getAssessments().reverse();
    const backgroundMapping = SourceAcademyGame.getInstance().getRoomPreviewMapping();

    // Iterative search for assessment with valid mapping
    for (let i = 0; i < completedAssessmentIds.length; i++) {
      if (backgroundMapping.has(completedAssessmentIds[i])) {
        return completedAssessmentIds[i];
      }
    }

    // If there is no valid mapping, we use default background image
    return ImageAssets.sourceCrashedPod.key;
  }

  /**
   * Construct the necessary managers for this scene
   */
  private initialiseManagers() {
    this.layerManager = new GameLayerManager(this);
    this.inputManager = new GameInputManager(this);
    this.phaseManager = new GamePhaseManager(createCMRGamePhases(), this.inputManager);
    this.escapeManager = new GameEscapeManager(this);
    this.collectibleManager = new GameAwardsManager(
      this,
      SourceAcademyGame.getInstance().getUserStateManager().getCollectibles,
    );
    this.achievementManager = new GameAwardsManager(
      this,
      SourceAcademyGame.getInstance().getUserStateManager().getAchievements,
    );
    this.toolbarManager = new GameToolbarManager(this);
    this.dashboardManager = new GameDashboardManager(
      this,
      [DashboardPage.Collectibles, DashboardPage.Achievements],
      [this.collectibleManager, this.achievementManager],
    );
  }

  private getVerifCont = () => mandatory(this.verifCont);
  private getUserStateManager = () => SourceAcademyGame.getInstance().getUserStateManager();

  public getInputManager = () => mandatory(this.inputManager);
  public getLayerManager = () => mandatory(this.layerManager);
  public getPhaseManager = () => mandatory(this.phaseManager);
  public getEscapeManager = () => mandatory(this.escapeManager);
  public getCollectibleManager = () => mandatory(this.collectibleManager);
  public getAchievementManager = () => mandatory(this.achievementManager);
  public getToolbarManager = () => mandatory(this.toolbarManager);
  public getDashboardManager = () => mandatory(this.dashboardManager);
}
