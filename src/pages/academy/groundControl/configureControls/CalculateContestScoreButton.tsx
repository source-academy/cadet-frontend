import { IconNames } from '@blueprintjs/icons';
import { useTokens } from 'src/commons/hooks/useTokens';
import { calculateContestScore } from 'src/commons/sagas/RequestsSaga';
import ControlButton from 'src/commons/ui/ControlButton';

type Props = {
  assessmentId: number;
};

function CalculateContestScoreButton({ assessmentId }: Props) {
  const tokens = useTokens();

  return (
    <div className="control-button-container">
      <ControlButton
        icon={IconNames.CALCULATOR}
        onClick={async () => {
          calculateContestScore(assessmentId, tokens);
        }}
        label="Calculate Contest Score"
      />
    </div>
  );
}

export default CalculateContestScoreButton;
