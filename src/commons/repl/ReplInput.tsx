import '../editor/ace/loadAceModules';
import '../editor/ace/sourceTheme';

import { Classes } from '@blueprintjs/core';
import { Ace } from 'ace-builds';
import classNames from 'classnames';
import { useEffect, useRef } from 'react';
import AceEditor from 'react-ace';
import ReactAce from 'react-ace/lib/ace';
import { useResponsive } from 'src/commons/hooks/useResponsive';

import { useActiveAceMode } from '../editor/useActiveAceMode';
// source mode and chapter imported in Editor.tsx

export type ReplInputProps = {
  handleBrowseHistoryDown: () => void;
  handleBrowseHistoryUp: () => void;
  handleReplValueChange: (newCode: string) => void;
  handleReplEval: () => void;
  onFocus?: (editor: Ace.Editor) => void;
  onBlur?: () => void;
  replValue: string;
  disableScrolling?: boolean;
  replButtons: Array<React.ReactElement | null>;
};

export function ReplInput(props: ReplInputProps) {
  const { onFocus, onBlur } = props;

  const replInput = useRef<ReactAce>(null);
  const replInputBottom = useRef<HTMLDivElement>(null);

  const { isDesktopBreakpoint } = useResponsive();

  const execBrowseHistoryDown: () => void = props.handleBrowseHistoryDown;
  const execBrowseHistoryUp: () => void = props.handleBrowseHistoryUp;
  const execEvaluate = () => {
    props.handleReplEval();
    if (replInputBottom.current && !props.disableScrolling) {
      /**
       * Ensures the REPL AceEditor input is always in view even after multiple REPL eval calls.
       * This feature is disabled in the mobile workspace as it interferes with the UX of the DraggableRepl.
       */
      replInputBottom.current.scrollIntoView();
    }
  };

  useEffect(() => {
    if (!replInput.current) {
      return;
    }
    const editor = replInput.current.editor;
    if (onFocus) {
      editor.on('focus', () => onFocus(editor));
    }
    if (onBlur) {
      editor.on('blur', onBlur);
    }
  });

  useEffect(() => {
    if (!replInputBottom.current || props.disableScrolling) {
      return;
    }
    if (replInputBottom.current.clientWidth >= window.innerWidth - 50) {
      /* There is a bug where
       *   if the workspace has been resized via re-resizable such that the
       *   has disappeared off the screen, width 63
       * then
       *   calling scrollIntoView would cause the Repl to suddenly take up 100%
       *   of the screen width. This pushes the editor off-screen so that the
       *   user can no longer resize the workspace at all
       * Fix: the if condition is true when the Repl has dissapeared off-screen.
       *   (-15 to account for the scrollbar */
    } else {
      replInputBottom.current.scrollIntoView();
    }
  });

  // react-ace's `mode` prop takes the short name and prepends `ace/mode/` itself.
  const mode = useActiveAceMode().replace(/^ace\/mode\//, '');

  const replButtons = () => props.replButtons;

  return (
    <>
      <AceEditor
        className="repl-react-ace react-ace"
        mode={mode}
        theme="source"
        height="1px"
        width="100%"
        value={props.replValue}
        onChange={props.handleReplValueChange}
        commands={[
          {
            name: 'browseHistoryDown',
            bindKey: {
              win: 'Down',
              mac: 'Down',
            },
            exec: execBrowseHistoryDown,
          },
          {
            name: 'browseHistoryUp',
            bindKey: {
              win: 'Up',
              mac: 'Up',
            },
            exec: execBrowseHistoryUp,
          },
          {
            name: 'evaluate',
            bindKey: {
              win: 'Shift-Enter',
              mac: 'Shift-Enter',
            },
            exec: execEvaluate,
          },
        ]}
        minLines={1}
        maxLines={20}
        fontSize={17}
        highlightActiveLine={false}
        showGutter={false}
        showPrintMargin={false}
        setOptions={{
          fontFamily: "'Inconsolata', 'Consolas', monospace",
        }}
        ref={replInput}
      />
      <div className={classNames(Classes.BUTTON_GROUP, Classes.DARK)}>{replButtons()}</div>
      {isDesktopBreakpoint && <div ref={replInputBottom} />}
    </>
  );
}
