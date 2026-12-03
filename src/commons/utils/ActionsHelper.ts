import AcademyActions from '../../features/academy/AcademyActions';
import AchievementActions from '../../features/achievement/AchievementActions';
import DashboardActions from '../../features/dashboard/DashboardActions';
import LanguageDirectoryActions from '../../features/directory/LanguageDirectoryActions';
import PluginDirectoryActions from '../../features/directory/PluginDirectoryActions';
import GitHubActions from '../../features/github/GitHubActions';
import GroundControlActions from '../../features/groundControl/GroundControlActions';
import LeaderboardActions from '../../features/leaderboard/LeaderboardActions';
import PersistenceActions from '../../features/persistence/PersistenceActions';
import PlaygroundActions from '../../features/playground/PlaygroundActions';
import RemoteExecutionActions from '../../features/remoteExecution/RemoteExecutionActions';
import RemoteExecutionConductorActions from '../../features/remoteExecutionConductor/RemoteExecutionConductorActions';
import CommonsActions from '../application/actions/CommonsActions';
import InterpreterActions from '../application/actions/InterpreterActions';
import SessionActions from '../application/actions/SessionActions';
import VscodeActions from '../application/actions/VscodeActions';
import CollabEditingActions from '../collabEditing/CollabEditingActions';
import { FeatureFlagsActions } from '../featureFlags';
import * as FileSystemActions from '../fileSystem/FileSystemActions';
import SideContentActions from '../sideContent/SideContentActions';
import WorkspaceActions from '../workspace/WorkspaceActions';
import type { ActionType } from './TypeHelper';

export const actions = {
  ...AchievementActions,
  ...LeaderboardActions,
  ...CommonsActions,
  ...CollabEditingActions,
  ...DashboardActions,
  ...InterpreterActions,
  ...PlaygroundActions,
  ...SessionActions,
  ...WorkspaceActions,
  ...GitHubActions,
  ...GroundControlActions,
  ...AcademyActions,
  ...PersistenceActions,
  ...RemoteExecutionActions,
  ...RemoteExecutionConductorActions,
  ...FileSystemActions,
  ...SideContentActions,
  ...VscodeActions,
  ...SideContentActions,
  ...FeatureFlagsActions,
  ...LanguageDirectoryActions,
  ...PluginDirectoryActions,
};

export type SourceActionType = ActionType<typeof actions>;
