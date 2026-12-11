import { Button, Classes, Tab, Tabs } from '@blueprintjs/core';
import { useState } from 'react';
import { toTxtPath } from 'src/features/game/assets/TextAssets';
import { toS3Path } from 'src/features/game/utils/GameUtils';
import type { StorageProps } from 'src/features/gameSimulator/GameSimulatorTypes';
import {
  createHeadersWithCors,
  loadFileLocally,
} from 'src/features/gameSimulator/GameSimulatorUtils';

/**
 * This component allows chapter text files to be loaded either from S3, or from the user's local device.
 *
 * @param storageName The field within browser storage to temporarily store the loaded / fetched text file(s).
 * @param s3TxtFiles List of all text assets on S3 to choose from.
 */
function ChapterSimulatorTextLoader({ storageName, s3TxtFiles }: StorageProps) {
  const [chosenFilename, setChosenFilename] = useState(s3TxtFiles[0]);

  function onLoadTxt(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.currentTarget.files) {
      return;
    }
    const [file] = e.currentTarget.files;
    loadFileLocally(storageName, file);
  }

  async function changeChosenFilename(e: React.ChangeEvent<HTMLSelectElement>) {
    const filename = e.currentTarget.value;
    setChosenFilename(filename);
    const response = await fetch(toS3Path(`/stories/${filename}`, true), {
      headers: createHeadersWithCors(),
    });
    const txt = await response.text();
    sessionStorage.setItem(storageName, txt);
  }

  const uploadButton = <input type="file" onChange={onLoadTxt} style={{ width: '250px' }} />;

  const chooseS3Txt = (
    <>
      <select className={Classes.MENU} onChange={changeChosenFilename}>
        {s3TxtFiles.map(file => (
          <option value={file} key={file}>
            {file}
          </option>
        ))}
      </select>
      <Button icon="download" onClick={() => window.open(toTxtPath(chosenFilename))} />
    </>
  );

  return (
    <div className="flex flex-col items-start">
      <hr />
      <Tabs id="Tabs" key="vertical" renderActiveTabPanelOnly>
        <Tab id="own" title="Local" panel={uploadButton} />
        <Tab id="s3" title="S3" panel={chooseS3Txt} />
      </Tabs>
    </div>
  );
}

export default ChapterSimulatorTextLoader;
