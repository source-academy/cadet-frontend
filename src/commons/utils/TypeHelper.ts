import type { actions, SourceActionType } from './ActionsHelper';

type MaybePromise<T, U = T> = T extends Promise<infer V> ? V : U;

type PromiseResolveType<T> = MaybePromise<T, never>;

export type AsyncReturnType<T extends (...args: never[]) => unknown> = PromiseResolveType<
  ReturnType<T>
>;

export type KeysOfType<O, T> = {
  [K in keyof O]: O[K] extends T ? K : never;
}[keyof O];

// Adapted from https://github.com/piotrwitek/typesafe-actions/blob/a1fe54bb150ac1b935bb9ca78361d2d024d2efaf/src/type-helpers.ts#L117-L130
export type ActionType<T extends Record<string, (...args: never[]) => unknown>> = {
  [k in keyof T]: ReturnType<T[k]>;
}[keyof T];

// Copied from redux v4
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/**
 * Prevents invalid keys from being passed in to an object of the specified type argument.
 * All valid keys are made optional (but still properly typed as optional/non-optional)
 * to support use cases with multiple `assertType` calls from spreading subsequent objects.
 *
 * Leverages TypeScript's powerful type inference to return a properly typed object
 * by acting as a "middleware" to verify the type while still respecting the original
 * type of the object.
 */
export const assertType =
  <S extends object>() =>
  // Currying to allow for TS 4.7 instantion expressions to make this generic function specific
  <
    T extends {
      // Do not allow keys that are not in S
      [key in Exclude<keyof T, keyof S>]: never;
    } & {
      // Keys of S should be optional to allow extension
      [key in keyof S]?: S[key];
    } & {
      // But if the key is defined in T, despite being a partial
      // type, the value of T[key] must not be undefined
      // unless undefined is allowed in S. Similar behavior to
      // `--exactOptionalPropertyTypes` flag in tsconfig.json,
      // but this allows us to only enforce it when we want to.
      [key in keyof T]: key extends keyof S ? S[key] : never;
    },
  >(
    obj: T,
    // Keep the original type as inferred by TS
  ): T =>
    obj;

/**
 * Type safe `Object.keys`
 */
export function objectKeys<T extends string | number | symbol>(obj: Record<T, unknown>): T[] {
  return Object.keys(obj) as T[];
}

/**
 * Utility type for getting the key-value tuple types
 * of a record
 */
type DeconstructRecord<T extends object> = Exclude<
  {
    [K in keyof T]: [K, T[K]];
  }[keyof T],
  undefined
>[];

/**
 * Type safe `Object.entries`
 */
export function objectEntries<T extends object>(obj: T) {
  return Object.entries(obj) as DeconstructRecord<T>;
}

/**
 * Utility for extracting the ActionCreator type from all the action
 * creators using the specific type string
 */
export type ActionTypeToCreator<T extends SourceActionType['type']> = Extract<
  (typeof actions)[keyof typeof actions],
  (...args: never[]) => { type: T }
>;
