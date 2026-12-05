import { Classes } from '@blueprintjs/core';
import { useState } from 'react';
import { useRequest } from 'src/commons/hooks/useRequest';
import { defaultChapter } from 'src/features/gameSimulator/GameSimulatorConstants';
import { fetchChapters, fetchTextAssets } from 'src/features/gameSimulator/GameSimulatorService';
import type { ChapterDetail } from 'src/features/gameSimulator/GameSimulatorTypes';

import ChapterPublisherEditor from './ChapterPublisherEditor';

/**
 * This components renders the Chapter Publisher component in the Game Simulator.
 *
 * @param textAssets - List of all text assets on S3 to choose from.
 */
function ChapterPublisher() {
  const { value: textAssets } = useRequest<string[]>(fetchTextAssets, []);
  const { value: chapters } = useRequest<ChapterDetail[]>(fetchChapters, []);

  const [chosenIndex, setChosenIndex] = useState(defaultChapter.id);

  return (
    <>
      <h3>Publish / Edit Chapters</h3>
      <select
        className={Classes.MENU}
        onChange={e => {
          setChosenIndex(Number(e.currentTarget.value));
        }}
      >
        {chapters.map((chapter, chapterIndex) => (
          <option value={chapterIndex} key={chapterIndex}>
            {`Chapter ${chapterIndex}: ${chapter.title}`}
          </option>
        ))}
        <option value={defaultChapter.id} key={defaultChapter.id}>
          New chapter
        </option>
      </select>
      <br />
      <br />
      <hr />
      <ChapterPublisherEditor
        chapterDetail={chapters[chosenIndex] || defaultChapter}
        chapterFilenames={textAssets}
      />
    </>
  );
}

export default ChapterPublisher;
