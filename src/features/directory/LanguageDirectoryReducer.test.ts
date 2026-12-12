import type { ILanguageDefinition } from '@sourceacademy/language-directory/dist/types';
import { describe, expect, test } from 'vitest';

import { defaultLanguageDirectory } from '../../commons/application/ApplicationTypes';
import LanguageDirectoryActions from './LanguageDirectoryActions';
import { LanguageDirectoryReducer } from './LanguageDirectoryReducer';

const languages = [
  {
    id: 'javascript4',
    legacyIds: ['source4'],
    evaluators: [{ id: 'javascript4Default' }, { id: 'javascript4Cse' }],
  },
  { id: 'python2', evaluators: [{ id: 'python2Pvml' }] },
] as unknown as ILanguageDefinition[];

const loaded = LanguageDirectoryReducer(
  defaultLanguageDirectory,
  LanguageDirectoryActions.setLanguages(languages),
);

describe('selecting a language', () => {
  test('selects the language and evaluator that a legacy id names', () => {
    const state = LanguageDirectoryReducer(
      loaded,
      LanguageDirectoryActions.setSelectedLanguage('source4', 'source4Cse'),
    );
    expect(state.selectedLanguageId).toBe('javascript4');
    expect(state.selectedEvaluatorId).toBe('javascript4Cse');
  });

  test('selects a language by its current id', () => {
    const state = LanguageDirectoryReducer(
      loaded,
      LanguageDirectoryActions.setSelectedLanguage('python2', 'python2Pvml'),
    );
    expect(state.selectedLanguageId).toBe('python2');
    expect(state.selectedEvaluatorId).toBe('python2Pvml');
  });

  test('keeps the id as requested while the directory has not loaded', () => {
    const state = LanguageDirectoryReducer(
      defaultLanguageDirectory,
      LanguageDirectoryActions.setSelectedLanguage('source4', 'source4Cse'),
    );
    expect(state.selectedLanguageId).toBe('source4');
  });
});
