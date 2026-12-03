import { Button, ButtonGroup, Card, Classes, Elevation, H4, Icon } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import classNames from 'classnames';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import SessionActions from 'src/commons/application/actions/SessionActions';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import classes from 'src/styles/Login.module.scss';

import Constants from '../../commons/utils/Constants';

const providers = [...Constants.defaultAuthProviders.entries()].map(([id, { name }]) => ({
  id,
  name,
}));

function LoginPage() {
  const dispatch = useAppDispatch();
  const handleLogin = useCallback(
    (providerId: string) => dispatch(SessionActions.login(providerId)),
    [dispatch],
  );
  const navigate = useNavigate();

  return (
    <div className={classNames(classes['Login'], Classes.DARK)}>
      <Card elevation={Elevation.FOUR}>
        <div className={classes['login-header']}>
          <H4>
            <Icon className={classes['login-icon']} icon={IconNames.LOCK} />
            LOGIN
          </H4>
        </div>
        <div>
          <ButtonGroup fill vertical>
            {Constants.hasNusAuthProviders && (
              <LoginButton
                handleClick={() => navigate('/nus_login')}
                name="NUS"
                id="nus"
                key="nus"
              />
            )}
            {providers.map(({ id, name }) => (
              <LoginButton handleClick={handleLogin} name={name} id={id} key={id} />
            ))}
          </ButtonGroup>
        </div>
      </Card>
    </div>
  );
}

function LoginButton({
  handleClick,
  id,
  name,
}: {
  handleClick: (id: string) => void;
  id: string;
  name: string;
}) {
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

export const Component = LoginPage;
