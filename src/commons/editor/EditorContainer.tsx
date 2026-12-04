import { useContext } from 'react';

import { WorkspaceSettingsContext } from '../WorkspaceSettingsContext';
import Editor, { type EditorProps, type EditorTabStateProps } from './Editor';
import EditorTabContainer from './tabs/EditorTabContainer';

type OwnProps = {
  baseFilePath?: string;
  isFolderModeEnabled: boolean;
  activeEditorTabIndex: number | null;
  setActiveEditorTabIndex: (activeEditorTabIndex: number | null) => void;
  removeEditorTabByIndex: (editorTabIndex: number) => void;
  editorTabs: EditorTabStateProps[];
};

export type NormalEditorContainerProps = Omit<EditorProps, keyof EditorTabStateProps> &
  OwnProps & {
    editorVariant: 'normal';
  };

export type EditorContainerProps = NormalEditorContainerProps;

const createNormalEditorTab =
  (editorProps: Omit<EditorProps, keyof EditorTabStateProps>) =>
  // eslint-disable-next-line react/display-name
  (editorTabStateProps: EditorTabStateProps) => {
    return <Editor {...editorProps} {...editorTabStateProps} />;
  };

function EditorContainer(props: EditorContainerProps) {
  const [workspaceSettings] = useContext(WorkspaceSettingsContext)!;
  const {
    baseFilePath,
    isFolderModeEnabled,
    activeEditorTabIndex,
    setActiveEditorTabIndex,
    removeEditorTabByIndex,
    editorTabs,
    ...editorProps
  } = props;
  editorProps.editorBinding = workspaceSettings.editorBinding;

  const createEditorTab = createNormalEditorTab(editorProps);

  if (activeEditorTabIndex === null) {
    return (
      <div className="editor-container">
        <h1>Double click on a file in the sidebar to start editing!</h1>
      </div>
    );
  }

  // Editor tabs in workspaces which do not support Folder mode will not have associated file paths.
  const filePaths = editorTabs.map(editorTabState => editorTabState.filePath ?? 'UNKNOWN');

  return (
    <div className="editor-container">
      {isFolderModeEnabled && (
        <EditorTabContainer
          baseFilePath={baseFilePath ?? ''}
          activeEditorTabIndex={activeEditorTabIndex}
          filePaths={filePaths}
          setActiveEditorTabIndex={setActiveEditorTabIndex}
          removeEditorTabByIndex={removeEditorTabByIndex}
        />
      )}
      {createEditorTab(editorTabs[activeEditorTabIndex])}
    </div>
  );
}

export default EditorContainer;
