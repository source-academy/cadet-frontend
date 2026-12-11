import Constants from 'src/commons/utils/Constants';

import SourceAcademyGame from '../SourceAcademyGame';
import { courseId } from '../utils/GameUtils';
import { createEmptySaveState } from './GameSaveHelper';
import { FullSaveStateSchema, parseGameSaveResponse } from './GameSaveSchema';
import type { FullSaveState } from './GameSaveTypes';

/**
 * This function saves data to the backend under user's game state.
 *
 * @param fullSaveState - the entire game data that needs to be saved, including game state and userstate
 */
export async function saveData(fullSaveState: FullSaveState) {
  const options = {
    method: 'PUT',
    headers: createHeaders(SourceAcademyGame.getInstance().getAccountInfo().accessToken),
    body: JSON.stringify({
      gameStates: FullSaveStateSchema.parse(fullSaveState),
    }),
  };

  const resp = await fetch(
    `${Constants.backendUrl}/v2/courses/${courseId()}/user/game_states`,
    options,
  );

  if (resp && resp.ok) {
    return resp;
  }
  return;
}

/**
 * This function fetches data from the backend.
 */
export async function loadData(): Promise<FullSaveState> {
  const options = {
    method: 'GET',
    headers: createHeaders(SourceAcademyGame.getInstance().getAccountInfo().accessToken),
  };

  const resp = await fetch(`${Constants.backendUrl}/v2/user`, options);
  if (!resp.ok) {
    throw new Error('Unable to load game save. Your saved progress has not been changed.');
  }
  return parseGameSaveResponse(await resp.json()) ?? createEmptySaveState();
}

/**
 * Format a header object.
 *
 * @param accessToken access token to be used
 */
function createHeaders(accessToken: string): Headers {
  const headers = new Headers();
  headers.append('Accept', 'application/json');
  headers.append('Authorization', `Bearer ${accessToken}`);
  headers.append('Content-Type', 'application/json');
  return headers;
}
