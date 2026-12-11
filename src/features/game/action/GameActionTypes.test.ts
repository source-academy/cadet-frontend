import { expectTypeOf, test } from 'vitest';

import type GameMap from '../location/GameMap';
import { GameItemType } from '../location/GameMapTypes';
import { GameStateStorage } from '../state/GameStateTypes';
import type { ActionCondition, GameAction, GameActionCommand } from './GameActionTypes';
import { GameActionType } from './GameActionTypes';

function actionWriter(map: GameMap) {
  return map.setItemInMap<GameItemType.actions>;
}

test('ties each action and condition to its own parameter contract', () => {
  expectTypeOf<{
    actionType: GameActionType.Delay;
    actionParams: { duration: number };
  }>().toMatchTypeOf<GameActionCommand>();
  expectTypeOf<{
    actionType: GameActionType.Delay;
    actionParams: { id: string };
  }>().not.toMatchTypeOf<GameActionCommand>();
  expectTypeOf<{
    actionType: GameActionType.ShowDialogue;
    actionParams: { duration: number };
  }>().not.toMatchTypeOf<GameActionCommand>();
  expectTypeOf<{
    state: GameStateStorage.QuizScoreState;
    conditionParams: { id: string; score: string };
    boolean: true;
  }>().not.toMatchTypeOf<ActionCondition>();
  expectTypeOf<ReturnType<typeof actionWriter>>().parameter(2).toEqualTypeOf<GameAction>();
});
