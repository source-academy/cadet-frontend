import { Intent, type ToastProps } from '@blueprintjs/core';

import { notification } from './createNotification';
import { DEFAULT_NOTIFICATION_TIMEOUT_MS } from './notificationConstants';

export const showSuccessMessage = (
  message: string | React.ReactElement,
  timeout: number = DEFAULT_NOTIFICATION_TIMEOUT_MS,
  key?: string,
) =>
  notification.show(
    {
      intent: Intent.SUCCESS,
      message,
      timeout,
    },
    key,
  );

export const showWarningMessage = (
  message: string | React.ReactElement,
  timeout: number = DEFAULT_NOTIFICATION_TIMEOUT_MS,
  key?: string,
) =>
  notification.show(
    {
      intent: Intent.WARNING,
      message,
      timeout,
    },
    key,
  );

export const showDangerMessage = (
  message: string | React.ReactElement,
  timeout: number = DEFAULT_NOTIFICATION_TIMEOUT_MS,
  key?: string,
) =>
  notification.show(
    {
      intent: Intent.DANGER,
      message,
      timeout,
    },
    key,
  );

export const showMessage = (props: ToastProps, key?: string) => notification.show(props, key);

export const dismiss = (key: string) => notification.dismiss(key);
