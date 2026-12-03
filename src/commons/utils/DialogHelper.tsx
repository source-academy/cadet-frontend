import type { IconName } from '@blueprintjs/core';
import { Intent } from '@blueprintjs/core';
import { createRoot, type Root } from 'react-dom/client';

import type { ConfirmDialogProps } from '../ui/dialogs/ConfirmDialog';
import { ConfirmDialog } from '../ui/dialogs/ConfirmDialog';
import DialogHelper from '../ui/dialogs/DialogHelper';
import { dismissDialog, openDialog } from '../ui/dialogs/dialogStore';
import type { PromptDialogProps } from '../ui/dialogs/PromptDialog';
import { PromptDialog } from '../ui/dialogs/PromptDialog';

let dialogRoot: Root | undefined;

export function showDialog(dialog: React.ReactElement | null, dialogOnClose?: () => void) {
  openDialog(dialog, dialogOnClose);

  if (!dialogRoot) {
    const container = document.createElement('div');
    document.body.appendChild(container);
    dialogRoot = createRoot(container);
    dialogRoot.render(<DialogHelper />);
  }
}

export function closeDialog() {
  dismissDialog();
}

export function promisifyDialog<P extends object, R>(
  DialogComponent: React.ComponentType<P>,
  propFn: (resolve: (response: R) => void) => P,
): Promise<R> {
  return new Promise<R>((resolve, reject) => {
    showDialog(<DialogComponent {...propFn(resolve)} />, reject);
  }).finally(closeDialog);
}

export function showConfirmDialog<T>(
  props: Omit<ConfirmDialogProps<T>, 'onResponse'> &
    Partial<Pick<ConfirmDialogProps<T>, 'onResponse'>>,
): Promise<T> {
  return promisifyDialog<ConfirmDialogProps<T>, T>(ConfirmDialog, resolve => ({
    ...props,
    onResponse: resolve,
    isOpen: true,
  }));
}

export interface SimpleConfirmDialogProps {
  icon?: IconName;
  title?: string;
  contents?: React.ReactNode;
  positiveLabel?: string;
  positiveIntent?: Intent;
  negativeLabel?: string;
  props?: Partial<ConfirmDialogProps<boolean>>;
}

export function showSimpleConfirmDialog(props: SimpleConfirmDialogProps): Promise<boolean> {
  return showConfirmDialog<boolean>({
    title: props.title,
    contents: props.contents,
    choices: [
      { key: false, label: props.negativeLabel || 'No' },
      {
        key: true,
        label: props.positiveLabel || 'Yes',
        intent: props.positiveIntent || Intent.SUCCESS,
        props: { type: 'submit' },
      },
    ],
    escapeResponse: false,
    icon: props.icon,
    ...props.props,
  });
}

export interface SimpleErrorDialogProps {
  title?: string;
  contents?: React.ReactNode;
  label?: string;
  props?: Partial<ConfirmDialogProps<boolean>>;
}

export function showSimpleErrorDialog(props: SimpleErrorDialogProps): Promise<boolean> {
  return showConfirmDialog<boolean>({
    title: props.title,
    contents: props.contents,
    choices: [
      {
        key: true,
        label: props.label || 'OK',
        intent: Intent.PRIMARY,
        props: { type: 'submit' },
      },
    ],
    escapeResponse: false,
    icon: 'error',
    ...props.props,
  });
}

export function showSimplePromptDialog(props: {
  title?: string;
  contents?: React.ReactNode;
  positiveLabel?: string;
  negativeLabel?: string;
  props?: Partial<PromptDialogProps<boolean>>;
}) {
  return promisifyDialog<PromptDialogProps<boolean>, { buttonResponse: boolean; value: string }>(
    PromptDialog,
    resolve => ({
      title: props.title,
      contents: props.contents,
      choices: [
        { key: false, label: props.negativeLabel || 'Cancel' },
        {
          key: true,
          label: props.positiveLabel || 'Accept',
          intent: Intent.SUCCESS,
          disableOnInvalid: true,
        },
      ],
      escapeResponse: false,
      enterResponse: true,
      onResponse: (buttonResponse, value) => resolve({ buttonResponse, value }),
      isOpen: true,
      ...props.props,
    }),
  );
}
