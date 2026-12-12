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

/**
 * The two fields that a share link names a language by (`language`, `evaluator`), for the selected
 * language and evaluator of the directory; both absent when there is none.
 */
export function languageShareFields(
  selectedLanguageId: string | null,
  selectedEvaluatorId: string | null,
): { language?: string; evaluator?: string } {
  if (!selectedLanguageId) {
    return {};
  }
  const evaluator = selectedEvaluatorId
    ? splitEvaluatorId(selectedLanguageId, selectedEvaluatorId)
    : undefined;
  return { language: selectedLanguageId, evaluator };
}
