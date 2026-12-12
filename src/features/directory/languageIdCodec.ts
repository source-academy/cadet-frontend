// Language directory ids follow an unenforced but consistent convention (see
// @sourceacademy/language-directory's directory.json): a language id is an optional trailing
// chapter number appended to a base name (e.g. "python2", "source1", "pythonFull" has none), and
// an evaluator id is always its language id followed by a PascalCase suffix (e.g. "python2Pvml").
// Share links encode these as three separate fields (language/chapter/evaluator) instead of the
// raw compound ids, so this module is the single place that (de)composes them.

const LANGUAGE_ID_CHAPTER_PATTERN = /^(.+?)(\d+)$/;

export function splitLanguageId(languageId: string): { language: string; chapter?: string } {
  const match = languageId.match(LANGUAGE_ID_CHAPTER_PATTERN);
  if (!match) {
    return { language: languageId };
  }
  return { language: match[1], chapter: match[2] };
}

export function joinLanguageId(language: string, chapter?: string): string {
  return chapter ? `${language}${chapter}` : language;
}

export function splitEvaluatorId(languageId: string, evaluatorId: string): string | undefined {
  return evaluatorId.startsWith(languageId) ? evaluatorId.slice(languageId.length) : undefined;
}

export function joinEvaluatorId(languageId: string, evaluatorSuffix: string): string {
  return `${languageId}${evaluatorSuffix}`;
}

/**
 * The three fields that a share link names a language by (`language`, `chapter`, `evaluator`), for
 * the selected language and evaluator of the directory; all of them absent when there is none.
 */
export function languageShareFields(
  selectedLanguageId: string | null,
  selectedEvaluatorId: string | null,
): { language?: string; chapter?: string; evaluator?: string } {
  if (!selectedLanguageId) {
    return {};
  }
  const { language, chapter } = splitLanguageId(selectedLanguageId);
  const evaluator = selectedEvaluatorId
    ? splitEvaluatorId(selectedLanguageId, selectedEvaluatorId)
    : undefined;
  return { language, chapter, evaluator };
}
