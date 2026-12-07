import { createActions } from 'src/commons/redux/utils';

import type { PersistenceFile } from '../persistence/PersistenceTypes';
import type { ShareLinkState } from './PlaygroundTypes';

const PlaygroundActions = createActions('playground', {
  generateLzString: () => ({}),
  shortenURL: (keyword: string) => keyword,
  resetShareLink: undefined,
  updateShareLink: (result: Extract<ShareLinkState, { status: 'ready' | 'failed' }>) => result,
  changeQueryString: (queryString: string) => queryString,
  playgroundUpdatePersistenceFile: (file?: PersistenceFile) => file,
  playgroundUpdateGitHubSaveInfo: (repoName: string, filePath: string, lastSaved: Date) => ({
    repoName,
    filePath,
    lastSaved,
  }),
});

// For compatibility with existing code (reducer)
export const {
  generateLzString,
  shortenURL,
  updateShareLink,
  resetShareLink,
  changeQueryString,
  playgroundUpdatePersistenceFile,
  playgroundUpdateGitHubSaveInfo,
} = PlaygroundActions;

// For compatibility with existing code (actions helper)
export default PlaygroundActions;
