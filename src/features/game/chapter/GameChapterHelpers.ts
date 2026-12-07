import { sortBy } from 'lodash-es';
import { HTTP_STATUS } from 'src/commons/utils/httpStatus';
import { request } from 'src/commons/utils/RequestHelper';

import { store } from '../../../commons/application/store';
import { toTxtPath } from '../assets/TextAssets';
import SourceAcademyGame from '../SourceAcademyGame';
import type { GameChapter } from './GameChapterTypes';

/**
 * Fetches all chapters from the backend
 *
 * @returns {Promise<GameChapter[]>} - All the chapter objects in a list
 */
export async function fetchGameChapters(): Promise<GameChapter[]> {
  const courseId = store.getState().session.courseId;
  const response = await request(`courses/${courseId}/stories`, 'GET', {
    accessToken: SourceAcademyGame.getInstance().getAccountInfo().accessToken,
    refreshToken: SourceAcademyGame.getInstance().getAccountInfo().refreshToken,
  });
  if (!response) {
    return [];
  }
  const chapterDetails = response.status === HTTP_STATUS.OK ? await response.json() : [];
  const sortedChapters = sortBy(chapterDetails, chapterDetail => new Date(chapterDetail.openAt));
  sortedChapters.forEach(chapter => (chapter.filenames = chapter.filenames.map(toTxtPath)));
  return sortedChapters;
}
