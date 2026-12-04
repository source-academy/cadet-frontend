import { store } from '../commons/application/store';
import MainSaga from '../commons/sagas/MainSaga';

export function startApplicationSagas() {
  return store.runSaga(MainSaga);
}
