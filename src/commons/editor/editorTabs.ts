import { pick } from 'lodash-es';

import type { EditorTabState } from '../workspace/WorkspaceTypes';
import { type EditorTabStateProps } from './Editor';

export const convertEditorTabStateToProps = (
  editorTab: EditorTabState,
  editorTabIndex: number,
): EditorTabStateProps => {
  return {
    editorTabIndex,
    editorValue: editorTab.value,
    ...pick(editorTab, 'filePath', 'highlightedLines', 'breakpoints', 'newCursorPosition'),
  };
};
