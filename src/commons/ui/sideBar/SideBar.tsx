import { Card, Icon, type IconName } from '@blueprintjs/core';
import classNames from 'classnames';
import { useState } from 'react';

/**
 * @property label The displayed name of the tab.
 * @property body The element to be rendered inside the sidebar tab.
 * @property iconName The name of the displayed icon.
 * @property id An optional application-defined identifier for the tab.
 */
export type SideBarTab<Id extends string = string> = {
  label: string;
  body: React.ReactElement;
  iconName: IconName;
  id?: Id;
};

type Props = {
  tabs: SideBarTab[];
  isExpanded: boolean;
  expandSideBar: () => void;
  collapseSideBar: () => void;
};

function SideBar({ tabs, isExpanded, expandSideBar, collapseSideBar }: Props) {
  const [requestedTabIndex, setSelectedTabIndex] = useState(0);
  const selectedTabIndex = requestedTabIndex < tabs.length ? requestedTabIndex : 0;

  const handleTabSelection = (tabIndex: number) => {
    if (selectedTabIndex === tabIndex) {
      if (isExpanded) {
        collapseSideBar();
      } else {
        expandSideBar();
      }
      return;
    }
    setSelectedTabIndex(tabIndex);
    expandSideBar();
  };

  // Do not render the sidebar if there are no tabs.
  if (tabs.length === 0) {
    return <div className="sidebar-container" />;
  }

  return (
    <div className="sidebar-container">
      <div className="sidebar-tab-container">
        {tabs.map((tab, index) => (
          <Card
            key={index}
            className={classNames('sidebar-tab', {
              selected: isExpanded && selectedTabIndex === index,
            })}
            onClick={() => handleTabSelection(index)}
          >
            <Icon className="sidebar-tab-icon" icon={tab.iconName} size={14} />
            {tab.label}
          </Card>
        ))}
      </div>
      {selectedTabIndex !== null && (
        <Card className="sidebar-panel">{tabs[selectedTabIndex].body}</Card>
      )}
    </div>
  );
}

export default SideBar;
