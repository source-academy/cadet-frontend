import { afterAll, beforeEach, expect, test, vi } from 'vitest';

import { GameActionType } from '../action/GameActionTypes';
import { GamePosition, GameSize } from '../commons/CommonTypes';
import { GameItemType } from '../location/GameMapTypes';
import { GameMode } from '../mode/GameModeTypes';
import { GameStateStorage, UserStateType } from '../state/GameStateTypes';
import ActionParser from './ActionParser';
import ConditionParser from './ConditionParser';
import ParserContext from './ParserContext';

vi.hoisted(() => {
  vi.stubGlobal('Phaser', { GameObjects: { BitmapText: { ALIGN_CENTER: 1 } } });
});

beforeEach(() => ParserContext.init());
afterAll(() => vi.unstubAllGlobals());

test.each([
  [
    'move_character(npc,room,left)',
    GameActionType.MoveCharacter,
    { id: 'npc', locationId: 'room', position: GamePosition.Left },
  ],
  [
    'update_character(npc,happy)',
    GameActionType.UpdateCharacter,
    { id: 'npc', expression: 'happy' },
  ],
  ['obtain_collectible(item)', GameActionType.ObtainCollectible, { id: 'item' }],
  ['complete_objective(objective)', GameActionType.CompleteObjective, { id: 'objective' }],
  ['complete_task(task)', GameActionType.CompleteTask, { id: 'task' }],
  ['show_task(task)', GameActionType.ShowTask, { id: 'task' }],
  ['preview_location(room)', GameActionType.PreviewLocation, { id: 'room' }],
  [
    'add_item(objects,room,item)',
    GameActionType.AddItem,
    { gameItemType: GameItemType.objects, locationId: 'room', id: 'item' },
  ],
  [
    'remove_item(talkTopics,room,topic)',
    GameActionType.RemoveItem,
    { gameItemType: GameItemType.talkTopics, locationId: 'room', id: 'topic' },
  ],
  ['show_dialogue(dialogue)', GameActionType.ShowDialogue, { id: 'dialogue' }],
  ['change_background(room)', GameActionType.ChangeBackground, { id: 'room' }],
  [
    'start_animation(item,2,10,objects)',
    GameActionType.StartAnimation,
    { id: 'item', startFrame: 2, frameRate: 10, assetCategory: 'objects' },
  ],
  ['stop_animation(item)', GameActionType.StopAnimation, { id: 'item' }],
  [
    'remove_mode(room,talk)',
    GameActionType.RemoveLocationMode,
    { locationId: 'room', mode: GameMode.Talk },
  ],
  [
    'add_mode(room,explore)',
    GameActionType.AddLocationMode,
    { locationId: 'room', mode: GameMode.Explore },
  ],
  [
    'add_popup(item,right,3,large)',
    GameActionType.AddPopup,
    { id: 'item', position: GamePosition.Right, duration: 3000, size: GameSize.Large },
  ],
  ['make_object_blink(item,false)', GameActionType.MakeObjectBlink, { id: 'item', turnOn: false }],
  ['make_object_glow(item,true)', GameActionType.MakeObjectGlow, { id: 'item', turnOn: true }],
  ['play_bgm(music)', GameActionType.PlayBGM, { id: 'music' }],
  ['play_sfx(sound)', GameActionType.PlaySFX, { id: 'sound' }],
  ['show_object_layer(false)', GameActionType.ShowObjectLayer, { show: false }],
  ['navigate_to_assessment(123)', GameActionType.NavigateToAssessment, { assessmentId: '123' }],
  ['update_assessment_status()', GameActionType.UpdateAssessmentStatus, {}],
  ['delay(2)', GameActionType.Delay, { duration: 2000 }],
  ['show_quiz(quiz)', GameActionType.ShowQuiz, { id: 'quiz' }],
  ['change_location_to(room)', GameActionType.ChangeLocationTo, { id: 'room' }],
  ['show_topics()', GameActionType.ShowTopics, {}],
] satisfies [string, GameActionType, object][])(
  'parses the command payload for %s',
  (source, actionType, actionParams) => {
    const action = ActionParser.parseActionContent(source);
    expect(action.actionType).toBe(actionType);
    expect(action.actionParams).toEqual(actionParams);
  },
);

test('stores repeatable actions and numeric quiz-score conditions in the game map', () => {
  const id = ActionParser.parseAction(
    'delay*(2) if quizScore.quiz.3 AND !userstate.collectibles.key',
  );
  const action = ParserContext.checkpoint.map.getActionMap().get(id);
  expect(action).toMatchObject({
    actionType: GameActionType.Delay,
    actionParams: { duration: 2000 },
    interactionId: id,
    isRepeatable: true,
    actionConditions: [
      {
        state: GameStateStorage.QuizScoreState,
        conditionParams: { id: 'quiz', score: 3 },
        boolean: true,
      },
      {
        state: GameStateStorage.UserState,
        conditionParams: { id: 'key', userStateType: UserStateType.collectibles },
        boolean: false,
      },
    ],
  });
});

test('rejects item categories that are not location collections and malformed quiz scores', () => {
  expect(() => ActionParser.parseActionContent('add_item(bgmKey,room,music)')).toThrow(
    'Invalid location item type',
  );
  expect(() => ConditionParser.parse('quizScore.quiz.invalid')).toThrow('requires number');
});

test('uses optional popup defaults without losing the position', () => {
  expect(ActionParser.parseActionContent('add_popup(item,middle)').actionParams).toEqual({
    id: 'item',
    position: GamePosition.Middle,
  });
});

test('validates item references through the public game-map API', () => {
  ParserContext.checkpoint.map.setItemInMap(GameItemType.quizzes, 'quiz', { questions: [] });
  const id = ActionParser.parseAction('show_quiz(quiz)');
  expect(ParserContext.checkpoint.map.hasItem(GameItemType.actions, id)).toBe(true);
  expect(() => ParserContext.validator.verifyAssertions()).not.toThrow();
  ActionParser.parseAction('show_quiz(missing)');
  expect(() => ParserContext.validator.verifyAssertions()).toThrow('missing');
});

test.each([
  'delay(12junk)',
  'delay(-1)',
  'delay()',
  'delay(1,2)',
  'delay(2',
  'show_topics(extra)',
  'make_object_blink(item,yes)',
  'show_object_layer(0)',
  'start_animation(item,0,0)',
  'start_animation(item,0,bad)',
  'add_popup(item,unknown)',
  'move_character(npc,room,up)',
  'add_popup(item,left,2,enormous)',
])('rejects malformed action %s before storing it', source => {
  expect(() => ActionParser.parseAction(source)).toThrow();
  expect(ParserContext.checkpoint.map.getActionMap().size).toBe(0);
});

test.each([
  'quizScore.quiz.3junk',
  'quizScore.quiz.-1',
  'quizScore.quiz.1.extra',
  'userstate.collectibles',
  'checklist.',
  'tasklist.task.extra',
])('rejects malformed condition %s', source => {
  expect(() => ConditionParser.parse(source)).toThrow();
});

test('retains fractional seconds rather than truncating a valid duration', () => {
  expect(ActionParser.parseActionContent('delay(0.5)').actionParams).toEqual({ duration: 500 });
});
