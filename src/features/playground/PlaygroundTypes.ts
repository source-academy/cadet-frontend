import type { GitHubSaveInfo } from '../github/GitHubTypes';
import type { PersistenceFile } from '../persistence/PersistenceTypes';

export type ShareLinkState =
  | { status: 'idle' }
  | { status: 'generating' }
  | { status: 'ready'; url: string }
  | { status: 'failed' };

export type PlaygroundState = {
  readonly queryString?: string;
  readonly shareLink: ShareLinkState;
  readonly persistenceFile?: PersistenceFile;
  readonly githubSaveInfo: GitHubSaveInfo;
};
