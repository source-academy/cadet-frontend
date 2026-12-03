import type { Reducer } from '@reduxjs/toolkit';
import { createReducer } from '@reduxjs/toolkit';

import { defaultPlayground } from '../../commons/application/ApplicationTypes';
import type { SourceActionType } from '../../commons/utils/ActionsHelper';
import {
  changeQueryString,
  playgroundUpdateGitHubSaveInfo,
  playgroundUpdatePersistenceFile,
  resetShareLink,
  shortenURL,
  updateShareLink,
} from './PlaygroundActions';
import type { PlaygroundState } from './PlaygroundTypes';

export const PlaygroundReducer: Reducer<PlaygroundState, SourceActionType> = createReducer(
  defaultPlayground,
  builder => {
    builder
      .addCase(changeQueryString, (state, action) => {
        state.queryString = action.payload;
      })
      .addCase(resetShareLink, state => {
        state.shareLink = { status: 'idle' };
      })
      .addCase(shortenURL, state => {
        state.shareLink = { status: 'generating' };
      })
      .addCase(updateShareLink, (state, action) => {
        // Resetting the share dialog abandons its in-flight result.
        if (state.shareLink.status === 'generating') {
          state.shareLink = action.payload;
        }
      })
      .addCase(playgroundUpdateGitHubSaveInfo, (state, action) => {
        state.githubSaveInfo = action.payload;
      })
      .addCase(playgroundUpdatePersistenceFile, (state, action) => {
        state.persistenceFile = action.payload;
      });
  },
);
