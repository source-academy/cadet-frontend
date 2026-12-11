const blockedKeys = new Set<string>();

export function canWriteLocalStorage(key: string): boolean {
  return !blockedKeys.has(key);
}

export function backupLocalStorage(key: string, original: string): void {
  try {
    let backupKey = `${key}.backup`;
    let suffix = 0;
    while (localStorage.getItem(backupKey) !== null) {
      if (localStorage.getItem(backupKey) === original) {
        return;
      }
      backupKey = `${key}.backup.${++suffix}`;
    }
    localStorage.setItem(backupKey, original);
  } catch {
    // A failed backup must not allow an automatic save to overwrite recoverable data.
    blockedKeys.add(key);
    throw new Error('Unable to back up invalid local storage');
  }
}
