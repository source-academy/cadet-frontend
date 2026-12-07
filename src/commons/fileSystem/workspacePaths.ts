import type { WorkspaceManagerState } from '../workspace/WorkspaceTypes';

/**
 * Maps workspaces to their file system base path.
 * An empty path indicates that the workspace is not
 * linked to the file system.
 */
export const WORKSPACE_BASE_PATHS: Record<keyof WorkspaceManagerState, string> = {
  assessment: '',
  grading: '',
  playground: '/playground',
  sicp: '/sicp',
};
