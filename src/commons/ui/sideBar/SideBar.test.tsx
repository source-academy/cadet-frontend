import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import SideBar, { type SideBarTab } from './SideBar';

test('accepts application-defined tabs and delegates expansion and collapse', () => {
  const expandSideBar = vi.fn();
  const collapseSideBar = vi.fn();
  const tabs: SideBarTab<'first' | 'second'>[] = [
    { id: 'first', label: 'First', body: <div>First panel</div>, iconName: 'home' },
    { id: 'second', label: 'Second', body: <div>Second panel</div>, iconName: 'home' },
  ];
  const { rerender } = render(
    <SideBar
      tabs={tabs}
      isExpanded
      expandSideBar={expandSideBar}
      collapseSideBar={collapseSideBar}
    />,
  );
  fireEvent.click(screen.getByText('First'));
  expect(collapseSideBar).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('Second'));
  expect(expandSideBar).toHaveBeenCalledOnce();
  expect(screen.getByText('Second panel')).toBeInTheDocument();
  rerender(
    <SideBar
      tabs={tabs.slice(0, 1)}
      isExpanded
      expandSideBar={expandSideBar}
      collapseSideBar={collapseSideBar}
    />,
  );
  expect(screen.getByText('First panel')).toBeInTheDocument();
});
