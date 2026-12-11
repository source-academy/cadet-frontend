import { MILLISECONDS_PER_SECOND } from 'src/commons/utils/timeConstants';

import type { GameAction, GameActionCommand } from '../action/GameActionTypes';
import { GameActionType } from '../action/GameActionTypes';
import type { ItemId } from '../commons/CommonTypes';
import { GameItemType } from '../location/GameMapTypes';
import type { ObjectProperty } from '../objects/GameObjectTypes';
import StringUtils from '../utils/StringUtils';
import { ActionArgumentSchemas, ActionSourceSchema } from './ActionSchemas';
import ConditionParser from './ConditionParser';
import ParserContext from './ParserContext';
import ParserConverter from './ParserConverter';
import { GameEntityType } from './ParserValidator';

/**
 * The Action Parser parses actions for all entities.
 * This class takes in action strings to produce GameAction objects,
 * which store information about action type and
 * action params (much like React actions)
 */
export default class ActionParser {
  /**
   * Parses many action strings, stores resulting Game Action objects
   * inside the game map, and returns the corresponding actionIds.
   *
   * @param fullActionStrings raw action strings, eg ["show_dialogue(done)", "change_location(room) if gamestate.finish"]
   * @returns {Array<ItemId>} returns actionIds of the parsed actions with actions are stored in the game map.
   */
  public static parseActions(fullActionStrings: string[]): ItemId[] {
    return fullActionStrings.map(fullActionString => this.parseAction(fullActionString));
  }

  /**
   * Parses an action string, stores resulting Game Action object
   * inside the game map, and returns the corresponding actionId.
   *
   * @param rawActionString raw action string eg "show_dialogue(done) if gamestate.finish"
   * @returns {ItemId} returns actionId of the parsed actions, as action is stored in the game map.
   */
  public static parseAction(rawActionString: string): ItemId {
    const [actionString, conditionalsString] = StringUtils.splitByChar(rawActionString, 'if');

    const gameAction = this.parseActionContent(actionString);
    if (conditionalsString) {
      gameAction.actionConditions = StringUtils.splitByChar(conditionalsString, 'AND').map(
        condition => ConditionParser.parse(condition),
      );
    }

    ParserContext.checkpoint.map.setItemInMap(
      GameItemType.actions,
      gameAction.interactionId,
      gameAction,
    );

    return gameAction.interactionId;
  }

  /**
   * This funciton converts action strings eg "show_dialogue(hello)"
   * (excluding conditionals) into Game Action objects
   *
   * Note that this function also validates the parameters to make
   * sure that they are used correctly.
   *
   * @param actionString the action string to be parsed
   * @returns {GameAction} resulting action that can be stored in the game map
   */
  public static parseActionContent(actionString: string): GameAction {
    actionString = ActionSourceSchema.parse(actionString);
    const [action, actionParamString] = StringUtils.splitByChar(actionString, '(');
    let repeatable = false;
    let actionType = action;
    if (action[action.length - 1] === '*') {
      repeatable = true;
      actionType = actionType.slice(0, -1);
    }

    const gameActionType = ParserConverter.stringToActionType(actionType);
    const rawParams = actionParamString.slice(0, -1);
    const actionParams = rawParams.trim() ? StringUtils.splitByChar(rawParams, ',') : [];
    ActionArgumentSchemas[gameActionType].parse(actionParams);
    const command = this.parseParameters(gameActionType, actionParams, actionType);
    return {
      ...command,
      actionConditions: [],
      interactionId: ParserContext.generateActionId(),
      isInteractive: false,
      isRepeatable: repeatable,
    };
  }

  private static parseParameters(
    gameActionType: GameActionType,
    actionParams: string[],
    actionType: string,
  ): GameActionCommand {
    switch (gameActionType) {
      case GameActionType.ObtainCollectible:
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.CompleteObjective:
        ParserContext.validator.assertEntityType(
          GameEntityType.objectives,
          actionParams[0],
          actionType,
        );
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.CompleteTask:
        ParserContext.validator.assertEntityType(GameEntityType.tasks, actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.ShowTask:
        ParserContext.validator.assertEntityType(GameEntityType.tasks, actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.PreviewLocation:
      case GameActionType.ChangeBackground:
        ParserContext.validator.assertEntityType(
          GameEntityType.locations,
          actionParams[0],
          actionType,
        );
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };
      case GameActionType.StartAnimation:
        ParserContext.validator.assertAnimType(actionParams[0], actionType);
        return {
          actionType: gameActionType,
          actionParams: {
            id: actionParams[0],
            startFrame: +actionParams[1],
            frameRate: +actionParams[2],
            assetCategory: actionParams[3],
          },
        };
      case GameActionType.StopAnimation:
        ParserContext.validator.assertAnimType(actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };
      case GameActionType.ShowDialogue:
        ParserContext.validator.assertItemType(GameItemType.dialogues, actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.AddItem:
      case GameActionType.RemoveItem: {
        const gameItemType = ParserConverter.stringToLocationItemType(actionParams[0]);

        ParserContext.validator.assertEntityType(
          GameEntityType.locations,
          actionParams[1],
          actionType,
        );

        ParserContext.validator.assertItemType(gameItemType, actionParams[2], actionType);
        return {
          actionType: gameActionType,
          actionParams: {
            gameItemType: gameItemType,
            locationId: actionParams[1],
            id: actionParams[2],
          },
        };
      }
      case GameActionType.AddLocationMode:
      case GameActionType.RemoveLocationMode:
        ParserContext.validator.assertEntityType(
          GameEntityType.locations,
          actionParams[0],
          actionType,
        );
        return {
          actionType: gameActionType,
          actionParams: {
            locationId: actionParams[0],
            mode: ParserConverter.stringToGameMode(actionParams[1]),
          },
        };

      case GameActionType.AddPopup:
        ParserContext.validator.assertItemType(GameItemType.objects, actionParams[0], actionType);
        return {
          actionType: gameActionType,
          actionParams: {
            id: actionParams[0],
            position: ParserConverter.stringToPosition(actionParams[1]),
            duration: actionParams[2]
              ? Number(actionParams[2]) * MILLISECONDS_PER_SECOND
              : undefined,
            size: actionParams[3] ? ParserConverter.stringToSize(actionParams[3]) : undefined,
          },
        };

      case GameActionType.MakeObjectBlink:
        ParserContext.validator.assertItemType(GameItemType.objects, actionParams[0], actionType);
        return {
          actionType: gameActionType,
          actionParams: {
            id: actionParams[0],
            turnOn: ParserConverter.stringToBoolean(actionParams[1]),
          },
        };

      case GameActionType.MakeObjectGlow:
        ParserContext.validator.assertItemType(GameItemType.objects, actionParams[0], actionType);
        return {
          actionType: gameActionType,
          actionParams: {
            id: actionParams[0],
            turnOn: ParserConverter.stringToBoolean(actionParams[1]),
          },
        };

      case GameActionType.PlayBGM:
        ParserContext.validator.assertEntityType(GameEntityType.bgms, actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.PlaySFX:
        ParserContext.validator.assertEntityType(GameEntityType.sfxs, actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.ShowObjectLayer:
        return {
          actionType: gameActionType,
          actionParams: { show: ParserConverter.stringToBoolean(actionParams[0]) },
        };

      case GameActionType.UpdateCharacter:
        ParserContext.validator.assertItemType(
          GameItemType.characters,
          actionParams[0],
          actionType,
        );
        return {
          actionType: gameActionType,
          actionParams: { id: actionParams[0], expression: actionParams[1] },
        };

      case GameActionType.MoveCharacter:
        ParserContext.validator.assertItemType(
          GameItemType.characters,
          actionParams[0],
          actionType,
        );
        ParserContext.validator.assertEntityType(
          GameEntityType.locations,
          actionParams[1],
          actionType,
        );
        return {
          actionType: gameActionType,
          actionParams: {
            id: actionParams[0],
            locationId: actionParams[1],
            position: ParserConverter.stringToPosition(actionParams[2]),
          },
        };

      case GameActionType.NavigateToAssessment:
        return { actionType: gameActionType, actionParams: { assessmentId: actionParams[0] } };

      case GameActionType.Delay:
        return {
          actionType: gameActionType,
          actionParams: { duration: Number(actionParams[0]) * MILLISECONDS_PER_SECOND },
        };

      case GameActionType.ShowQuiz:
        ParserContext.validator.assertItemType(GameItemType.quizzes, actionParams[0], actionType);
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.ChangeLocationTo:
        return { actionType: gameActionType, actionParams: { id: actionParams[0] } };

      case GameActionType.UpdateAssessmentStatus:
      case GameActionType.ShowTopics:
        return { actionType: gameActionType, actionParams: {} };
    }
  }

  /**
   * detect if the object is a door with the action changeLocationTo
   * @param fullActionStrings
   * @returns
   */
  public static haveMoveAction(fullActionStrings: string[], object: ObjectProperty): boolean {
    for (let i = 0; i < fullActionStrings.length; i = i + 1) {
      const [actionString] = StringUtils.splitByChar(fullActionStrings[i], 'if');
      const [action, actionParamString] = StringUtils.splitByChar(actionString, '(');
      let actionType = action;
      if (action[action.length - 1] === '*') {
        actionType = actionType.slice(0, -1);
      }
      const actionParams = StringUtils.splitByChar(actionParamString.slice(0, -1), ',');
      const gameActionType = ParserConverter.stringToActionType(actionType);

      switch (gameActionType) {
        case GameActionType.ChangeLocationTo:
          object.leadTo = actionParams[0];
          return true;
        default:
          break;
      }
    }
    return false;
  }

  /**
   * detect if the object can be used to show topics
   * @param fullActionStrings
   * @returns
   */
  public static haveTopicAction(fullActionStrings: string[]): boolean {
    for (let i = 0; i < fullActionStrings.length; i = i + 1) {
      const [actionString] = StringUtils.splitByChar(fullActionStrings[i], 'if');
      const [action] = StringUtils.splitByChar(actionString, '(');
      let actionType = action;
      if (action[action.length - 1] === '*') {
        actionType = actionType.slice(0, -1);
      }

      const gameActionType = ParserConverter.stringToActionType(actionType);

      switch (gameActionType) {
        case GameActionType.ShowTopics:
          return true;
        default:
          break;
      }
    }
    return false;
  }
}
