import { IconNames } from '@blueprintjs/icons';
import { useTokens } from 'src/commons/hooks/useTokens';
import { dispatchContestXp } from 'src/commons/sagas/RequestsSaga';
import ControlButton from 'src/commons/ui/ControlButton';

type Props = {
  assessmentId: number;
};

function CalculateContestScoreButton({ assessmentId }: Props) {
  const tokens = useTokens();

  return (
    <div className="control-button-container">
      <ControlButton
        icon={IconNames.AddRowTop}
        onClick={async () => {
          dispatchContestXp(assessmentId, tokens);
        }}
        label="Dispatch Contest XP"
      />
    </div>
  );
}

export default CalculateContestScoreButton;
