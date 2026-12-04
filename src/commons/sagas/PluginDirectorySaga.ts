import type { IPluginDefinition } from '@sourceacademy/plugin-directory'; // importing from /dist/types fails for some reason
import { call, fork, put, select } from 'redux-saga/effects';

import { selectDirectoryPluginUrl } from '../../features/directory/flagDirectoryPluginUrl';
import PluginDirectoryActions from '../../features/directory/PluginDirectoryActions';
import { combineSagaHandlers } from '../redux/utils';

const pluginDirectoryHandlers = combineSagaHandlers({
  [PluginDirectoryActions.fetchPlugins.type]: function* () {
    const url = yield select(selectDirectoryPluginUrl);
    const response = yield call(fetch, url);
    if (!response.ok) {
      throw new Error(`Can't retrieve plugin directory: ${response.status}`);
    }
    const result: IPluginDefinition[] = yield call([response, 'json']);
    yield put(PluginDirectoryActions.setPlugins(result));
  },
});

function* PluginDirectorySaga() {
  yield fork(pluginDirectoryHandlers);
  yield put(PluginDirectoryActions.fetchPlugins());
}

export default PluginDirectorySaga;
