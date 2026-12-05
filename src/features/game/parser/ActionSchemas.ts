import { z } from 'zod';

import { GameActionType } from '../action/GameActionTypes';
import { GameStateStorage } from '../state/GameStateTypes';

const id = z.string().trim().min(1);
const position = z.enum(['left', 'middle', 'right']);
const size = z.enum(['small', 'medium', 'large']);
const mode = z.enum(['talk', 'explore']);
const optionalPosition = z.union([position, z.literal('')]).optional();
const numberText = z
  .string()
  .regex(/^\d+(?:\.\d+)?$/)
  .refine(value => Number.isFinite(Number(value) * 1000));
const integerText = z
  .string()
  .regex(/^\d+$/)
  .refine(value => Number.isSafeInteger(Number(value)));
const positiveNumberText = numberText.refine(value => Number(value) > 0);
export const GameBooleanSchema = z.enum(['true', 'false']).transform(value => value === 'true');
const booleanText = z.enum(['true', 'false']);
const locationItem = z.enum(
  ['navigation', 'talkTopics', 'objects', 'boundingBoxes', 'characters'],
  { error: 'Invalid location item type' },
);
const oneId = z.tuple([id]);
const locationItems = z.tuple([locationItem, id, id]);
const locationMode = z.tuple([id, mode]);
const effect = z.tuple([id, booleanText]);
const noArgs = z.tuple([]);

export const ActionArgumentSchemas = {
  [GameActionType.MoveCharacter]: z.tuple([id, id, optionalPosition]),
  [GameActionType.UpdateCharacter]: z.tuple([id, id]),
  [GameActionType.ObtainCollectible]: oneId,
  [GameActionType.CompleteObjective]: oneId,
  [GameActionType.CompleteTask]: oneId,
  [GameActionType.ShowTask]: oneId,
  [GameActionType.PreviewLocation]: oneId,
  [GameActionType.AddItem]: locationItems,
  [GameActionType.RemoveItem]: locationItems,
  [GameActionType.ShowDialogue]: oneId,
  [GameActionType.ChangeBackground]: oneId,
  [GameActionType.StartAnimation]: z.tuple([id, integerText, positiveNumberText, id.optional()]),
  [GameActionType.StopAnimation]: oneId,
  [GameActionType.RemoveLocationMode]: locationMode,
  [GameActionType.AddLocationMode]: locationMode,
  [GameActionType.AddPopup]: z.tuple([
    id,
    optionalPosition,
    z.union([numberText, z.literal('')]).optional(),
    z.union([size, z.literal('')]).optional(),
  ]),
  [GameActionType.MakeObjectBlink]: effect,
  [GameActionType.MakeObjectGlow]: effect,
  [GameActionType.PlayBGM]: oneId,
  [GameActionType.PlaySFX]: oneId,
  [GameActionType.ShowObjectLayer]: z.tuple([booleanText]),
  [GameActionType.NavigateToAssessment]: oneId,
  [GameActionType.UpdateAssessmentStatus]: noArgs,
  [GameActionType.Delay]: z.tuple([numberText]),
  [GameActionType.ShowQuiz]: oneId,
  [GameActionType.ChangeLocationTo]: oneId,
  [GameActionType.ShowTopics]: noArgs,
} satisfies Record<GameActionType, z.ZodType>;

export const ActionSourceSchema = z
  .string()
  .trim()
  .regex(/^[a-z_]+\*?\([^()]*\)$/);

export const ConditionArgumentSchemas = {
  [GameStateStorage.UserState]: z.tuple([
    z.enum(['assessments', 'achievements', 'collectibles']),
    id,
  ]),
  [GameStateStorage.ChecklistState]: oneId,
  [GameStateStorage.TasklistState]: oneId,
  [GameStateStorage.AttemptedQuizState]: oneId,
  [GameStateStorage.PassedQuizState]: oneId,
  [GameStateStorage.QuizScoreState]: z.tuple([id, integerText]),
} satisfies Record<GameStateStorage, z.ZodType>;

export const QuizScoreSchema = integerText.transform(Number);
