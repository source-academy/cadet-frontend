import type { FSModule } from 'browserfs/dist/node/core/FS';
import { decompressFromEncodedURIComponent } from 'lz-string';
import type { SourceActionType } from 'src/commons/utils/ActionsHelper';
import { recordLegacyUsage } from 'src/commons/utils/legacyUsage';
import WorkspaceActions from 'src/commons/workspace/WorkspaceActions';
import type { WorkspaceLocation } from 'src/commons/workspace/WorkspaceTypes';
import LanguageDirectoryActions from 'src/features/directory/LanguageDirectoryActions';
import { joinEvaluatorId, joinLanguageId } from 'src/features/directory/languageIdCodec';

import { getDefaultFilePath } from '../../commons/application/ApplicationTypes';
import { ensureLeadingSlash, overwriteFilesInWorkspace } from '../../commons/fileSystem/utils';
import { convertParamToBoolean, convertParamToInt } from '../../commons/utils/ParamParseHelper';
import { type IParsedQuery, parseQuery } from '../../commons/utils/QueryHelper';
import { WORKSPACE_BASE_PATHS } from '../fileSystem/createInBrowserFileSystem';

export async function handleHash(
  hash: string,
  workspaceLocation: WorkspaceLocation,
  dispatch: React.Dispatch<SourceActionType>,
  fileSystem: FSModule | null,
) {
  // Make the parsed query string object a Partial because we might access keys which are not set.
  const qs: Partial<IParsedQuery> = parseQuery(hash);

  // For backward compatibility with old share links - 'prgrm' is no longer used.
  const program = qs.prgrm === undefined ? '' : decompressFromEncodedURIComponent(qs.prgrm);

  // By default, create just the default file.
  const defaultFilePath = getDefaultFilePath(workspaceLocation);
  // Some share links have historically encoded file paths without a leading slash (e.g.
  // `playground/program.py` instead of `/playground/program.py`). Normalize them here so
  // they match WORKSPACE_BASE_PATHS everywhere else they're used below (the BrowserFS write,
  // and the removeEditorTabsForDirectory/addEditorTab dispatches).
  const files: Record<string, string> =
    qs.files === undefined
      ? {
          [defaultFilePath]: program,
        }
      : Object.fromEntries(
          Object.entries(parseQuery(decompressFromEncodedURIComponent(qs.files))).map(
            ([filePath, contents]) => [ensureLeadingSlash(filePath), contents],
          ),
        );
  if (fileSystem !== null) {
    await overwriteFilesInWorkspace(workspaceLocation, fileSystem, files);
  }

  // BrowserFS does not provide a way of listening to changes in the file system, which makes
  // updating the file system view troublesome. To force the file system view to re-render
  // (and thus display the updated file system), we first disable Folder mode.
  dispatch(WorkspaceActions.setFolderMode(workspaceLocation, false));
  const isFolderModeEnabled = convertParamToBoolean(qs.isFolder) ?? false;
  // If Folder mode should be enabled, enabling it after disabling it earlier will cause the
  // newly-added files to be shown. Note that this has to take place after the files are
  // already added to the file system.
  dispatch(WorkspaceActions.setFolderMode(workspaceLocation, isFolderModeEnabled));

  // By default, open a single editor tab containing the default playground file.
  const editorTabFilePaths = (
    qs.tabs?.split(',').map(decompressFromEncodedURIComponent) ?? [defaultFilePath]
  ).map(ensureLeadingSlash);
  // Remove all editor tabs before populating with the ones from the query string.
  dispatch(
    WorkspaceActions.removeEditorTabsForDirectory(
      workspaceLocation,
      WORKSPACE_BASE_PATHS[workspaceLocation],
    ),
  );
  // Add editor tabs from the query string.
  editorTabFilePaths.forEach(filePath =>
    // Fall back on the empty string if the file contents do not exist.
    dispatch(WorkspaceActions.addEditorTab(workspaceLocation, filePath, files[filePath] ?? '')),
  );

  // By default, use the first editor tab.
  const activeEditorTabIndex = convertParamToInt(qs.tabIdx) ?? 0;
  dispatch(WorkspaceActions.updateActiveEditorTabIndex(workspaceLocation, activeEditorTabIndex));
  const legacyChapter = convertParamToInt(qs.chap);
  if (qs.language) {
    // Conductor-based languages (e.g. Python) aren't part of the js-slang Chapter enum, so
    // they're shared via separate `language`/`variant`/`evaluator` params instead of
    // `chap`/`variant`. Reassemble the directory's compound ids from those three fields.
    const languageId = joinLanguageId(qs.language, qs.variant);
    const evaluatorId = qs.evaluator ? joinEvaluatorId(languageId, qs.evaluator) : undefined;
    dispatch(LanguageDirectoryActions.setSelectedLanguage(languageId, evaluatorId));
  } else if (legacyChapter !== null && legacyChapter >= 1 && legacyChapter <= 4) {
    // Links from before the language directory encode a Source chapter in `chap`; the
    // directory's Source languages are named after them. The old variants (typed, native, ...)
    // have no directory counterpart, so they open the chapter's default.
    recordLegacyUsage('share-link-chapter');
    dispatch(
      LanguageDirectoryActions.setSelectedLanguage(joinLanguageId('source', `${legacyChapter}`)),
    );
  }
}
