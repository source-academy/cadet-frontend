import type { GameAction } from '../action/GameActionTypes';
import type { ImageAsset, SoundAsset } from '../assets/AssetsTypes';
import type { BBoxProperty } from '../boundingBoxes/GameBoundingBoxTypes';
import type { Character } from '../character/GameCharacterTypes';
import type { AssetKey, ItemId } from '../commons/CommonTypes';
import type { Dialogue } from '../dialogue/GameDialogueTypes';
import type { GameMode } from '../mode/GameModeTypes';
import type { ObjectProperty } from '../objects/GameObjectTypes';
import type { Quiz } from '../quiz/GameQuizType';
import { mandatory } from '../utils/GameUtils';
import type { AnyId, GameLocation, LocationId, LocationItemType } from './GameMapTypes';
import { GameItemType } from './GameMapTypes';

type GameMapItems = {
  [GameItemType.locations]: GameLocation;
  [GameItemType.dialogues]: Dialogue;
  [GameItemType.objects]: ObjectProperty;
  [GameItemType.boundingBoxes]: BBoxProperty;
  [GameItemType.characters]: Character;
  [GameItemType.actions]: GameAction;
  [GameItemType.quizzes]: Quiz;
};
/**
 * Game map is the class that encapsulates data about
 * all the locations and items in the map in a checkpoint
 *
 * Mainly used by game checkpoint.
 *
 * All possible assets should be stored within the soundAssets
 * and mapAssets; while mapping from ItemId to other properties
 * are stored separately.
 *
 * Lastly, the GameLocation should only refer to the ItemIDs,
 * and not the actual property.
 *
 * GameManager, along other managers, will process this class
 * as when as its needed.
 */
class GameMap {
  private soundAssets: SoundAsset[];
  private mapAssets: Map<AssetKey, ImageAsset>;
  private gameStartActions: ItemId[];
  private checkpointCompleteActions: ItemId[];

  private readonly items: { [Type in keyof GameMapItems]: Map<ItemId, GameMapItems[Type]> } = {
    locations: new Map(),
    dialogues: new Map(),
    objects: new Map(),
    boundingBoxes: new Map(),
    characters: new Map(),
    actions: new Map(),
    quizzes: new Map(),
  };

  constructor() {
    this.soundAssets = [];
    this.mapAssets = new Map<AssetKey, ImageAsset>();

    this.gameStartActions = [];
    this.checkpointCompleteActions = [];
  }

  public addSoundAsset(soundAsset: SoundAsset) {
    this.soundAssets.push(soundAsset);
  }

  public addMapAsset(assetKey: AssetKey, imageAsset: ImageAsset) {
    this.mapAssets.set(assetKey, imageAsset);
  }

  public getMapAssets(): Map<AssetKey, ImageAsset> {
    return this.mapAssets;
  }

  public addLocation(locationId: LocationId, location: GameLocation): void {
    this.items.locations.set(locationId, location);
  }

  public setModesAt(id: LocationId, modes: GameMode[]) {
    this.getLocationAtId(id).modes = new Set(modes);
  }

  public setNavigationFrom(id: LocationId, navigation: string[]) {
    this.getLocationAtId(id).navigation = new Set(navigation);
  }

  public getNavigationFrom(id: LocationId): Set<string> | undefined {
    return this.getLocationAtId(id).navigation;
  }

  public setGameStartActions(actionIds: ItemId[]) {
    this.gameStartActions = actionIds;
  }

  public setCheckpointCompleteActions(actionIds: ItemId[]) {
    this.checkpointCompleteActions = actionIds;
  }

  public getGameStartActions() {
    return this.gameStartActions;
  }

  public getCheckpointCompleteActions() {
    return this.checkpointCompleteActions;
  }

  public getLocations(): Map<LocationId, GameLocation> {
    return this.items.locations;
  }

  public getObjectPropMap(): Map<ItemId, ObjectProperty> {
    return this.items.objects;
  }

  public getBBoxPropMap(): Map<ItemId, BBoxProperty> {
    return this.items.boundingBoxes;
  }

  public getDialogueMap(): Map<ItemId, Dialogue> {
    return this.items.dialogues;
  }

  public getCharacterMap(): Map<ItemId, Character> {
    return this.items.characters;
  }

  public getActionMap(): Map<ItemId, GameAction> {
    return this.items.actions;
  }

  public getQuizMap(): Map<ItemId, Quiz> {
    return this.items.quizzes;
  }

  public getSoundAssets(): SoundAsset[] {
    return this.soundAssets;
  }

  public hasItem(gameItemType: GameItemType, itemId: ItemId): boolean {
    const collections: Partial<Record<GameItemType, ReadonlyMap<ItemId, unknown>>> = this.items;
    return collections[gameItemType]?.has(itemId) ?? false;
  }

  public setItemInMap<Type extends keyof GameMapItems>(
    gameItemType: Type,
    itemId: ItemId,
    item: GameMapItems[Type],
  ) {
    this.items[gameItemType].set(itemId, item);
  }

  public addItemToLocation(locId: LocationId, gameItemType: LocationItemType, itemId: string) {
    const location = this.getLocationAtId(locId);
    const items = location[gameItemType];
    items.add(itemId);
  }

  public setBGMusicAt(locId: LocationId, soundKey: AssetKey) {
    this.getLocationAtId(locId).bgmKey = soundKey;
  }

  public getLocationAtId = (locId: LocationId) =>
    mandatory(this.items.locations.get(locId), `Location ${locId} was not found!`);

  public getAssetByKey = (key: AssetKey) =>
    mandatory(this.mapAssets.get(key), `Asset ${key} not found!`);

  public getLocationIds(): LocationId[] {
    return Array.from(this.items.locations.keys());
  }

  public getAssetKeyFromId(id: AnyId): AssetKey {
    return mandatory(
      this.items.objects.get(id)?.assetKey || this.items.locations.get(id)?.assetKey,
      `Id ${id} not found!`,
    );
  }
}

export default GameMap;
