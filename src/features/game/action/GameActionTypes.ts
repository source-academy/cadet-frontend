import type { GamePosition, GameSize, ItemId, TrackInteraction } from '../commons/CommonTypes';
import type { LocationId, LocationItemType } from '../location/GameMapTypes';
import type { GameMode } from '../mode/GameModeTypes';
import { GameStateStorage, type UserStateType } from '../state/GameStateTypes';

export enum GameActionType {
  MoveCharacter = 'MoveCharacter',
  UpdateCharacter = 'UpdateCharacter',
  ObtainCollectible = 'ObtainCollectible',
  CompleteObjective = 'CompleteObjective',
  CompleteTask = 'CompleteTask',
  ShowTask = 'ShowTask',
  PreviewLocation = 'PreviewLocation',
  AddItem = 'AddItem',
  RemoveItem = 'RemoveItem',
  ShowDialogue = 'ShowDialogue',
  ChangeBackground = 'ChangeBackground',
  StartAnimation = 'StartAnimation',
  StopAnimation = 'StopAnimation',
  RemoveLocationMode = 'RemoveLocationMode',
  AddLocationMode = 'AddLocationMode',
  AddPopup = 'AddPopup',
  MakeObjectBlink = 'MakeObjectBlink',
  MakeObjectGlow = 'MakeObjectGlow',
  PlayBGM = 'PlayBGM',
  PlaySFX = 'PlaySFX',
  ShowObjectLayer = 'ShowObjectLayer',
  NavigateToAssessment = 'NavigateToAssessment',
  UpdateAssessmentStatus = 'UpdateAssessmentStatus',
  Delay = 'Delay',
  ShowQuiz = 'ShowQuiz',
  ChangeLocationTo = 'ChangeLocationTo',
  ShowTopics = 'ShowTopics',
}

/**
 * Interface for entities which can contain actions, including locations, objects, etc.
 */
export type IGameActionable = {
  actionIds?: ItemId[];
};
type IdParameters = { id: ItemId };
type LocationItemParameters = {
  gameItemType: LocationItemType;
  locationId: LocationId;
  id: ItemId;
};
type LocationModeParameters = { locationId: LocationId; mode: GameMode };
type ObjectEffectParameters = IdParameters & { turnOn: boolean };
type NoParameters = Record<string, never>;

export type GameActionParameters = {
  [GameActionType.MoveCharacter]: IdParameters & { locationId: LocationId; position: GamePosition };
  [GameActionType.UpdateCharacter]: IdParameters & { expression: string };
  [GameActionType.ObtainCollectible]: IdParameters;
  [GameActionType.CompleteObjective]: IdParameters;
  [GameActionType.CompleteTask]: IdParameters;
  [GameActionType.ShowTask]: IdParameters;
  [GameActionType.PreviewLocation]: IdParameters;
  [GameActionType.AddItem]: LocationItemParameters;
  [GameActionType.RemoveItem]: LocationItemParameters;
  [GameActionType.ShowDialogue]: IdParameters;
  [GameActionType.ChangeBackground]: IdParameters;
  [GameActionType.StartAnimation]: IdParameters & {
    startFrame: number;
    frameRate: number;
    assetCategory?: string;
  };
  [GameActionType.StopAnimation]: IdParameters;
  [GameActionType.RemoveLocationMode]: LocationModeParameters;
  [GameActionType.AddLocationMode]: LocationModeParameters;
  [GameActionType.AddPopup]: IdParameters & {
    position: GamePosition;
    duration?: number;
    size?: GameSize;
  };
  [GameActionType.MakeObjectBlink]: ObjectEffectParameters;
  [GameActionType.MakeObjectGlow]: ObjectEffectParameters;
  [GameActionType.PlayBGM]: IdParameters;
  [GameActionType.PlaySFX]: IdParameters;
  [GameActionType.ShowObjectLayer]: { show: boolean };
  [GameActionType.NavigateToAssessment]: { assessmentId: string };
  [GameActionType.UpdateAssessmentStatus]: NoParameters;
  [GameActionType.Delay]: { duration: number };
  [GameActionType.ShowQuiz]: IdParameters;
  [GameActionType.ChangeLocationTo]: IdParameters;
  [GameActionType.ShowTopics]: NoParameters;
};

export type GameActionCommand = {
  [Type in GameActionType]: { actionType: Type; actionParams: GameActionParameters[Type] };
}[GameActionType];

export type ActionCondition = { boolean: boolean } & (
  | {
      state: GameStateStorage.UserState;
      conditionParams: IdParameters & { userStateType: UserStateType };
    }
  | { state: GameStateStorage.QuizScoreState; conditionParams: IdParameters & { score: number } }
  | {
      state: Exclude<
        GameStateStorage,
        GameStateStorage.UserState | GameStateStorage.QuizScoreState
      >;
      conditionParams: IdParameters;
    }
);

export type GameAction = TrackInteraction &
  GameActionCommand & {
    actionConditions: ActionCondition[];
    isRepeatable: boolean;
  };
