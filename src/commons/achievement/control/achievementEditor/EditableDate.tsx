import { Button, Dialog, Tooltip } from '@blueprintjs/core';
import { useState } from 'react';
import { prettifyDate } from 'src/commons/achievement/utils/DateHelper';
import { DatePicker } from 'src/commons/ui/dateTimePickers';

type Props = {
  type: string;
  date?: Date;
  changeDate: (date?: Date) => void;
};

function EditableDate({ type, date, changeDate }: Props) {
  const [isOpen, setOpen] = useState(false);
  const toggleOpen = () => setOpen(!isOpen);

  const hoverText = date === undefined ? `No ${type}` : `${prettifyDate(date)}`;

  return (
    <>
      <Tooltip content={hoverText}>
        <Button variant="outlined" onClick={toggleOpen}>{`${type}`}</Button>
      </Tooltip>
      <Dialog
        isCloseButtonShown={false}
        isOpen={isOpen}
        onClose={toggleOpen}
        style={{
          background: '#fff',
          maxWidth: 'max-content',
          padding: '0.25em',
          textAlign: 'center',
        }}
        title={`${type}`}
      >
        <DatePicker
          onChange={selectedDate => changeDate(selectedDate || undefined)}
          timePickerProps={{ showArrowButtons: true }}
          value={date}
        />
        <Button onClick={() => changeDate(undefined)} text={`Remove ${type}`} />
      </Dialog>
    </>
  );
}

export default EditableDate;
