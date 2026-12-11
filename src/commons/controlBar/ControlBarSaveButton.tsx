import { Intent } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';

import ControlButton from '../ui/ControlButton';

type Props = {
  onClickSave?(): void;
  key: string;
  hasUnsavedChanges?: boolean;
  isDisabled?: boolean;
};

function ControlBarSaveButton(props: Props) {
  const saveButtonOpts = props.hasUnsavedChanges ? { intent: Intent.WARNING, minimal: false } : {};

  return (
    <ControlButton
      label="Save"
      icon={IconNames.FLOPPY_DISK}
      onClick={props.onClickSave}
      options={saveButtonOpts}
      isDisabled={props.isDisabled}
    />
  );
}

export default ControlBarSaveButton;
