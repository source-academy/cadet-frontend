import { IconNames } from '@blueprintjs/icons';
import { createGrid, type GridOptions } from 'ag-grid-community';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import { useTokens } from 'src/commons/hooks/useTokens';
import { getScoreLeaderboard } from 'src/commons/sagas/RequestsSaga';
import ControlButton from 'src/commons/ui/ControlButton';

type Props = {
  assessmentId: number;
};

function ExportScoreLeaderboardButton({ assessmentId }: Props) {
  const tokens = useTokens();
  const visibleEntries = useAppSelector(store => store.session.topContestLeaderboardDisplay);

  // onClick handler for fetching score leaderboard, putting it into a grid and exporting data
  const exportScoreLeaderboardToCsv = async () => {
    const scoreLeaderbaord = await getScoreLeaderboard(assessmentId, visibleEntries, tokens);
    const gridContainer = document.createElement('div');
    const gridOptions: GridOptions = {
      rowData: scoreLeaderbaord,
      columnDefs: [{ field: 'student_name' }, { field: 'answer' }, { field: 'final_score' }],
    };
    const api = createGrid(gridContainer, gridOptions);
    api.exportDataAsCsv();
    api.destroy();
  };

  return (
    <div className="control-button-container">
      <ControlButton
        icon={IconNames.PEOPLE}
        onClick={exportScoreLeaderboardToCsv}
        label="Export Score Leaderboard"
      />
    </div>
  );
}

export default ExportScoreLeaderboardButton;
