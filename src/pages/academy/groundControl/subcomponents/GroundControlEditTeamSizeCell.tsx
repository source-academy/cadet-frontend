import { Button } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useCallback } from 'react';

import type { AssessmentOverview } from '../../../../commons/assessment/AssessmentTypes';
import Flex from '../../../../commons/ui/Flex';

type Props = {
  onTeamSizeChange: (id: number, newTeamSize: number) => void;
  data: AssessmentOverview;
};

function EditTeamSizeCell({ data, onTeamSizeChange }: Props) {
  const minTeamSize = 1; // Corresponds to an individual assessment
  const teamSize = data.maxTeamSize;

  const changeTeamSize = useCallback(
    (size: number) => {
      if (teamSize === size) {
        return;
      }
      onTeamSizeChange(data.id, size);
    },
    [data.id, teamSize, onTeamSizeChange],
  );

  const handleIncrement = () => {
    const updatedTeamSize = teamSize + 1;
    changeTeamSize(updatedTeamSize);
  };

  const handleDecrement = () => {
    if (teamSize > minTeamSize) {
      const updatedTeamSize = teamSize - 1;
      changeTeamSize(updatedTeamSize);
    }
  };

  return (
    <Flex alignItems="center" style={{ columnGap: '0.5rem' }}>
      <Button
        variant="minimal"
        icon={IconNames.MINUS}
        onClick={handleDecrement}
        disabled={teamSize === minTeamSize}
      />
      <span>{teamSize}</span>
      <Button variant="minimal" icon={IconNames.PLUS} onClick={handleIncrement} />
    </Flex>
  );
}

export default EditTeamSizeCell;
