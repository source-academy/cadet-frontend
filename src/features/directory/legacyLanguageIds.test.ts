import type { ILanguageDefinition } from '@sourceacademy/language-directory/dist/types';
import { describe, expect, test } from 'vitest';

import { resolveLegacyIds } from './legacyLanguageIds';

const languages = [
  { id: 'javascript4', legacyIds: ['source4'], evaluators: [] },
  { id: 'python2', evaluators: [] },
] as unknown as ILanguageDefinition[];

describe('resolveLegacyIds', () => {
  test('renames a legacy language id and the evaluator that starts with it', () => {
    expect(resolveLegacyIds(languages, 'source4', 'source4Cse')).toEqual({
      languageId: 'javascript4',
      evaluatorId: 'javascript4Cse',
    });
    expect(resolveLegacyIds(languages, 'source4')).toEqual({
      languageId: 'javascript4',
      evaluatorId: undefined,
    });
  });

  test('leaves the ids of a language that was not renamed as they are', () => {
    expect(resolveLegacyIds(languages, 'python2', 'python2Pvml')).toEqual({
      languageId: 'python2',
      evaluatorId: 'python2Pvml',
    });
  });

  test('leaves an unknown id as it is', () => {
    expect(resolveLegacyIds(languages, 'source5', 'source5Cse')).toEqual({
      languageId: 'source5',
      evaluatorId: 'source5Cse',
    });
  });

  test('prefers a current id over a legacy one', () => {
    const both = [
      { id: 'a', evaluators: [] },
      { id: 'b', legacyIds: ['a'], evaluators: [] },
    ] as unknown as ILanguageDefinition[];
    expect(resolveLegacyIds(both, 'a').languageId).toBe('a');
  });
});
