import { compressToUTF16, decompressFromUTF16 } from 'lz-string';

import type { AchievementItem } from '../../features/achievement/AchievementTypes';
import type { FeatureFlagsState } from '../featureFlags';
import { showWarningMessage } from '../utils/notifications/NotificationsHelper';
import type { EditorTabState } from '../workspace/WorkspaceTypes';
import type { OverallState } from './ApplicationTypes';
import type { SessionState } from './types/SessionTypes';

// In JSON, missing keys & keys with the value 'null' are both
// deserialised into 'null'. In order to differentiate between
// the two cases, we wrap nullable values in an object. Missing
// keys would then be deserialised as 'null' while keys with
// the value 'null' would be deserialised as { value: null }.
export type NullableValue<T> = {
  value: T | null;
};

export type SavedState = {
  session: Partial<SessionState>;
  achievements: AchievementItem[];
  featureFlags: FeatureFlagsState['modifiedFlags'];
  playgroundIsFolderModeEnabled: boolean;
  playgroundActiveEditorTabIndex: NullableValue<number>;
  playgroundEditorTabs: EditorTabState[];
};

export const loadStoredState = (): SavedState | undefined => {
  try {
    const serializedState = localStorage.getItem('storedState');
    if (!serializedState) {
      return undefined;
    }
    const decompressed = decompressFromUTF16(serializedState);
    if (!decompressed) {
      return undefined;
    }
    return JSON.parse(decompressed) as SavedState;
  } catch (err) {
    showWarningMessage('Error loading from local storage');
    return undefined;
  }
};

export const saveState = (state: OverallState) => {
  try {
    const stateToBeSaved: SavedState = {
      session: {
        accessToken: state.session.accessToken,
        refreshToken: state.session.refreshToken,
        courseRegId: state.session.courseRegId,
        role: state.session.role,
        group: state.session.group,
        name: state.session.name,
        userId: state.session.userId,
        courses: state.session.courses,
        courseId: state.session.courseId,
        courseName: state.session.courseName,
        courseShortName: state.session.courseShortName,
        viewable: state.session.viewable,
        enableGame: state.session.enableGame,
        enableAchievements: state.session.enableAchievements,
        enableOverallLeaderboard: state.session.enableOverallLeaderboard,
        enableContestLeaderboard: state.session.enableContestLeaderboard,
        topLeaderboardDisplay: state.session.topLeaderboardDisplay,
        topContestLeaderboardDisplay: state.session.topContestLeaderboardDisplay,
        enableLlmGrading: state.session.enableLlmGrading,
        llmCourseLevelPrompt: state.session.llmCourseLevelPrompt,
        moduleHelpText: state.session.moduleHelpText,
        assetsPrefix: state.session.assetsPrefix,
        assessmentConfigurations: state.session.assessmentConfigurations,
        githubAccessToken: state.session.githubAccessToken,
      },
      achievements: state.achievement.achievements,
      featureFlags: state.featureFlags.modifiedFlags,
      playgroundIsFolderModeEnabled: state.workspaces.playground.isFolderModeEnabled,
      playgroundActiveEditorTabIndex: {
        value: state.workspaces.playground.activeEditorTabIndex,
      },
      playgroundEditorTabs: state.workspaces.playground.editorTabs,
    };
    const serialized = compressToUTF16(JSON.stringify(stateToBeSaved));
    localStorage.setItem('storedState', serialized);
  } catch (err) {
    showWarningMessage('Error saving to local storage');
  }
};
