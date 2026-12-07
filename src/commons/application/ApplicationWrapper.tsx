import { Classes, NonIdealState } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import * as Sentry from '@sentry/react';
import classNames from 'classnames';
import { useEffect, useMemo, useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useSession } from 'src/commons/hooks/useSession';
import { academyRoutes } from 'src/pages/academy/academyRoutes';

import { getFullAcademyRouterConfig, playgroundOnlyRouterConfig } from '../../routes/router-config';
import { getHealth } from '../sagas/RequestsSaga';
import Constants from '../utils/Constants';
import { updateReactRouter } from './actions/CommonsActions';

/**
 * Application wrapper component which figures out which deployment and set of routes to render.
 *
 * There are 2 main types of deployments as follows:
 * 1. Playground-only (stripped-down backendless version of SA - e.g. https://sourceacademy.org)
 * 2. Full Academy (full SA to be deployed and configured with the backend - e.g. https://sourceacademy.nus.edu.sg)
 */
function ApplicationWrapper() {
  const dispatch = useAppDispatch();
  const { isLoggedIn, name, courseId } = useSession();
  const [isApiHealthy, setIsApiHealthy] = useState(true);

  useEffect(() => {
    if (Constants.useBackend) {
      getHealth().then(res => setIsApiHealthy(!!res));
    }
  }, []);

  const router = useMemo(() => {
    const routerConfig = Constants.playgroundOnly
      ? playgroundOnlyRouterConfig
      : getFullAcademyRouterConfig({ name, isLoggedIn, courseId, academyRoutes });

    const r = Sentry.wrapCreateBrowserRouterV7(createBrowserRouter)(routerConfig);
    dispatch(updateReactRouter(r));

    return r;
  }, [name, isLoggedIn, courseId, dispatch]);

  if (!isApiHealthy) {
    return (
      <div className={classNames('NoPage', Classes.DARK)}>
        <NonIdealState
          icon={IconNames.WRENCH}
          title="Under maintenance"
          description="The Source Academy is currently undergoing maintenance. Please try again later."
        />
      </div>
    );
  }

  return <RouterProvider router={router} />;
}

export default ApplicationWrapper;
