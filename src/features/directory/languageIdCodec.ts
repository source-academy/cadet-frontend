import type { LanguageDirectoryState } from './LanguageDirectoryTypes';

// An evaluator id of the language directory is its language id followed by a PascalCase suffix
// (e.g. "python2Pvml" for the language "python2"). Share links name the language by its id and the
// evaluator by the suffix (`language=python2&evaluator=Pvml`), so this module is the single place
// that (de)composes evaluator ids.

export function splitEvaluatorId(languageId: string, evaluatorId: string): string | undefined {
  return evaluatorId.startsWith(languageId) ? evaluatorId.slice(languageId.length) : undefined;
}

export function joinEvaluatorId(languageId: string, evaluatorSuffix: string): string {
  return `${languageId}${evaluatorSuffix}`;
}

/** What `languageShareFields` needs of the state of the language directory. */
type SelectedLanguage = Pick<
  LanguageDirectoryState,
  'selectedLanguageId' | 'selectedEvaluatorId' | 'languageMap'
>;

/**
 * The two fields that a share link names a language by (`language`, `evaluator`), for the selected
 * language and evaluator of the directory; both absent when there is none. The first evaluator of a
 * language is its default, so a link leaves it out and keeps its meaning if the evaluators are
 * reordered.
 */
export function languageShareFields({
  selectedLanguageId,
  selectedEvaluatorId,
  languageMap,
}: SelectedLanguage): { language?: string; evaluator?: string } {
  if (!selectedLanguageId) {
    return {};
  }
  const isDefaultEvaluator =
    languageMap[selectedLanguageId]?.evaluators[0]?.id === selectedEvaluatorId;
  const evaluator =
    selectedEvaluatorId && !isDefaultEvaluator
      ? splitEvaluatorId(selectedLanguageId, selectedEvaluatorId)
      : undefined;
  return { language: selectedLanguageId, evaluator };
}
