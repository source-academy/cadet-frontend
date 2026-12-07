import { useSyncExternalStore } from 'react';

import { getDialogSnapshot, subscribeDialog } from './dialogStore';

function DialogHelper() {
  return useSyncExternalStore(subscribeDialog, getDialogSnapshot);
}

export default DialogHelper;
