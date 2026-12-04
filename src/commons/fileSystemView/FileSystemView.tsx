import { Icon } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import path from 'path';
import { useState } from 'react';
import { BROWSER_FS_DIRECTORY_MODE } from 'src/commons/fileSystem/fileSystemConstants';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';

import { showSimpleErrorDialog } from '../utils/DialogHelper';
import type { WorkspaceLocation } from '../workspace/WorkspaceTypes';
import classes from './FileSystemView.module.css';
import FileSystemViewContextMenu from './FileSystemViewContextMenu';
import FileSystemViewIndentationPadding from './FileSystemViewIndentationPadding';
import FileSystemViewList from './FileSystemViewList';
import FileSystemViewPlaceholderNode from './FileSystemViewPlaceholderNode';

type Props = {
  workspaceLocation: WorkspaceLocation;
  basePath: string;
};

function FileSystemView({ workspaceLocation, basePath }: Props) {
  const fileSystem = useAppSelector(state => state.fileSystem.inBrowserFileSystem);

  const [isAddingNewFile, setIsAddingNewFile] = useState(false);
  const [isAddingNewDirectory, setIsAddingNewDirectory] = useState(false);
  const [fileSystemViewListKey, setFileSystemViewListKey] = useState(0);

  const handleCreateNewFile = () => setIsAddingNewFile(true);
  const handleCreateNewDirectory = () => setIsAddingNewDirectory(true);
  // Forcibly re-render any child components in which the value `key` is passed as the prop `key`.
  // See https://github.com/source-academy/frontend/wiki/File-System#handling-file-system-updates.
  const forceRefreshFileSystemViewList = () =>
    setFileSystemViewListKey((fileSystemViewListKey + 1) % 2);

  if (fileSystem === null) {
    return <div className={classes['file-system-view-error']}>Unable to load file system.</div>;
  }

  const createNewFile = (fileName: string) => {
    const newFilePath = path.join(basePath, fileName);

    // Check whether the new file path already exists to prevent overwriting of existing files & directories.
    fileSystem.exists(newFilePath, newFilePathExists => {
      if (newFilePathExists) {
        showSimpleErrorDialog({
          title: 'Unable to create file',
          contents: (
            <p>
              A file or folder <b>{fileName}</b> already exists in this location. Please choose a
              different name.
            </p>
          ),
          label: 'OK',
        }).then(() => {});
        return;
      }

      fileSystem.writeFile(newFilePath, '', err => {
        if (err) {
          console.error(err);
        }

        forceRefreshFileSystemViewList();
      });
    });
  };
  const createNewDirectory = (directoryName: string) => {
    const newDirectoryPath = path.join(basePath, directoryName);

    // Check whether the new directory path already exists to prevent overwriting of existing files & directories.
    fileSystem.exists(newDirectoryPath, newDirectoryPathExists => {
      if (newDirectoryPathExists) {
        showSimpleErrorDialog({
          title: 'Unable to create directory',
          contents: (
            <p>
              A file or folder <b>{directoryName}</b> already exists in this location. Please choose
              a different name.
            </p>
          ),
          label: 'OK',
        }).then(() => {});
        return;
      }

      fileSystem.mkdir(newDirectoryPath, BROWSER_FS_DIRECTORY_MODE, err => {
        if (err) {
          console.error(err);
        }

        forceRefreshFileSystemViewList();
      });
    });
  };

  return (
    <div className={classes['file-system-view-container']}>
      <FileSystemViewList
        workspaceLocation={workspaceLocation}
        key={fileSystemViewListKey}
        fileSystem={fileSystem}
        basePath={basePath}
        indentationLevel={0}
      />
      {isAddingNewFile && (
        <div className={classes['file-system-view-node-container']}>
          <FileSystemViewIndentationPadding indentationLevel={0} />
          <Icon icon={IconNames.DOCUMENT} />
          <FileSystemViewPlaceholderNode
            processFileName={createNewFile}
            removePlaceholder={() => setIsAddingNewFile(false)}
          />
        </div>
      )}
      {isAddingNewDirectory && (
        <div className={classes['file-system-view-node-container']}>
          <FileSystemViewIndentationPadding indentationLevel={0} />
          <Icon icon={IconNames.CHEVRON_RIGHT} />
          <FileSystemViewPlaceholderNode
            processFileName={createNewDirectory}
            removePlaceholder={() => setIsAddingNewDirectory(false)}
          />
        </div>
      )}
      <FileSystemViewContextMenu
        className={classes['file-system-view-empty-space']}
        createNewFile={handleCreateNewFile}
        createNewDirectory={handleCreateNewDirectory}
      />
    </div>
  );
}

export default FileSystemView;
