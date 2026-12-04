import { Card, Icon, NumericInput } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useRef } from 'react';
import { FeatureFlagsActions } from 'src/commons/featureFlags';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';

import type { FlagCardProps } from './FlagCardTypes';
type Props = FlagCardProps<number>;
function NumberFlagCard({ flag, modifiedFlag }: Props) {
  const currentFlag = flag.lockedValue ?? modifiedFlag ?? flag.defaultValue;
  const isModified = modifiedFlag !== undefined;

  const inputRef = useRef<HTMLInputElement>(null);

  const dispatch = useAppDispatch();

  const onValueChange = (value: number) => {
    dispatch(FeatureFlagsActions.setFlag({ featureFlag: flag, value: value }));
  };

  return (
    <Card interactive onClick={() => inputRef.current?.focus()}>
      <NumericInput
        fill
        selectAllOnFocus
        disabled={flag.isLocked}
        defaultValue={String(currentFlag)}
        onValueChange={onValueChange}
        rightElement={isModified ? <Icon icon={IconNames.ASTERISK} /> : undefined}
        inputRef={inputRef}
      />
    </Card>
  );
}

export default NumberFlagCard;
