import { Button, Classes } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useCallback } from 'react';

type Props = {
  handleClick: (id: string) => void;
  id: string;
  name: string;
};
function LoginButton({ handleClick, id, name }: Props) {
  return (
    <Button
      className={Classes.LARGE}
      endIcon={IconNames.LOG_IN}
      onClick={useCallback(() => handleClick(id), [handleClick, id])}
    >
      {`Log in with ${name}`}
    </Button>
  );
}

export default LoginButton;
