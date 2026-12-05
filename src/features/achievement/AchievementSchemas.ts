import { z } from 'zod';

import {
  type AchievementGoal,
  type AchievementItem,
  EventType,
  GoalType,
} from './AchievementTypes';
import { type BooleanExpression, EventTypes } from './ExpressionTypes';

export const OptionalAchievementDateSchema = z
  .union([
    z.date(),
    z
      .union([z.iso.date(), z.iso.datetime({ offset: true, local: true })])
      .transform(value => new Date(value))
      .pipe(z.date()),
    z.null().transform(() => undefined),
  ])
  .optional();

const text = z
  .string()
  .nullish()
  .transform(value => value ?? '');
const count = z.number().nonnegative();

export const AchievementItemSchema = z.object({
  uuid: z.string(),
  title: text,
  xp: count,
  isVariableXp: z.boolean(),
  deadline: OptionalAchievementDateSchema,
  release: OptionalAchievementDateSchema,
  isTask: z.boolean(),
  position: z.number().int().nonnegative(),
  prerequisiteUuids: z.array(z.string()),
  goalUuids: z.array(z.string()),
  cardBackground: text,
  view: z.object({ coverImage: text, description: text, completionText: text }),
}) satisfies z.ZodType<AchievementItem>;

const BooleanExpressionSchema: z.ZodType<BooleanExpression> = z.lazy(() =>
  z.union([
    z.literal(false),
    z.object({ type: z.enum(['AND', 'OR']), operands: z.array(BooleanExpressionSchema) }),
    z.strictObject({ event: z.enum(EventTypes), restriction: z.string().optional() }),
  ]),
);

export const AchievementGoalMetaSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(GoalType.MANUAL), targetCount: count }),
  z.object({
    type: z.literal(GoalType.EVENT),
    targetCount: count,
    eventNames: z.array(z.enum(EventType)),
    release: OptionalAchievementDateSchema,
    deadline: OptionalAchievementDateSchema,
    observeFrom: OptionalAchievementDateSchema,
    observeTo: OptionalAchievementDateSchema,
  }),
  z.object({
    type: z.literal(GoalType.ASSESSMENT),
    assessmentNumber: z.number().int(),
    requiredCompletionFrac: z.number().min(0).max(1),
  }),
  z.object({
    type: z.literal(GoalType.BINARY),
    targetCount: count,
    condition: BooleanExpressionSchema,
  }),
]);

export const AchievementGoalSchema = z
  .object({
    uuid: z.string(),
    text,
    achievementUuids: z.array(z.string()),
    meta: AchievementGoalMetaSchema,
    count,
    targetCount: count,
  })
  .transform(goal => ({
    ...goal,
    completed: goal.count >= goal.targetCount,
  })) satisfies z.ZodType<AchievementGoal>;

export const AchievementItemsSchema = z.array(AchievementItemSchema);
export const AchievementGoalsSchema = z.array(AchievementGoalSchema);
