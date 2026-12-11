import { beforeEach, expect, test, vi } from 'vitest';

import { GamePosition } from '../commons/CommonTypes';
import { GameItemType } from '../location/GameMapTypes';
import GameActionExecuter from './GameActionExecuter';
import { GameActionType } from './GameActionTypes';

const api = vi.hoisted(() => ({
  moveCharacter: vi.fn(),
  addItem: vi.fn(),
  enableKeyboardInput: vi.fn(),
  showQuiz: vi.fn<(id: string) => Promise<void>>().mockResolvedValue(undefined),
}));

vi.mock('../scenes/gameManager/GameGlobalAPI', () => ({
  default: { getInstance: () => api },
}));
vi.mock('../SourceAcademyGame', () => ({ default: { getInstance: vi.fn() } }));
vi.mock('../utils/GameUtils', () => ({ sleep: vi.fn().mockResolvedValue(undefined) }));

beforeEach(() => vi.clearAllMocks());

test('forwards a movement command with its typed location and position', async () => {
  await GameActionExecuter.executeGameAction({
    actionType: GameActionType.MoveCharacter,
    actionParams: { id: 'npc', locationId: 'room', position: GamePosition.Left },
  });
  expect(api.moveCharacter).toHaveBeenCalledExactlyOnceWith('npc', 'room', GamePosition.Left);
});

test('forwards a location item command to the matching collection', async () => {
  await GameActionExecuter.executeGameAction({
    actionType: GameActionType.AddItem,
    actionParams: { gameItemType: GameItemType.objects, locationId: 'room', id: 'door' },
  });
  expect(api.addItem).toHaveBeenCalledExactlyOnceWith(GameItemType.objects, 'room', 'door');
});

test('waits for the quiz to finish before restoring keyboard input', async () => {
  let finishQuiz!: () => void;
  api.showQuiz.mockReturnValueOnce(
    new Promise<void>(resolve => {
      finishQuiz = resolve;
    }),
  );
  const completion = GameActionExecuter.executeGameAction({
    actionType: GameActionType.ShowQuiz,
    actionParams: { id: 'quiz' },
  });
  expect(api.enableKeyboardInput.mock.calls).toEqual([[false]]);
  expect(api.showQuiz).toHaveBeenCalledWith('quiz');
  finishQuiz();
  await completion;
  expect(api.enableKeyboardInput.mock.calls).toEqual([[false], [true]]);
});
