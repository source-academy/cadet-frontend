import { Button, Card } from '@blueprintjs/core';
import { useNavigate } from 'react-router';
import GradingText from 'src/commons/grading/GradingText';
import { useSession } from 'src/commons/hooks/useSession';
import type { TeamFormationOverview } from 'src/features/teamFormation/TeamFormationTypes';

import Flex from '../../../../commons/ui/Flex';
import TeamFormationTable from './TeamFormationTable';

type Props = {
  teams: TeamFormationOverview[];
};

function TeamFormationDashboard({ teams }: Props) {
  const { group } = useSession();
  const navigate = useNavigate();

  return (
    <Card>
      <Flex justifyContent="space-between" alignItems="center" style={{ marginBottom: '1rem' }}>
        <GradingText style={{ fontSize: '1.125rem', opacity: 0.9, margin: 0 }}>Teams</GradingText>
        <Flex justifyContent="flex-end" style={{ columnGap: '0.5rem' }}>
          <Button onClick={() => navigate('create')}>Create Team</Button>
          <Button onClick={() => navigate('import')}>Import Team</Button>
        </Flex>
      </Flex>
      <TeamFormationTable group={group} teams={teams} />
    </Card>
  );
}

export default TeamFormationDashboard;
