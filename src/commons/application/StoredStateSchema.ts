import { AchievementItemsSchema } from 'src/features/achievement/AchievementSchemas';
import { z } from 'zod';

import { Role } from './types/Role';

const role = z.enum(Role);
const id = z.number().int().nonnegative();
const AssessmentConfigurationSchema = z.object({
  assessmentConfigId: id,
  type: z.string(),
  isManuallyGraded: z.boolean(),
  isGradingAutoPublished: z.boolean(),
  displayInDashboard: z.boolean(),
  isMinigame: z.boolean(),
  hoursBeforeEarlyXpDecay: z.number().nonnegative(),
  earlySubmissionXp: z.number().nonnegative(),
  hasTokenCounter: z.boolean(),
  hasVotingFeatures: z.boolean(),
  isAutosaveEnabled: z.boolean(),
});

export const StoredSessionSchema = z
  .object({
    accessToken: z.string(),
    refreshToken: z.string(),
    githubAccessToken: z.string(),
    courseRegId: id,
    userId: id,
    courseId: id,
    role,
    group: z.string().nullable(),
    name: z.string(),
    courses: z.array(
      z.object({
        courseId: id,
        courseName: z.string(),
        courseShortName: z.string(),
        role,
        viewable: z.boolean(),
      }),
    ),
    courseName: z.string(),
    courseShortName: z.string(),
    viewable: z.boolean(),
    enableGame: z.boolean(),
    enableAchievements: z.boolean(),
    enableOverallLeaderboard: z.boolean(),
    enableContestLeaderboard: z.boolean(),
    topLeaderboardDisplay: z.number().int().nonnegative(),
    topContestLeaderboardDisplay: z.number().int().nonnegative(),
    enableLlmGrading: z.boolean(),
    llmCourseLevelPrompt: z.string(),
    moduleHelpText: z.string(),
    assetsPrefix: z.string(),
    assessmentConfigurations: z.array(AssessmentConfigurationSchema),
  })
  .partial();

export const EditorTabSchema = z.object({
  filePath: z.string().optional(),
  value: z.string(),
  highlightedLines: z.array(z.tuple([z.number().int(), z.number().int()])),
  breakpoints: z.array(
    z
      .string()
      .nullish()
      .transform(marker => marker ?? ''),
  ),
  newCursorPosition: z
    .object({ row: z.number().int().nonnegative(), column: z.number().int().nonnegative() })
    .optional(),
});

export const StoredStateSchema = z
  .object({
    session: StoredSessionSchema,
    achievements: AchievementItemsSchema,
    featureFlags: z.object({
      'directory.language.enable': z.boolean().optional(),
      'conductor.evaluator.url': z.string().optional(),
      'directory.language.url': z.string().optional(),
      'directory.modules.url': z.string().optional(),
      'directory.plugin.url': z.string().optional(),
    }),
    playgroundIsFolderModeEnabled: z.boolean(),
    playgroundActiveEditorTabIndex: z.object({ value: z.number().int().nonnegative().nullable() }),
    playgroundEditorTabs: z.array(EditorTabSchema),
  })
  .refine(
    state =>
      state.playgroundActiveEditorTabIndex.value === null ||
      state.playgroundActiveEditorTabIndex.value < state.playgroundEditorTabs.length,
    { message: 'Active tab must exist', path: ['playgroundActiveEditorTabIndex'] },
  )
  .refine(
    state =>
      state.playgroundIsFolderModeEnabled ||
      (state.playgroundEditorTabs.length > 0 &&
        state.playgroundActiveEditorTabIndex.value !== null),
    { message: 'Single-file mode requires an open editor', path: ['playgroundEditorTabs'] },
  );

export function recoverStoredState(value: unknown): z.output<typeof StoredStateSchema> | undefined {
  const record = z.record(z.string(), z.unknown()).safeParse(value);
  if (!record.success) {
    return undefined;
  }
  const source = record.data;
  const tabs = z.array(z.unknown()).safeParse(source.playgroundEditorTabs);
  const recovered = (tabs.success ? tabs.data : []).flatMap((tab, index) => {
    const result = EditorTabSchema.safeParse(tab);
    return result.success ? [{ tab: result.data, index }] : [];
  });
  const selected = StoredStateSchema.shape.playgroundActiveEditorTabIndex.safeParse(
    source.playgroundActiveEditorTabIndex,
  );
  const active = selected.success
    ? recovered.findIndex(tab => tab.index === selected.data.value)
    : -1;
  const session = StoredSessionSchema.safeParse(source.session);
  const achievements = AchievementItemsSchema.safeParse(source.achievements);
  const flags = StoredStateSchema.shape.featureFlags.safeParse(source.featureFlags);
  const folderMode = z.boolean().safeParse(source.playgroundIsFolderModeEnabled);
  const isFolderModeEnabled = folderMode.success ? folderMode.data : false;
  if (!isFolderModeEnabled && !recovered.length) {
    recovered.push({ tab: { value: '', breakpoints: [], highlightedLines: [] }, index: -1 });
  }
  return {
    session: session.success ? session.data : {},
    achievements: achievements.success ? achievements.data : [],
    featureFlags: flags.success ? flags.data : {},
    playgroundIsFolderModeEnabled: isFolderModeEnabled,
    playgroundActiveEditorTabIndex: {
      value:
        isFolderModeEnabled && selected.success && selected.data.value === null
          ? null
          : active >= 0
            ? active
            : recovered.length
              ? 0
              : null,
    },
    playgroundEditorTabs: recovered.map(item => item.tab),
  };
}
