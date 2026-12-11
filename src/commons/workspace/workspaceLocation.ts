import type { WorkspaceLocation } from './WorkspaceTypes';

export const getWorkspaceLocation = (action: {
  payload?: { workspaceLocation?: WorkspaceLocation };
}): WorkspaceLocation => {
  return action.payload?.workspaceLocation ?? 'assessment';
};
