import { Position, Tooltip } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';

import ControlButton from '../ui/ControlButton';

type Props = {
  handleEditorEval: () => void;
  key: string;
  isEntrypointFileDefined: boolean;
  color?: string;
  className?: string;
};

function ControlBarRunButton(props: Props) {
  const tooltipContent = props.isEntrypointFileDefined
    ? '...or press shift-enter in the editor'
    : 'Open a file to evaluate the program with the file as the entrypoint';
  return (
    <Tooltip content={tooltipContent} placement={Position.TOP}>
      <ControlButton
        label="Run"
        icon={IconNames.PLAY}
        onClick={props.handleEditorEval}
        options={{ iconColor: props.color, className: props.className }}
        isDisabled={!props.isEntrypointFileDefined}
      />
    </Tooltip>
  );
}

export default ControlBarRunButton;
