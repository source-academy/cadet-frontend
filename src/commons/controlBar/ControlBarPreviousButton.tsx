import { IconNames } from '@blueprintjs/icons';

import ControlButton from '../ui/ControlButton';

type Props = {
  onClick?(): void;
  key: string;
  questionProgress: [number, number] | null;
};

function ControlBarPreviousButton(props: Props) {
  return props.questionProgress![0] <= 1 ? null : (
    <ControlButton label="Previous" icon={IconNames.ARROW_LEFT} onClick={props.onClick} />
  );
}

export default ControlBarPreviousButton;
