import { render } from '@testing-library/react';
import { act } from 'react';

export const renderTree = async (element: React.ReactElement) => {
  const app = render(element);
  await act(() => app);
  return app.asFragment();
};

// TODO(#4671): Remove and replace with renderTree directly
export const renderTreeJson = async (element: React.ReactElement) => {
  const app = await renderTree(element);
  return app;
};

/**
 * Recursively traverses a nested object and returns all matches.
 */
export function deepFilter<T>(
  nestedObject: T,
  matchFn: (e: T) => boolean,
  getChildren: (e: T) => T[] | undefined,
) {
  const matches: any[] = [];

  function helper(obj: T) {
    if (matchFn(obj)) {
      matches.push(obj);
    }

    const children = getChildren(obj);
    if (children && Array.isArray(children)) {
      children.forEach(e => {
        if (e) {
          helper(e);
        }
      });
    }
  }

  helper(nestedObject);
  return matches;
}

// TODO(#4671): Fix type inference for this function,
// then use it in tests. We no longer need to
// check the action type as everything gets migrated
// to RTK and explicit action types are no longer needed.
// /**
//  * The `expectActionPayload` function is used to test the payload
//  * of an action.
//  * @param action The action to test
//  */
// export function expectActionPayload<Action extends ActionCreatorWithPreparedPayload<any, any>>(
//   action: ReturnType<Action>
// ) {
//   const payload: ReturnType<Action>['payload'] = action.payload;
//   return expect(payload);
// }
