import type { ILanguageDefinition } from '@sourceacademy/language-directory/dist/types';

import type { LanguageDirectoryState } from './LanguageDirectoryTypes';

const language = (id: string, evaluatorSuffixes: string[]) =>
  ({
    id,
    name: id,
    evaluators: evaluatorSuffixes.map(suffix => ({ id: `${id}${suffix}`, name: suffix })),
  }) as unknown as ILanguageDefinition;

const languages = [
  language('source1', ['Default', 'Stepper']),
  language('source3', ['Default', 'Cse']),
  language('python1', ['Py2js']),
  language('python2', ['Py2js', 'Pvml']),
  language('pythonFull', ['Pyodide']),
];

/** A directory of a few languages, with the given language and evaluator selected. */
export function directoryWith(
  selectedLanguageId: string | null,
  selectedEvaluatorId: string | null,
): LanguageDirectoryState {
  return {
    languages,
    languageMap: Object.fromEntries(languages.map(l => [l.id, l])),
    selectedLanguageId,
    selectedEvaluatorId,
    isDefaultSelection: false,
  } as LanguageDirectoryState;
}
