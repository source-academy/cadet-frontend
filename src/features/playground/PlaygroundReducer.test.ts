import { expect, test } from 'vitest';

import { defaultPlayground } from '../../commons/application/ApplicationTypes';
import PlaygroundActions from './PlaygroundActions';
import { PlaygroundReducer } from './PlaygroundReducer';

test('CHANGE_QUERY_STRING sets queryString correctly ', () => {
  const action = {
    type: PlaygroundActions.changeQueryString.type,
    payload: 'hello world',
  } as const;
  expect(PlaygroundReducer(defaultPlayground, action)).toEqual({
    ...defaultPlayground,
    queryString: action.payload,
  });
});

test('share links transition through generating, failure, retry, and success', () => {
  const generating = PlaygroundReducer(defaultPlayground, PlaygroundActions.shortenURL('taken'));
  expect(generating.shareLink).toEqual({ status: 'generating' });
  const failed = PlaygroundReducer(
    generating,
    PlaygroundActions.updateShareLink({ status: 'failed' }),
  );
  expect(failed.shareLink).toEqual({ status: 'failed' });
  const retry = PlaygroundReducer(failed, PlaygroundActions.shortenURL('available'));
  expect(retry.shareLink).toEqual({ status: 'generating' });
  const ready = PlaygroundReducer(
    retry,
    PlaygroundActions.updateShareLink({ status: 'ready', url: '/available' }),
  );
  expect(ready.shareLink).toEqual({ status: 'ready', url: '/available' });
});

test('resetting a pending share link abandons its result', () => {
  const generating = PlaygroundReducer(defaultPlayground, PlaygroundActions.shortenURL('link'));
  const reset = PlaygroundReducer(generating, PlaygroundActions.resetShareLink());
  expect(reset.shareLink).toEqual({ status: 'idle' });
  expect(
    PlaygroundReducer(reset, PlaygroundActions.updateShareLink({ status: 'ready', url: '/stale' }))
      .shareLink,
  ).toEqual({ status: 'idle' });
});
