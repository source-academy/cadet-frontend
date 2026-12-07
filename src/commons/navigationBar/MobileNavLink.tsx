import { Button, Classes } from '@blueprintjs/core';
import classNames from 'classnames';
import { NavLink } from 'react-router';

import { filterNotificationsByType } from '../notifications/NotificationBadgeHelper';
import NotificationBadge from '../notifications/SessionNotificationBadge';
import type { NavbarEntryInfo } from './NavigationBarTypes';

type Props = NavbarEntryInfo & {
  handleClick?: React.MouseEventHandler<HTMLAnchorElement>;
};
function MobileNavLink({ disabled, to, handleClick, text, icon, hasNotifications }: Props) {
  return disabled ? null : (
    <NavLink
      to={to}
      className={({ isActive }) => classNames(isActive && Classes.ACTIVE)}
      onClick={handleClick}
      key={text}
    >
      <Button variant="minimal" size="large" icon={icon}>
        {text}
      </Button>
      {hasNotifications && (
        <NotificationBadge notificationFilter={filterNotificationsByType(text)} disableHover />
      )}
    </NavLink>
  );
}

export default MobileNavLink;
