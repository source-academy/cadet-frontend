import { Button, FocusStyleManager, Tooltip } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useFullscreenElement } from '@mantine/hooks';
import type { Enable, NumberSize, ResizeCallback } from 're-resizable';
import { Resizable } from 're-resizable';
import type { Direction } from 're-resizable/lib/resizer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';

import ControlBar, { type ControlBarProps } from '../controlBar/ControlBar';
import EditorContainer, { type EditorContainerProps } from '../editor/EditorContainer';
import { useDimensions } from '../hooks/useDimensions';
import McqChooser, { type McqChooserProps } from '../mcqChooser/McqChooser';
import NavigationPrompt from '../navigation/NavigationPrompt';
import Repl, { type ReplProps } from '../repl/Repl';
import SideContent, { type SideContentProps } from '../sideContent/SideContent';
import type { SideContentType } from '../sideContent/SideContentTypes';
import SideBar, { type SideBarTab } from '../ui/sideBar/SideBar';

export type WorkspaceProps = {
  handleSideContentHeightChange: (height: number) => void;
  // Either editorProps or mcqProps must be provided
  controlBarProps: ControlBarProps;
  editorContainerProps?: EditorContainerProps;
  hasUnsavedChanges?: boolean;
  mcqProps?: McqChooserProps;
  replProps: ReplProps;
  sideBarProps: {
    tabs: SideBarTab<SideContentType>[];
  };
  sideContentProps: SideContentProps;
  sideContentIsResizeable?: boolean;
};

function Workspace(props: WorkspaceProps) {
  const sideBarResizable = useRef<Resizable | null>(null);
  const contentContainerDiv = useRef<HTMLDivElement>(null);
  const editorDividerDiv = useRef<HTMLDivElement>(null);
  const leftParentResizable = useRef<Resizable | null>(null);
  const maxDividerHeight = useRef<number | null>(null);
  const sideDividerDiv = useRef<HTMLDivElement>(null);
  const [contentContainerWidth] = useDimensions(contentContainerDiv);
  const [expandedSideBarWidth, setExpandedSideBarWidth] = useState(200);
  const [isSideBarExpanded, setIsSideBarExpanded] = useState(true);
  const isVscode = useAppSelector(state => state.vscode.isVscode);

  const sideBarCollapsedWidth = 40;

  const expandSideBar = () => setIsSideBarExpanded(true);
  const collapseSideBar = () => setIsSideBarExpanded(false);

  useEffect(() => {
    FocusStyleManager.onlyShowFocusOnTabs();
  }, []);

  useEffect(() => {
    if (props.sideContentIsResizeable && maxDividerHeight.current === null) {
      maxDividerHeight.current = sideDividerDiv.current!.clientHeight;
    }
  });

  const onSideBarResizeStop: ResizeCallback = (
    event: MouseEvent | TouchEvent,
    direction: Direction,
    elementRef: HTMLElement,
    delta: NumberSize,
  ) => {
    const sideBarWidth = elementRef.clientWidth;
    if (sideBarWidth !== sideBarCollapsedWidth) {
      setExpandedSideBarWidth(sideBarWidth);
    }
  };
  const isSideBarRendered = props.sideBarProps.tabs.length !== 0;
  const minWidth = isSideBarRendered ? sideBarCollapsedWidth : 'auto';

  const toggleSideBarDividerDisplay: ResizeCallback = (
    event: MouseEvent | TouchEvent,
    direction: Direction,
    elementRef: HTMLElement,
    delta: NumberSize,
  ) => {
    const minWidthThreshold = 100;
    const sideBarWidth = elementRef.clientWidth;
    if (sideBarWidth < minWidthThreshold) {
      const sideBar = sideBarResizable.current;
      if (sideBar === null) {
        throw Error('Reference to SideBar not found when resizing.');
      }
      sideBar.updateSize({ width: sideBarCollapsedWidth, height: '100%' });
      setIsSideBarExpanded(false);
    } else {
      setIsSideBarExpanded(true);
    }
  };

  /**
   * Snaps the left-parent resizable to 100% or 0% when percentage width goes
   * above 95% or below 5% respectively. Also changes the editor divider width
   * in the case of < 5%.
   */
  const toggleEditorDividerDisplay: ResizeCallback = (_a, _b, ref) => {
    const leftThreshold = 5;
    const rightThreshold = 95;
    const editorWidthPercentage =
      ((ref as HTMLDivElement).clientWidth / contentContainerWidth) * 100;
    // update resizable size
    if (editorWidthPercentage > rightThreshold) {
      leftParentResizable.current!.updateSize({ width: '100%', height: '100%' });
    } else if (editorWidthPercentage < leftThreshold) {
      leftParentResizable.current!.updateSize({ width: '0%', height: '100%' });
    }
  };

  /**
   * Hides the side-content-divider div when side-content is resized downwards
   * so that it's bottom border snaps flush with editor's bottom border
   */
  const toggleDividerDisplay: ResizeCallback = (_a, _b, ref) => {
    maxDividerHeight.current =
      sideDividerDiv.current!.clientHeight > maxDividerHeight.current!
        ? sideDividerDiv.current!.clientHeight
        : maxDividerHeight.current;
    const resizableHeight = (ref as HTMLDivElement).clientHeight;
    const rightParentHeight = (ref.parentNode as HTMLDivElement).clientHeight;
    if (resizableHeight + maxDividerHeight.current! + 2 > rightParentHeight) {
      sideDividerDiv.current!.style.display = 'none';
    } else {
      sideDividerDiv.current!.style.display = 'initial';
    }
  };

  /**
   * Pre-condition: `props.editorProps`
   * XOR `props.mcq` are defined.
   */
  const createWorkspaceInput = (props: WorkspaceProps) => {
    if (props.editorContainerProps) {
      return <EditorContainer {...props.editorContainerProps} />;
    } else {
      return <McqChooser {...props.mcqProps!} />;
    }
  };

  const sideContent = <SideContent {...props.sideContentProps} />;
  const resizableSideContent = (
    <Resizable
      bounds="parent"
      className="resize-side-content"
      enable={bottomResizeOnly}
      onResize={toggleDividerDisplay}
      onResizeStop={(_event, _direction, element) =>
        props.handleSideContentHeightChange(element.clientHeight)
      }
    >
      {sideContent}
      <div className="side-content-divider" ref={sideDividerDiv} />
    </Resizable>
  );

  const {
    ref: fullscreenRef,
    toggle: toggleFullscreen,
    fullscreen: isFullscreen,
  } = useFullscreenElement<HTMLDivElement>();

  const [fullscreenContainer, setFullscreenContainer] = useState<HTMLDivElement | null>(null);
  const setFullscreenRefs = useCallback(
    (node: HTMLDivElement | null) => {
      setFullscreenContainer(node);
      fullscreenRef(node);
    },
    [fullscreenRef],
  );

  return (
    <div className="workspace">
      <NavigationPrompt
        when={!!props.hasUnsavedChanges}
        message={'You have changes that may not be saved. Are you sure you want to leave?'}
      />
      <ControlBar {...props.controlBarProps} />
      <div className="workspace-parent">
        <Resizable
          enable={isSideBarRendered ? rightResizeOnly : noResize}
          minWidth={minWidth}
          maxWidth="50%"
          onResize={toggleSideBarDividerDisplay}
          onResizeStop={onSideBarResizeStop}
          ref={sideBarResizable}
          size={{
            width: isSideBarRendered && isSideBarExpanded ? expandedSideBarWidth : minWidth,
            height: '100%',
          }}
          defaultSize={{ width: minWidth, height: '100%' }}
        >
          <SideBar
            {...props.sideBarProps}
            isExpanded={isSideBarExpanded}
            expandSideBar={expandSideBar}
            collapseSideBar={collapseSideBar}
          />
        </Resizable>
        <div className="row content-parent" ref={contentContainerDiv}>
          <div className="editor-divider" ref={editorDividerDiv} />
          {!isVscode && (
            <Resizable
              className="resize-editor left-parent"
              enable={rightResizeOnly}
              minWidth={0}
              onResize={toggleEditorDividerDisplay}
              ref={leftParentResizable}
              defaultSize={{ width: '50%', height: '100%' }}
              as={undefined as any}
            >
              {createWorkspaceInput(props)}
            </Resizable>
          )}
          <div className="right-parent" ref={setFullscreenRefs}>
            {!isVscode && (
              <Tooltip
                className="fullscreen-button"
                content={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                portalContainer={fullscreenContainer || undefined}
              >
                <Button
                  variant="minimal"
                  icon={isFullscreen ? IconNames.MINIMIZE : IconNames.MAXIMIZE}
                  onClick={toggleFullscreen}
                />
              </Tooltip>
            )}
            {props.sideContentIsResizeable === undefined || props.sideContentIsResizeable
              ? resizableSideContent
              : sideContent}
            <Repl {...props.replProps} />
          </div>
        </div>
      </div>
    </div>
  );
}

const rightResizeOnly: Enable = { right: true };
const bottomResizeOnly: Enable = { bottom: true };
const noResize: Enable = {};

export default Workspace;
