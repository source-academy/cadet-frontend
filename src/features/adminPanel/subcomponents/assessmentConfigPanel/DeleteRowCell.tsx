import { Button, Dialog, DialogBody, DialogFooter, Intent } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useCallback, useState } from 'react';
import type { AssessmentConfiguration } from 'src/commons/assessment/AssessmentTypes';
import ControlButton from 'src/commons/ui/ControlButton';

type Props = {
  data: AssessmentConfiguration;
  onRemove: (row: AssessmentConfiguration) => void;
};

function DeleteRowCell({ data, onRemove }: Props) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const clickHandler = () => {
    setIsDialogOpen(true);
  };
  const handleDelete = useCallback(() => {
    onRemove(data);
    setIsDialogOpen(false);
  }, [onRemove, data]);

  return (
    <>
      <Button icon={IconNames.CROSS} onClick={clickHandler} />
      <Dialog
        icon={IconNames.WARNING_SIGN}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title="Warning"
      >
        <DialogBody>
          <p>
            Are you sure you want to <b>delete</b> the assessment type <i>{data.type}</i>?
          </p>
          <p>
            <b>
              All related assessments, submissions and answers will be deleted as well upon clicking
              the main save button.
            </b>
          </p>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <ControlButton
                label="Cancel"
                icon={IconNames.CROSS}
                onClick={() => setIsDialogOpen(false)}
                options={{ variant: 'default' }}
              />
              <ControlButton
                label="Ok"
                icon={IconNames.TICK}
                onClick={handleDelete}
                options={{ variant: 'default', intent: Intent.WARNING }}
              />
            </>
          }
        />
      </Dialog>
    </>
  );
}

export default DeleteRowCell;
