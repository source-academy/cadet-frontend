import { configureStore } from '@reduxjs/toolkit';
import { setAutoFreeze } from 'immer';
import { throttle } from 'lodash-es';
import createSagaMiddleware, { type Saga } from 'redux-saga';
import type { SourceActionType } from 'src/commons/utils/ActionsHelper';

import { generateOctokitInstance } from '../utils/GitHubPersistenceHelper';
import { defaultState, type OverallState } from './ApplicationTypes';
import rootReducer from './reducers/RootReducer';
import { loadStoredState, type SavedState, saveState } from './storedState';

const STORED_STATE_THROTTLE_MS = 1_000;
const DEVTOOLS_HISTORY_LIMIT = 300;

// FIXME(#3294): Hotfix: Disable auto freezing of states for RTK as this breaks the code evaluation sagas
setAutoFreeze(false);

export const store = createStore();

export function createStore(rootSaga?: Saga) {
  const sagaMiddleware = createSagaMiddleware();
  const middleware = [sagaMiddleware];
  const initialStore = loadStore(loadStoredState()) || defaultState;

  const createdStore = configureStore<OverallState, SourceActionType>({
    reducer: rootReducer,
    // Fix for redux-saga type incompatibility
    // See: https://github.com/reduxjs/redux-toolkit/issues/3950
    middleware: middleware as any,
    devTools: { serialize: true, maxAge: DEVTOOLS_HISTORY_LIMIT },
    // We already provide the generic type argument, so we put
    // `as any` to prevent excessively long type inference
    preloadedState: initialStore as any,
    // TODO(#4676): Sentry Redux integration once we update to RTK2
  });

  if (rootSaga) {
    sagaMiddleware.run(rootSaga);
  }

  createdStore.subscribe(
    throttle(() => {
      saveState(createdStore.getState());
    }, STORED_STATE_THROTTLE_MS),
  );

  return Object.assign(createdStore, { runSaga: sagaMiddleware.run });
}

function loadStore(loadedStore: SavedState | undefined) {
  if (!loadedStore) {
    return undefined;
  }
  return {
    ...defaultState,
    session: {
      ...defaultState.session,
      ...(loadedStore.session ? loadedStore.session : {}),
      githubOctokitObject: {
        octokit: loadedStore.session.githubAccessToken
          ? generateOctokitInstance(loadedStore.session.githubAccessToken)
          : undefined,
      },
    },
    featureFlags: {
      modifiedFlags: {
        ...defaultState.featureFlags.modifiedFlags,
        ...loadedStore.featureFlags,
      },
    },
    workspaces: {
      ...defaultState.workspaces,
      playground: {
        ...defaultState.workspaces.playground,
        isFolderModeEnabled: loadedStore.playgroundIsFolderModeEnabled
          ? loadedStore.playgroundIsFolderModeEnabled
          : defaultState.workspaces.playground.isFolderModeEnabled,
        activeEditorTabIndex: loadedStore.playgroundActiveEditorTabIndex
          ? loadedStore.playgroundActiveEditorTabIndex.value
          : defaultState.workspaces.playground.activeEditorTabIndex,
        editorTabs: loadedStore.playgroundEditorTabs
          ? loadedStore.playgroundEditorTabs
          : defaultState.workspaces.playground.editorTabs,
      },
    },
  };
}
