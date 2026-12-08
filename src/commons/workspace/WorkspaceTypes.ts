import type { CollabEditingAccess } from '@sourceacademy/sharedb-ace/types';

import type { AllColsSortStates } from '../../features/grading/GradingTypes';
import type { InterpreterOutput } from '../application/ApplicationTypes';
import type { AutogradingResult, Testcase } from '../assessment/AssessmentTypes';
import type { HighlightedLines, Position } from '../editor/EditorTypes';

export const EVAL_SILENT = 'EVAL_SILENT';

export type WorkspaceLocation = keyof WorkspaceManagerState;

export type CodeVersionMetadata = {
  readonly id: string;
  readonly timestamp: number;
  readonly name?: string;
};

export type CodeVersion = CodeVersionMetadata & {
  readonly code: string;
};

type VersionHistoryState = {
  readonly versions: CodeVersionMetadata[];
  readonly selectedVersion: CodeVersionMetadata | null;
  readonly selectedVersionCode: string | null;
  readonly isLoadingCode: boolean;
  readonly isLoading: boolean;
  readonly isHistoryPanelOpen: boolean;
  readonly isAutoSaving: boolean;
};

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'saveFailed';

type AssessmentWorkspaceAttr = {
  readonly currentAssessment?: number;
  readonly currentQuestion?: number;
  readonly hasUnsavedChanges: boolean;
};
type AssessmentWorkspaceState = AssessmentWorkspaceAttr & WorkspaceState;

type GradingWorkspaceAttr = {
  readonly currentSubmission?: number;
  readonly currentQuestion?: number;
  readonly hasUnsavedChanges: boolean;
  // TODO(#4676): The below should be a separate state
  // instead of using the grading workspace state
  readonly submissionsTableFilters: SubmissionsTableFilters;
  readonly requestCounter: number;
  readonly allColsSortStates: AllColsSortStates;
  readonly hasLoadedBefore: boolean;
};

type GradingWorkspaceState = GradingWorkspaceAttr & WorkspaceState;

export type PlaygroundWorkspaceState = WorkspaceState;

type SicpWorkspaceState = PlaygroundWorkspaceState;

export type WorkspaceManagerState = {
  readonly assessment: AssessmentWorkspaceState;
  readonly grading: GradingWorkspaceState;
  readonly playground: PlaygroundWorkspaceState;
  readonly sicp: SicpWorkspaceState;
};

export type EditorTabState = {
  readonly filePath?: string;
  readonly value: string;
  readonly highlightedLines: HighlightedLines[];
  readonly breakpoints: string[];
  readonly newCursorPosition?: Position;
};

export type WorkspaceState = {
  readonly autogradingResults: AutogradingResult[];
  readonly isFolderModeEnabled: boolean;
  readonly activeEditorTabIndex: number | null;
  readonly editorTabs: EditorTabState[];
  readonly programPrependValue: string;
  readonly programPostpendValue: string;
  readonly editorSessionId: string;
  readonly sessionDetails: { docId: string; readOnly: boolean; owner: boolean } | null;
  readonly editorTestcases: Testcase[];
  readonly isRunning: boolean;
  readonly isWaitingForInput: boolean;
  readonly output: InterpreterOutput[];
  readonly replHistory: ReplHistory;
  readonly replValue: string;
  readonly hasTokenCounter: boolean;
  readonly tokenCount: integer;
  readonly sharedbConnected: boolean;
  readonly updateUserRoleCallback: (id: string, newRole: CollabEditingAccess) => void;
  readonly versionHistory: VersionHistoryState;
  readonly saveStatus: SaveStatus;
};

type ReplHistory = {
  browseIndex: null | number; // [0, 49] if browsing, else null
  records: string[];
  originalValue: string;
};

export type SubmissionsTableFilters = {
  columnFilters: { id: string; value: unknown }[];
};
