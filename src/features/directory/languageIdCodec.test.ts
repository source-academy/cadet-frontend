import { describe, expect, test } from 'vitest';

import { joinEvaluatorId, languageShareFields, splitEvaluatorId } from './languageIdCodec';
import { directoryWith } from './testDirectory';

describe('splitEvaluatorId', () => {
  test('strips the language id prefix', () => {
    expect(splitEvaluatorId('python2', 'python2Pvml')).toBe('Pvml');
    expect(splitEvaluatorId('source1', 'source1Default')).toBe('Default');
  });

  test('returns undefined when the evaluator id does not belong to the language', () => {
    expect(splitEvaluatorId('python2', 'python3Pvml')).toBeUndefined();
  });
});

describe('joinEvaluatorId', () => {
  test('prefixes the evaluator suffix with the language id', () => {
    expect(joinEvaluatorId('python2', 'Pvml')).toBe('python2Pvml');
  });
});

describe('languageShareFields', () => {
  test('names the language by its id and the evaluator by its suffix', () => {
    expect(languageShareFields(directoryWith('source3', 'source3Cse'))).toEqual({
      language: 'source3',
      evaluator: 'Cse',
    });
  });

  test('leaves out the evaluator when it is the first of the language, the default', () => {
    expect(languageShareFields(directoryWith('python2', 'python2Py2js'))).toEqual({
      language: 'python2',
      evaluator: undefined,
    });
    expect(languageShareFields(directoryWith('pythonFull', null))).toEqual({
      language: 'pythonFull',
      evaluator: undefined,
    });
  });

  test('is empty without a selected language', () => {
    expect(languageShareFields(directoryWith(null, null))).toEqual({});
  });
});
