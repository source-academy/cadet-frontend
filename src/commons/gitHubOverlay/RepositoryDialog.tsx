import {
  AnchorButton,
  Button,
  Classes,
  Dialog,
  DialogBody,
  DialogFooter,
  Intent,
  Radio,
  RadioGroup,
} from '@blueprintjs/core';
import classNames from 'classnames';
import { useState } from 'react';
import { BRIEF_NOTIFICATION_TIMEOUT_MS } from 'src/commons/utils/notifications/notificationConstants';

import { showWarningMessage } from '../utils/notifications/NotificationsHelper';

export type RepositoryDialogProps = {
  userRepos: { id: number; name: string }[];
  onSubmit: (repoName: string) => void;
};

function RepositoryDialog(props: RepositoryDialogProps) {
  const [repoName, setRepoName] = useState('');

  return (
    <Dialog className="githubDialog" isOpen onClose={handleClose}>
      <div className={classNames('githubDialogHeader', Classes.DIALOG_HEADER)}>
        <h3>Select a Repository</h3>
      </div>
      <DialogBody>
        <RadioGroup
          className="RepositoryRadioGroup"
          onChange={handleSelect}
          selectedValue={repoName}
        >
          {props.userRepos.map(repo => (
            <Radio label={repo.name} key={repo.id} value={repo.name} />
          ))}
        </RadioGroup>
      </DialogBody>
      <DialogFooter
        actions={
          <>
            <Button onClick={handleClose}>Close</Button>
            <AnchorButton onClick={handleSubmit} intent={Intent.PRIMARY}>
              Select
            </AnchorButton>
          </>
        }
      />
    </Dialog>
  );

  function handleSelect(e: React.FormEvent<HTMLInputElement>) {
    setRepoName(e.currentTarget.value);
  }

  function handleClose() {
    props.onSubmit('');
  }

  function handleSubmit() {
    if (repoName === '') {
      showWarningMessage('No repository selected!', BRIEF_NOTIFICATION_TIMEOUT_MS);
    } else {
      props.onSubmit(repoName);
    }
  }
}

export default RepositoryDialog;
