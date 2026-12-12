import { compressToEncodedURIComponent } from 'lz-string';
import { describe, expect, test } from 'vitest';

import { directoryWith } from '../directory/testDirectory';
import { snippetShareHash } from './snippetShareHash';

describe('snippetShareHash', () => {
  test('names the language of a snippet whose link names none, by the fields of today', () => {
    expect(snippetShareHash('prgrm=abc', directoryWith('source3', 'source3Cse'))).toBe(
      'prgrm=abc&language=source3&evaluator=Cse',
    );
  });

  test('replaces a Source chapter from before the language directory (chap, variant)', () => {
    expect(
      snippetShareHash('chap=3&variant=default&prgrm=abc', directoryWith('source3', 'source3Cse')),
    ).toBe('prgrm=abc&language=source3&evaluator=Cse');
  });

  test('replaces the language that the link names with the selected one', () => {
    expect(
      snippetShareHash(
        'language=python&variant=1&evaluator=Py2js&prgrm=abc',
        directoryWith('python2', null),
      ),
    ).toBe('prgrm=abc&language=python2');
  });

  test('leaves the rest of the link as it is, including the characters a query parser would change', () => {
    // `+` is in the alphabet of lz-string's URL-safe encoding, and a parser reads it as a space.
    const program = compressToEncodedURIComponent('const x = "a+b" + 1;'.repeat(20));
    expect(program).toContain('+');
    const hash = `chap=1&files=${program}&tabs=A+B&isFolder=false`;
    expect(snippetShareHash(hash, directoryWith('source1', null))).toBe(
      `files=${program}&tabs=A+B&isFolder=false&language=source1`,
    );
  });

  test('a language without a chapter has none', () => {
    expect(snippetShareHash('prgrm=abc', directoryWith('pythonFull', 'pythonFullPyodide'))).toBe(
      'prgrm=abc&language=pythonFull',
    );
  });

  test("is the snippet's own link while no language is selected (the directory is loading)", () => {
    expect(snippetShareHash('chap=2&prgrm=abc', directoryWith(null, null))).toBe(
      'chap=2&prgrm=abc',
    );
    expect(snippetShareHash('language=python&variant=1&prgrm=abc', directoryWith(null, null))).toBe(
      'language=python&variant=1&prgrm=abc',
    );
  });

  test('does not mistake the name of another field for a language field', () => {
    expect(
      snippetShareHash('chapters=1&languages=x&prgrm=abc', directoryWith('source1', null)),
    ).toBe('chapters=1&languages=x&prgrm=abc&language=source1');
  });

  test('names the evaluator unless it is the first of the language, the default', () => {
    expect(snippetShareHash('prgrm=abc', directoryWith('source3', 'source3Default'))).toBe(
      'prgrm=abc&language=source3',
    );
    expect(snippetShareHash('prgrm=abc', directoryWith('python2', 'python2Pvml'))).toBe(
      'prgrm=abc&language=python2&evaluator=Pvml',
    );
  });
});
