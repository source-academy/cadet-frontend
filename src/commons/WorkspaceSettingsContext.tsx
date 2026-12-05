import { createContext } from 'react';
import { z } from 'zod';

export enum EditorBinding {
  NONE = '',
  VIM = 'vim',
  EMACS = 'emacs',
}

export const WorkspaceSettingsSchema = z.object({ editorBinding: z.enum(EditorBinding) });
export type WorkspaceSettings = z.infer<typeof WorkspaceSettingsSchema>;

export const defaultWorkspaceSettings: WorkspaceSettings = {
  editorBinding: EditorBinding.NONE,
};

/**
 * The WorkspaceSettingsContext stores the local storage-based application settings.
 *
 * The local storage state is initialized in Application.tsx via the useLocalStorageState hook.
 */
export const WorkspaceSettingsContext = createContext<
  [WorkspaceSettings, React.Dispatch<React.SetStateAction<WorkspaceSettings>>] | null
>(null);
