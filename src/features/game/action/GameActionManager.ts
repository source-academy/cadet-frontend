import type { ItemId } from '../commons/CommonTypes';
import GameGlobalAPI from '../scenes/gameManager/GameGlobalAPI';
import ActionConditionChecker from './GameActionConditionChecker';
import GameActionExecuter from './GameActionExecuter';
import type { ActionCondition, GameActionType } from './GameActionTypes';

/**
 * This class manages all game actions, and is called whenever
 * entities need to perform actions.
 */
export default class GameActionManager {
  /**
   * Executes an array of state-change actions
   * to bring game state same as last player's progress
   *
   * @param actionIds ids of the actions
   */
  public async fastForwardGameActions(actionIds?: ItemId[]): Promise<void> {
    if (!actionIds) {
      return;
    }
    for (const actionId of actionIds) {
      const action = GameGlobalAPI.getInstance().getActionById(actionId);
      await GameActionExecuter.executeGameAction(action);
    }
  }

  /**
   * Process an array of actions, denoted by their IDs.
   *
   * NOTE: Saves the game after all the actions are executed.
   *
   * @param actionIds ids of the actions
   */
  public async processGameActions(actionIds?: ItemId[]): Promise<void> {
    if (!actionIds) {
      return;
    }
    for (const actionId of actionIds) {
      await this.processGameAction(actionId);
    }
    await GameGlobalAPI.getInstance().saveGame();

    // Notify the GameManager that we just saved
    GameGlobalAPI.getInstance().getGameManager().notifyActionJustSaved();
  }

  /**
   * Process an action, denoted by its ID.
   *
   * @param actionId id of the action
   */
  public async processGameAction(actionId: ItemId) {
    const action = GameGlobalAPI.getInstance().getActionById(actionId);
    const { actionType, actionConditions, isRepeatable, interactionId } = action;

    if (await this.checkCanPlayAction(isRepeatable, interactionId, actionConditions)) {
      await GameActionExecuter.executeGameAction(action);
      if (GameActionExecuter.isStateChangeAction(actionType)) {
        GameGlobalAPI.getInstance().triggerStateChangeAction(actionId);
      }
      GameGlobalAPI.getInstance().triggerInteraction(actionId);
    }
  }

  /**
   * Check whether an action is playable.
   *
   * An action is playable if:
   *  - Has not been triggered & has all of its condition fulfilled
   *  - Has been triggered, but repeatable & & has all of its condition fulfilled
   *
   * @param isRepeatable whether the action is repeatable
   * @param interactionId id of the interaction
   * @param actionConditions condition to be fulfilled to play the action
   */
  private async checkCanPlayAction(
    isRepeatable: boolean,
    interactionId: string,
    actionConditions: ActionCondition[],
  ) {
    return (
      (isRepeatable || !GameGlobalAPI.getInstance().hasTriggeredInteraction(interactionId)) &&
      (await ActionConditionChecker.checkAllConditionsSatisfied(actionConditions))
    );
  }

  /**
   * check if the action is about talking to change the cursor
   *
   * @param actionType action type
   * @returns
   */
  public isTalkAction(actionType: GameActionType): boolean {
    return GameActionExecuter.isTalkAction(actionType);
  }

  /**
   * Check if the action is about moving to change the cursor
   *
   * @param actionType action type
   * @returns
   */
  public isMoveAction(actionType: GameActionType): boolean {
    return GameActionExecuter.isMoveAction(actionType);
  }
}
