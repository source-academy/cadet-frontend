type DialogState = {
  dialog: React.ReactElement | null;
  onClose?: () => void;
};

const emptyState: DialogState = { dialog: null };
let state = emptyState;
const listeners = new Set<() => void>();

export function subscribeDialog(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDialogSnapshot() {
  return state.dialog;
}

export function openDialog(dialog: DialogState['dialog'], onClose?: () => void) {
  state = { dialog, onClose };
  listeners.forEach(listener => listener());
}

export function dismissDialog() {
  const onClose = state.onClose;
  // Clear the callback before notifying callers, so closing twice or re-entering closes once.
  state = emptyState;
  listeners.forEach(listener => listener());
  onClose?.();
}
