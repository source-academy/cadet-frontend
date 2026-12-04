import { Card } from '@blueprintjs/core';

import type { FlagCardProps } from './FlagCardTypes';
type Props = FlagCardProps<unknown>;
function UnknownFlagCard({ children }: Props) {
  return <Card interactive>{children}</Card>;
}

export default UnknownFlagCard;
