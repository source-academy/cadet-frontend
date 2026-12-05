import { IconNames } from '@blueprintjs/icons';

import ControlButton from '../ui/ControlButton';

type Props = {
  onClick?(): void;
};

function ControlBarReturnToAcademyButton({ onClick }: Props) {
  return (
    <ControlButton
      label="Return to Academy"
      icon={IconNames.ARROW_RIGHT}
      onClick={onClick}
      options={{ iconOnRight: true }}
    />
  );
}

export default ControlBarReturnToAcademyButton;
