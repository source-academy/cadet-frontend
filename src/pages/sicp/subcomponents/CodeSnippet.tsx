import { Card, Elevation, Pre } from '@blueprintjs/core';
import { Resizable } from 're-resizable';
import { useCallback, useMemo } from 'react';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import ControlBar from 'src/commons/controlBar/ControlBar';
import ControlBarCloseButton from 'src/commons/controlBar/ControlBarCloseButton';
import { useResponsive } from 'src/commons/hooks/useResponsive';
import { SourceTheme } from 'src/features/sicp/SourceTheme';
import { useCodeSnippetContext } from 'src/features/sicp/useCodeSnippetContext';
import Playground from 'src/pages/playground/Playground';

export type CodeSnippetProps = OwnProps;
type OwnProps = {
  body: string;
  output: string;
  id: string;
  initialEditorValueHash: string;
  prependLength: number | undefined;
  language?: string;
};

const resizableProps = {
  enable: {
    top: false,
    right: false,
    bottom: true,
    left: false,
    topRight: false,
    bottomRight: false,
    bottomLeft: false,
    topLeft: false,
  },
  defaultSize: {
    width: '100%',
    height: '500px',
  },
  minHeight: '250px',
  maxHeight: '2000px',
};

function CodeSnippet({
  body,
  output,
  id,
  initialEditorValueHash,
  prependLength,
  language,
}: CodeSnippetProps) {
  const context = useCodeSnippetContext();
  const { isMobileBreakpoint } = useResponsive();

  const handleOpen = () => {
    context.setActive(id);
  };

  const handleClose = useCallback(() => {
    context.setActive('0');
  }, [context]);

  const WorkspaceProps = {
    initialEditorValueHash,
    prependLength,
    isSicpEditor: true,

    handleCloseEditor: handleClose,
  };

  const closeButton = useMemo(
    () => <ControlBarCloseButton key="close" handleClose={handleClose} />,
    [handleClose],
  );

  const controlBarProps = {
    editorButtons: [],
    flowButtons: [],
    editingWorkspaceButtons: [closeButton],
  };

  return (
    <div className="sicp-code-snippet">
      {context.active === id ? (
        <div className="sicp-code-snippet-open">
          <ControlBar {...controlBarProps} />
          {isMobileBreakpoint ? (
            <div className="sicp-workspace-container-container">
              <Playground {...WorkspaceProps} />
            </div>
          ) : (
            <div className="sicp-code-snippet-desktop-open">
              <Resizable {...resizableProps}>
                <div className="sicp-workspace-container-container">
                  <Playground {...WorkspaceProps} />
                </div>
              </Resizable>
            </div>
          )}
        </div>
      ) : (
        <Card className="sicp-code-snippet-closed" interactive elevation={Elevation.TWO}>
          <SyntaxHighlighter language={language} style={SourceTheme} onClick={handleOpen}>
            {body}
          </SyntaxHighlighter>
        </Card>
      )}
      {output && (
        <Pre>
          <em>{output}</em>
        </Pre>
      )}
    </div>
  );
}

export default CodeSnippet;
