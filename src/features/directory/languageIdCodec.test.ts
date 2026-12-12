import { describe, expect, test } from 'vitest';

import { joinEvaluatorId, languageShareFields, splitEvaluatorId } from './languageIdCodec';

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
    expect(languageShareFields('source4', 'source4Cse')).toEqual({
      language: 'source4',
      evaluator: 'Cse',
    });
    expect(languageShareFields('pythonFull', null)).toEqual({
      language: 'pythonFull',
      evaluator: undefined,
    });
  });

  test('is empty without a selected language', () => {
    expect(languageShareFields(null, null)).toEqual({});
  });
});
