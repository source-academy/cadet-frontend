import { SwitchCard } from '@blueprintjs/core';
import { FeatureFlagsActions } from 'src/commons/featureFlags';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';

import type { FlagCardProps } from './FlagCardTypes';
type Props = FlagCardProps<boolean>;
function BooleanFlagCard({ flag, modifiedFlag }: Props) {
  const currentFlag = flag.lockedValue ?? modifiedFlag ?? flag.defaultValue;
  const isModified = modifiedFlag !== undefined;

  const dispatch = useAppDispatch();

  const onChange: React.ChangeEventHandler<HTMLInputElement> = e => {
    dispatch(FeatureFlagsActions.setFlag({ featureFlag: flag, value: !currentFlag }));
  };

  return (
    <SwitchCard
      checked={currentFlag}
      onChange={onChange}
      selected={isModified}
      disabled={flag.isLocked}
    >
      {isModified ? <b>{String(currentFlag)}</b> : String(currentFlag)}
    </SwitchCard>
  );
}

export default BooleanFlagCard;
