import { Button, Classes } from '@blueprintjs/core';
import classNames from 'classnames';
import { NavLink } from 'react-router';

import { useResponsive } from '../../hooks/useResponsive';
import { filterNotificationsByType } from '../../notifications/NotificationBadgeHelper';
import NotificationBadge from '../../notifications/SessionNotificationBadge';
import type { NavbarEntryInfo } from '../NavigationBarTypes';

type Props = NavbarEntryInfo;

function DesktopNavLink({
  hiddenInBreakpoints,
  disabled,
  to,
  text,
  icon,
  hasNotifications,
}: Props) {
  const responsive = useResponsive();
  const shouldHide = hiddenInBreakpoints?.some(bp => responsive[bp]);
  return disabled ? null : (
    <NavLink
      className={({ isActive }) => classNames(isActive && Classes.ACTIVE)}
      to={to}
      key={text}
      title={text}
    >
      <Button variant="minimal" icon={icon}>
        {!shouldHide && text}
      </Button>
      {hasNotifications && (
        <NotificationBadge notificationFilter={filterNotificationsByType(text)} disableHover />
      )}
    </NavLink>
  );
}

export default DesktopNavLink;
