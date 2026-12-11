import { IconNames } from '@blueprintjs/icons';

import ControlButton from '../ui/ControlButton';

type Props = {
  onClick?(): void;
};

function ControlBarResetButton({ onClick }: Props) {
  return <ControlButton label="Reset" icon={IconNames.REPEAT} onClick={onClick} />;
}

export default ControlBarResetButton;
