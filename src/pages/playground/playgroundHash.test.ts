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
  test('reads the language from language, chapter and evaluator', async () => {
    expect(await languageSelectedBy('language=source&chapter=4&evaluator=Cse')).toEqual([
      { languageId: 'source4', evaluatorId: 'source4Cse', isDefault: false },
    ]);
  });

  test('reads the chapter of a link from before the field was renamed from variant', async () => {
    expect(await languageSelectedBy('language=python&variant=2')).toEqual([
      { languageId: 'python2', evaluatorId: undefined, isDefault: false },
    ]);
  });

  test('prefers chapter over variant', async () => {
    expect(await languageSelectedBy('language=python&chapter=3&variant=2')).toEqual([
      { languageId: 'python3', evaluatorId: undefined, isDefault: false },
    ]);
  });

  test('opens the default language of a chapter from a link of before the language directory', async () => {
    expect(await languageSelectedBy('chap=3&variant=default')).toEqual([
      { languageId: 'source3', evaluatorId: undefined, isDefault: false },
    ]);
  });
});
