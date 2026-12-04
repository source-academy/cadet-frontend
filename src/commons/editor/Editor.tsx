/* eslint-disable simple-import-sort/imports */
// Ace must initialize before its extensions and React adapter.
import 'ace-builds/src-noconflict/ace';
import { Ace, require as acequire, createEditSession } from 'ace-builds';
import { useState } from 'react';
import EditorBase, { type EditorProps } from './EditorBase';
export type {
  EditorHook,
  EditorKeyBindingHandlers,
  EditorProps,
  EditorTabStateProps,
} from './EditorBase';

function createEditorSession(value: string) {
  // Plain text until the selected language's mode has been loaded (see `useActiveAceMode`).
  const mode = new (acequire('ace/mode/text').Mode)();
  return createEditSession(value, mode);
}

function Editor({ filePath, editorValue, ...props }: EditorProps) {
  const [sessions, setSessions] = useState<Record<string, Ace.EditSession>>({});
  // An unnamed document needs the same persistent selection and undo history as a named tab.
  const [defaultEditSession] = useState(() => createEditorSession(editorValue));

  // Initialise edit session if file path has not been seen before.
  if (filePath !== undefined && sessions[filePath] === undefined) {
    setSessions({
      ...sessions,
      [filePath]: createEditorSession(editorValue),
    });
  }

  return (
    <EditorBase
      {...props}
      filePath={filePath}
      editorValue={editorValue}
      session={filePath ? sessions[filePath] : defaultEditSession}
    />
  );
}

export default Editor;
