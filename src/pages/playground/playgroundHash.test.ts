import { describe, expect, test, vi } from 'vitest';

import LanguageDirectoryActions from '../../features/directory/LanguageDirectoryActions';
import { handleHash } from './playgroundHash';

async function languageSelectedBy(hash: string) {
  const dispatch = vi.fn();
  await handleHash(hash, 'playground', dispatch, null);
  return dispatch.mock.calls
    .map(([action]) => action)
    .filter(action => action.type === LanguageDirectoryActions.setSelectedLanguage('x').type)
    .map(action => action.payload);
}

describe('handleHash', () => {
  test('reads the language id from language and the evaluator suffix from evaluator', async () => {
    expect(await languageSelectedBy('language=source4&evaluator=Cse')).toEqual([
      { languageId: 'source4', evaluatorId: 'source4Cse', isDefault: false },
    ]);
  });

  test('reads a link that split the language id into language and variant', async () => {
    expect(await languageSelectedBy('language=python&variant=2')).toEqual([
      { languageId: 'python2', evaluatorId: undefined, isDefault: false },
    ]);
  });

  test('opens the default language of a chapter from a link of before the language directory', async () => {
    expect(await languageSelectedBy('chap=3&variant=default')).toEqual([
      { languageId: 'source3', evaluatorId: undefined, isDefault: false },
    ]);
  });
});
