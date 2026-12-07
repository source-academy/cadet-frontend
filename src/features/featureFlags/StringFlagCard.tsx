import { Card, EditableText } from '@blueprintjs/core';
import { useRef } from 'react';
import { FeatureFlagsActions } from 'src/commons/featureFlags';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';

import type { FlagCardProps } from './FlagCardTypes';
type Props = FlagCardProps<string>;
function StringFlagCard({ flag, modifiedFlag }: Props) {
  const currentFlag = flag.lockedValue ?? modifiedFlag ?? flag.defaultValue;
  const isModified = modifiedFlag !== undefined;

  const inputRef = useRef<HTMLDivElement>(null);

  const dispatch = useAppDispatch();

  const onConfirm = (value: string) => {
    dispatch(FeatureFlagsActions.setFlag({ featureFlag: flag, value: value }));
  };

  if (flag.isLocked) {
    return <Card style={{ overflowY: 'hidden' }}>{currentFlag}</Card>;
  }

  let inputField = (
    <EditableText onConfirm={onConfirm} defaultValue={currentFlag} elementRef={inputRef} />
  );
  if (isModified) {
    inputField = <b>{inputField}</b>;
  }

  return (
    <Card interactive onClick={() => inputRef.current?.focus()} style={{ overflowY: 'hidden' }}>
      {inputField}
    </Card>
  );
}

export default StringFlagCard;
