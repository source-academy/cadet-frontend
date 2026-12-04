import { Intent, Popover, PopoverInteractionKind, Position, Tag } from '@blueprintjs/core';

type NotificationBadgeItem<Id extends string | number = string | number> = {
  id: Id;
  message: React.ReactNode;
};

type Props<Id extends string | number> = {
  notifications: readonly NotificationBadgeItem<Id>[];
  onRemove?: (id: Id) => void;
  className?: string;
  disableHover?: boolean;
  large?: boolean;
  hoverOpenDelay?: number;
  hoverCloseDelay?: number;
};

const DEFAULT_HOVER_DELAY_MS = 50;

function NotificationBadge<Id extends string | number>({
  notifications,
  onRemove,
  className,
  disableHover = false,
  large,
  hoverOpenDelay = DEFAULT_HOVER_DELAY_MS,
  hoverCloseDelay = DEFAULT_HOVER_DELAY_MS,
}: Props<Id>) {
  if (notifications.length === 0) {
    return null;
  }
  const badge = (
    <Tag intent={Intent.DANGER} round large={large} data-testid="NotificationBadge">
      {notifications.length}
    </Tag>
  );
  if (disableHover) {
    return badge;
  }
  return (
    <Popover
      className={className}
      content={
        <div className="col">
          {notifications.map(notification => (
            <Tag
              className="row badge-tag"
              key={notification.id}
              minimal
              multiline
              onRemove={onRemove ? () => onRemove(notification.id) : undefined}
            >
              {notification.message}
            </Tag>
          ))}
        </div>
      }
      interactionKind={PopoverInteractionKind.HOVER}
      placement={Position.RIGHT}
      hoverOpenDelay={hoverOpenDelay}
      hoverCloseDelay={hoverCloseDelay}
      lazy
    >
      {badge}
    </Popover>
  );
}

export default NotificationBadge;
