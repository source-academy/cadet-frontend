import 'src/styles/Leaderboard.scss';

import { Role } from 'src/commons/application/ApplicationTypes';
import { useSession } from 'src/commons/hooks/useSession';
import {
  getAllOverallLeaderboardXP,
  getContestPopularVoteLeaderboard,
  getContestScoreLeaderboard,
} from 'src/commons/sagas/RequestsSaga';
import type {
  ContestLeaderboardRow,
  LeaderboardRow,
} from 'src/features/leaderboard/LeaderboardTypes';

type Props = {
  type: 'overall' | 'score' | 'popularvote';
  contest?: string;
  contestID?: number;
};

function LeaderboardExportButton({ type, contest, contestID }: Props) {
  const { role, accessToken, refreshToken } = useSession();

  const onExportClick = async () => {
    const tokens = { accessToken: accessToken!, refreshToken: refreshToken! };

    if (type === 'overall') {
      const resp = await getAllOverallLeaderboardXP(tokens);
      if (resp) {
        exportCSV(resp);
      }
    } else if (type === 'score') {
      const resp = await getContestScoreLeaderboard(contestID!, Number.MAX_SAFE_INTEGER, tokens);
      if (resp) {
        exportCSV(resp);
      }
    } else if (type === 'popularvote') {
      const resp = await getContestPopularVoteLeaderboard(
        contestID!,
        Number.MAX_SAFE_INTEGER,
        tokens,
      );
      if (resp) {
        exportCSV(resp);
      }
    }
  };

  const escapeCodeField = (value: string) => {
    const escaped = value.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const exportCSV = (data: LeaderboardRow[] | ContestLeaderboardRow[]) => {
    const isLeaderboardRows = (
      data: LeaderboardRow[] | ContestLeaderboardRow[],
    ): data is LeaderboardRow[] => {
      return type === 'overall';
    };
    const isLeaderboardRow = (
      row: LeaderboardRow | ContestLeaderboardRow,
    ): row is LeaderboardRow => {
      return 'xp' in row;
    };
    const headers = [
      'Rank',
      'Name',
      'Username',
      isLeaderboardRows(data) ? 'XP' : 'Score',
      isLeaderboardRows(data) ? 'Achievements' : 'Code',
    ];
    const rows = data.map(player => [
      player.rank,
      player.name,
      player.username,
      isLeaderboardRow(player) ? player.xp : player.score,
      isLeaderboardRow(player) ? player.achievements : escapeCodeField(player.code),
    ]);

    // Combine headers and rows
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download =
      type === 'overall'
        ? 'Overall Leaderboard.csv'
        : type === 'popularvote'
          ? `${contest} Popular Vote Leaderboard.csv`
          : `${contest} Score Leaderboard.csv`; // Filename for download
    link.click();
  };

  return role === Role.Admin || role === Role.Staff ? (
    <button onClick={onExportClick} className="export-button">
      Export as CSV
    </button>
  ) : (
    ''
  );
}

export default LeaderboardExportButton;
