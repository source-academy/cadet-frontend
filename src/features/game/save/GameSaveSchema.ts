import { z } from 'zod';

import { GamePhaseType } from '../phase/GamePhaseTypes';
import type { FullSaveState } from './GameSaveTypes';

export const GameSettingsSchema = z.object({
  bgmVolume: z.number().min(0).max(1),
  sfxVolume: z.number().min(0).max(1),
  skipConfirm: z.boolean(),
});

export const GameSaveSchema = z
  .object({
    lastCheckpointPlayed: z.number().int().nonnegative(),
    currentLocation: z.string().optional(),
    currentPhase: z.enum(GamePhaseType),
    chapterNewlyCompleted: z.boolean(),
    incompleteTasks: z.array(z.string()),
    completedTasks: z.array(z.string()),
    completedObjectives: z.array(z.string()),
    triggeredInteractions: z.array(z.string()),
    triggeredStateChangeActions: z.array(z.string()),
    quizScores: z.array(z.tuple([z.string(), z.number().nonnegative()])),
  })
  .transform(save => ({ ...save, currentLocation: save.currentLocation }));

export const FullSaveStateSchema = z.object({
  gameSaveStates: z.record(z.string().regex(/^\d+$/), GameSaveSchema),
  userSaveState: z.object({
    settings: GameSettingsSchema,
    recentlyPlayedCheckpoint: z.tuple([z.number().int().min(-1), z.number().int().min(-1)]),
    collectibles: z.array(z.string()),
    largestCompletedChapter: z.number().int().min(-1),
  }),
}) satisfies z.ZodType<FullSaveState>;

const SaveResponseSchema = z.object({
  courseRegistration: z.object({ gameStates: z.unknown() }).nullable(),
});

export function parseGameSaveResponse(value: unknown): FullSaveState | undefined {
  const save = SaveResponseSchema.parse(value).courseRegistration?.gameStates;
  if (
    save == null ||
    (typeof save === 'object' && Object.keys(save).length === 0 && !Array.isArray(save))
  ) {
    return undefined;
  }
  return FullSaveStateSchema.parse(save);
}
