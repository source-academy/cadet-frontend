import type { ILanguageDefinition } from '@sourceacademy/language-directory/dist/types';

type RenamedLanguage = ILanguageDefinition & { readonly legacyIds?: readonly string[] };

/**
 * Legacy: the current ids for a language and evaluator that were named by the ids that the language
 * had before the language directory renamed it (its `legacyIds`). Share links, saved files and
 * other data from before the rename carry those ids. An evaluator id starts with its language id, so
 * it is renamed with it. Ids that the directory does not list as legacy are returned as they are.
 */
export function resolveLegacyIds(
  languages: readonly ILanguageDefinition[],
  languageId: string,
  evaluatorId?: string,
): { languageId: string; evaluatorId?: string } {
  if (languages.some(language => language.id === languageId)) {
    return { languageId, evaluatorId };
  }
  const renamed = (languages as readonly RenamedLanguage[]).find(language =>
    language.legacyIds?.includes(languageId),
  );
  if (!renamed) {
    return { languageId, evaluatorId };
  }
  return {
    languageId: renamed.id,
    evaluatorId: evaluatorId?.startsWith(languageId)
      ? `${renamed.id}${evaluatorId.slice(languageId.length)}`
      : evaluatorId,
  };
}
