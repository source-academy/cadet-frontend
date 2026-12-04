import {
  Button,
  type ButtonProps,
  Classes,
  Dialog,
  DialogBody,
  DialogFooter,
  type DialogProps,
  type IconName,
  Intent,
} from '@blueprintjs/core';
import classNames from 'classnames';

import classes from './ConfirmDialog.module.scss';

export type ConfirmDialogProps<T> = {
  icon?: IconName;
  title?: string;
  contents?: React.ReactNode;
  choices: Array<{ key: T; label: string; intent?: Intent; props?: ButtonProps }>;
  largeButtons?: boolean;
  escapeResponse?: T;
  onResponse: (response: T) => void;
  isOpen?: boolean;
  props?: Omit<DialogProps, 'isOpen'>;
};

function ConfirmDialog<T>({
  icon,
  title,
  contents,
  choices,
  largeButtons,
  escapeResponse,
  onResponse,
  isOpen,
  props: dialogProps,
}: ConfirmDialogProps<T>) {
  const buttons = choices.map((choice, i) => (
    <Button
      key={i}
      onClick={() => onResponse && onResponse(choice.key)}
      intent={choice.intent}
      fill={largeButtons}
      className={classNames(largeButtons && classes['large-button'])}
      {...choice.props}
    >
      {choice.label}
    </Button>
  ));
  const escapeHandler =
    typeof escapeResponse === 'undefined'
      ? undefined
      : () => onResponse && onResponse(escapeResponse);
  return (
    <Dialog
      className={classNames(Classes.DARK, classes['ConfirmDialog'])}
      title={title}
      isCloseButtonShown={typeof title === 'undefined' ? undefined : false}
      canEscapeKeyClose={!!escapeHandler}
      onClose={escapeHandler}
      isOpen={isOpen}
      icon={icon}
      {...dialogProps}
    >
      <DialogBody>{contents}</DialogBody>
      <DialogFooter actions={!largeButtons && <>{buttons}</>}>
        {largeButtons && buttons}
      </DialogFooter>
    </Dialog>
  );
}

export default ConfirmDialog;
