import type { Ace } from 'ace-builds';

import type { AllColsSortStates } from '../../features/grading/GradingTypes';
import type { HighlightedLines, Position } from '../editor/EditorTypes';
import { createActions } from '../redux/utils';
import type {
  CodeVersionMetadata,
  EditorTabState,
  SaveStatus,
  SubmissionsTableFilters,
  WorkspaceLocation,
  WorkspaceState,
} from './WorkspaceTypes';

const newActions = createActions('workspace', {
  setTokenCount: (workspaceLocation: WorkspaceLocation, tokenCount: number) => ({
    workspaceLocation,
    tokenCount,
  }),
  browseReplHistoryDown: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  browseReplHistoryUp: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  changeExecTime: (execTime: number, workspaceLocation: WorkspaceLocation) => ({
    execTime,
    workspaceLocation,
  }),
  clearReplInput: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  clearReplOutput: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  clearReplOutputLast: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  evalEditor: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  evalRepl: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  evalTestcase: (workspaceLocation: WorkspaceLocation, testcaseId: number) => ({
    workspaceLocation,
    testcaseId,
  }),
  runAllTestcases: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  toggleFolderMode: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  enableTokenCounter: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  disableTokenCounter: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  setFolderMode: (workspaceLocation: WorkspaceLocation, isFolderModeEnabled: boolean) => ({
    workspaceLocation,
    isFolderModeEnabled,
  }),
  updateActiveEditorTabIndex: (
    workspaceLocation: WorkspaceLocation,
    activeEditorTabIndex: number | null,
  ) => ({ workspaceLocation, activeEditorTabIndex }),
  updateActiveEditorTab: (
    workspaceLocation: WorkspaceLocation,
    activeEditorTabOptions?: Partial<EditorTabState>,
  ) => ({ workspaceLocation, activeEditorTabOptions }),
  updateEditorValue: (
    workspaceLocation: WorkspaceLocation,
    editorTabIndex: number,
    newEditorValue: string,
  ) => ({ workspaceLocation, editorTabIndex, newEditorValue }),
  setEditorBreakpoint: (
    workspaceLocation: WorkspaceLocation,
    editorTabIndex: number,
    newBreakpoints: string[],
  ) => ({ workspaceLocation, editorTabIndex, newBreakpoints }),
  setEditorHighlightedLines: (
    workspaceLocation: WorkspaceLocation,
    editorTabIndex: number,
    newHighlightedLines: HighlightedLines[],
  ) => ({ workspaceLocation, editorTabIndex, newHighlightedLines }),
  setEditorHighlightedLinesControl: (
    workspaceLocation: WorkspaceLocation,
    editorTabIndex: number,
    newHighlightedLines: HighlightedLines[],
  ) => ({ workspaceLocation, editorTabIndex, newHighlightedLines }),
  moveCursor: (
    workspaceLocation: WorkspaceLocation,
    editorTabIndex: number,
    newCursorPosition: Position,
  ) => ({ workspaceLocation, editorTabIndex, newCursorPosition }),
  addEditorTab: (workspaceLocation: WorkspaceLocation, filePath: string, editorValue: string) => ({
    workspaceLocation,
    filePath,
    editorValue,
  }),
  shiftEditorTab: (
    workspaceLocation: WorkspaceLocation,
    previousEditorTabIndex: number,
    newEditorTabIndex: number,
  ) => ({ workspaceLocation, previousEditorTabIndex, newEditorTabIndex }),
  removeEditorTab: (workspaceLocation: WorkspaceLocation, editorTabIndex: number) => ({
    workspaceLocation,
    editorTabIndex,
  }),
  removeEditorTabForFile: (workspaceLocation: WorkspaceLocation, removedFilePath: string) => ({
    workspaceLocation,
    removedFilePath,
  }),
  removeEditorTabsForDirectory: (
    workspaceLocation: WorkspaceLocation,
    removedDirectoryPath: string,
  ) => ({ workspaceLocation, removedDirectoryPath }),
  renameEditorTabForFile: (
    workspaceLocation: WorkspaceLocation,
    oldFilePath: string,
    newFilePath: string,
  ) => ({ workspaceLocation, oldFilePath, newFilePath }),
  renameEditorTabsForDirectory: (
    workspaceLocation: WorkspaceLocation,
    oldDirectoryPath: string,
    newDirectoryPath: string,
  ) => ({ workspaceLocation, oldDirectoryPath, newDirectoryPath }),
  updateReplValue: (newReplValue: string, workspaceLocation: WorkspaceLocation) => ({
    newReplValue,
    workspaceLocation,
  }),
  sendReplInputToOutput: (newOutput: string, workspaceLocation: WorkspaceLocation) => ({
    type: 'code',
    workspaceLocation,
    value: newOutput,
  }),
  resetTestcase: (workspaceLocation: WorkspaceLocation, index: number) => ({
    workspaceLocation,
    index,
  }),
  /**
   * Resets a workspace to its default properties.
   *
   * @param workspaceLocation the workspace to be reset
   * @param workspaceOptions an object with any number of properties
   *   in IWorkspaceState, that will take precedence over the default
   *   values. For example, one can use this to specify a particular
   *   editorValue.
   */
  resetWorkspace: (
    workspaceLocation: WorkspaceLocation,
    workspaceOptions?: Partial<WorkspaceState>,
  ) => ({ workspaceLocation, workspaceOptions }),
  updateWorkspace: (
    workspaceLocation: WorkspaceLocation,
    workspaceOptions?: Partial<WorkspaceState>,
  ) => ({ workspaceLocation, workspaceOptions }),
  setIsEditorReadonly: (workspaceLocation: WorkspaceLocation, isEditorReadonly: boolean) => ({
    workspaceLocation,
    isEditorReadonly,
  }),
  updateSubmissionsTableFilters: (filters: SubmissionsTableFilters) => ({ filters }),
  updateCurrentAssessmentId: (assessmentId: number, questionId: number) => ({
    assessmentId,
    questionId,
  }),
  updateCurrentSubmissionId: (submissionId: number, questionId: number) => ({
    submissionId,
    questionId,
  }),
  updateHasUnsavedChanges: (workspaceLocation: WorkspaceLocation, hasUnsavedChanges: boolean) => ({
    workspaceLocation,
    hasUnsavedChanges,
  }),
  /** Sets the course's default language: a 1-based position in the language directory. */
  changeDefaultLanguage: (sourceChapter: number) => ({ sourceChapter }),
  promptAutocomplete: (
    workspaceLocation: WorkspaceLocation,
    row: number,
    column: number,
    callback: (error?: Error | null, completions?: Ace.Completion[]) => void,
  ) => ({ workspaceLocation, row, column, callback }),
  addHtmlConsoleError: (
    errorMsg: string,
    workspaceLocation: WorkspaceLocation,
    storyEnv?: string,
  ) => ({ errorMsg, workspaceLocation, storyEnv }),
  showMcqPane: (workspaceLocation: WorkspaceLocation, options: string[]) => ({
    workspaceLocation,
    options,
  }),
  // For grading table
  increaseRequestCounter: 0,
  decreaseRequestCounter: 0,
  setGradingHasLoadedBefore: () => true,
  updateAllColsSortStates: (sortStates: AllColsSortStates) => ({ sortStates }),
  fetchVersionHistory: (workspaceLocation: WorkspaceLocation, skipAutoSave?: boolean) => ({
    workspaceLocation,
    skipAutoSave: skipAutoSave ?? false,
  }),
  receiveVersionHistory: (
    workspaceLocation: WorkspaceLocation,
    versions: CodeVersionMetadata[],
  ) => ({
    workspaceLocation,
    versions,
  }),
  selectVersion: (workspaceLocation: WorkspaceLocation, version: CodeVersionMetadata | null) => ({
    workspaceLocation,
    version,
  }),
  receiveVersionCode: (workspaceLocation: WorkspaceLocation, versionId: string, code: string) => ({
    workspaceLocation,
    versionId,
    code,
  }),
  restoreVersion: (
    workspaceLocation: WorkspaceLocation,
    versionId: string,
    name: string | null | undefined,
    timestamp: number,
    code: string,
  ) => ({
    workspaceLocation,
    versionId,
    name,
    timestamp,
    code,
  }),
  nameVersion: (workspaceLocation: WorkspaceLocation, versionId: string, name: string) => ({
    workspaceLocation,
    versionId,
    name,
  }),
  toggleHistoryPanel: (workspaceLocation: WorkspaceLocation) => ({ workspaceLocation }),
  updateSaveStatus: (workspaceLocation: WorkspaceLocation, saveStatus: SaveStatus) => ({
    workspaceLocation,
    saveStatus,
  }),
  setIsAutoSaving: (workspaceLocation: WorkspaceLocation, isAutoSaving: boolean) => ({
    workspaceLocation,
    isAutoSaving,
  }),
});

export default newActions;
