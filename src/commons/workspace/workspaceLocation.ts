import type { WorkspaceLocation } from './WorkspaceTypes';

export const getWorkspaceLocation = (action: any): WorkspaceLocation => {
  return action.payload ? action.payload.workspaceLocation : 'assessment';
};
