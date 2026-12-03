import { IconNames } from '@blueprintjs/icons';
import { createGrid, type GridOptions } from 'ag-grid-community';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import { useTokens } from 'src/commons/hooks/useTokens';
import { getPopularVoteLeaderboard } from 'src/commons/sagas/RequestsSaga';
import ControlButton from 'src/commons/ui/ControlButton';

type Props = {
  assessmentId: number;
};

function ExportVoteLeaderboardButton({ assessmentId }: Props) {
  const tokens = useTokens({ throwWhenEmpty: true });
  const visibleEntries = useAppSelector(store => store.session.topContestLeaderboardDisplay);

  // onClick handler for fetching popular vote leaderboard, putting it into a grid and exporting data
  const exportPopularVoteLeaderboardToCsv = async () => {
    const popularVoteLeaderboard = await getPopularVoteLeaderboard(
      assessmentId,
      visibleEntries,
      tokens,
    );
    const gridContainer = document.createElement('div');
    const gridOptions: GridOptions = {
      rowData: popularVoteLeaderboard,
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
        onClick={exportPopularVoteLeaderboardToCsv}
        label="Export Popular Vote Leaderboard"
      />
    </div>
  );
}

export default ExportVoteLeaderboardButton;
