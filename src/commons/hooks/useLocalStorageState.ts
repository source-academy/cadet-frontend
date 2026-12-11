import { useEffect, useState } from 'react';
import { z } from 'zod';

import { backupLocalStorage, canWriteLocalStorage } from '../utils/localStorageBackup';

export const readLocalStorage = <T>(key: string, defaultValue: T, schema: z.ZodType<T>): T => {
  try {
    const original = window.localStorage.getItem(key);
    if (original === null) {
      return defaultValue;
    }
    try {
      const result = schema.safeParse(JSON.parse(original));
      if (result.success) {
        return result.data;
      }
    } catch {
      // Invalid JSON follows the same recovery path as an invalid value.
    }
    backupLocalStorage(key, original);
  } catch {
    console.warn('Unable to read or back up local storage');
  }
  return defaultValue;
};

export const setLocalStorage = <T>(key: string, value: T) => {
  if (!canWriteLocalStorage(key)) {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    console.warn('Unable to write local storage');
  }
};

/**
 * This hook usage is similar to useState, the only difference
 * being that the state is also written to local storage at the specified key on state updates.
 *
 * When calling this hook, the value will take on the stored value in local storage (if any).
 * If this key-value does not exist in local storage yet, the default value will be used.
 */
export function useLocalStorageState<T>(
  key: string,
  defaultValue: T,
  schema: z.ZodType<T>,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => readLocalStorage(key, defaultValue, schema));

  useEffect(() => {
    setLocalStorage(key, value);
  }, [key, value]);

  return [value, setValue];
}
