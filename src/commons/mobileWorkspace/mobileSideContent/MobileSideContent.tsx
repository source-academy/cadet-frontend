import { Classes, Icon, Tab, Tabs, Tooltip } from '@blueprintjs/core';
import classNames from 'classnames';
import { cloneElement } from 'react';
import type { SideContentProps } from 'src/commons/sideContent/SideContent';
import { generateIconId } from 'src/commons/sideContent/SideContentHelper';
import SideContentProvider from 'src/commons/sideContent/SideContentProvider';

import type { ControlBarProps } from '../../controlBar/ControlBar';
import {
  type ChangeTabsCallback,
  type SideContentLocation,
  type SideContentTab,
  type SideContentTabId,
} from '../../sideContent/SideContentTypes';
import MobileControlBar from './MobileControlBar';

export type MobileSideContentProps = Omit<SideContentProps, 'onChange'> & {
  onChange: ChangeTabsCallback;
} & MobileControlBarProps;

type MobileControlBarProps = {
  mobileControlBarProps: ControlBarProps;
};

const renderTab = (tab: SideContentTab, isIOS: boolean) => {
  const iconSize = 20;
  const tabId = tab.id === undefined ? tab.label : tab.id;
  const tabTitle: React.ReactElement = (
    <Tooltip
      content={tab.label}
      onOpening={() => {
        // Handles iOS hover requiring double taps to press the button
        if (isIOS) {
          document.getElementById(generateIconId(tabId))?.click();
        }
      }}
    >
      <div className="side-content-tooltip" id={generateIconId(tabId)}>
        <Icon icon={tab.iconName} size={iconSize} />
      </div>
    </Tooltip>
  );

  return (
    <Tab
      key={tabId}
      id={tabId}
      title={tabTitle}
      disabled={tab.disabled}
      className="side-content-tab"
    />
  );
};

function MobileSideContent({
  renderActiveTabPanelOnly,
  mobileControlBarProps,
  onChange,
  selectedTabId,
  ...props
}: MobileSideContentProps) {
  const isIOS = /iPhone|iPod/.test(navigator.platform);

  /**
   * renderedPanels is not memoized since a change in selectedTabId (when changing tabs)
   * would force React.useMemo to recompute the nullary function anyway
   */
  const renderedPanels = (tabs: SideContentTab[], selectedTabId?: SideContentTabId) => {
    // TODO(#4672): Fix the CSS of all the panels (e.g. subst_visualizer)
    const renderPanel = (tab: SideContentTab, workspaceLocation?: SideContentLocation) => {
      if (!tab.body) {
        return;
      }

      const tabBody: React.ReactElement = workspaceLocation
        ? cloneElement(tab.body, { workspaceLocation } as any)
        : tab.body;

      // Render the other panels only when their corresponding tab is selected
      return (
        <div
          className={tab.id === selectedTabId ? 'mobile-selected-panel' : 'mobile-unselected-panel'}
          key={tab.id}
        >
          {tabBody}
        </div>
      );
    };

    return tabs.map(tab => renderPanel(tab, props.workspaceLocation));
  };

  return (
    <SideContentProvider {...props}>
      {({ tabs: allTabs, selectedTab }) => (
        <>
          {renderedPanels(allTabs, selectedTab)}
          <div className="mobile-tabs-container">
            <Tabs
              id="mobile-side-content"
              onChange={onChange}
              renderActiveTabPanelOnly={renderActiveTabPanelOnly}
              selectedTabId={selectedTab}
              className={classNames(Classes.DARK, 'mobile-side-content')}
            >
              {allTabs.map(tab => renderTab(tab, isIOS))}

              {/* Render the bottom ControlBar 'Cog' button only in the Playground or Sicp Workspace */}
              {(props.workspaceLocation === 'playground' || props.workspaceLocation === 'sicp') && (
                <MobileControlBar {...mobileControlBarProps} />
              )}
            </Tabs>
          </div>
        </>
      )}
    </SideContentProvider>
  );
}

export default MobileSideContent;
