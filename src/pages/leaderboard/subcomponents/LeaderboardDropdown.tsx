import 'src/styles/Leaderboard.scss';

import { Fragment } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';

function LeaderboardDropdown() {
  const enableOverallLeaderboard = useAppSelector(store => store.session.enableOverallLeaderboard);
  const enableContestLeaderboard = useAppSelector(store => store.session.enableContestLeaderboard);
  const crid = useAppSelector(store => store.session.courseId);
  const baseLink = `/courses/${crid}/leaderboard`;

  // Handle Navigation to other contest leaderboards
  const navigate = useNavigate();
  const location = useLocation();
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    navigate(selectedValue);
  };

  const currentPath = location.pathname;
  const contests = useAppSelector(state => state.leaderboard.contests);
  const publishedContests = enableContestLeaderboard
    ? contests.filter(contest => contest.published)
    : [];

  return (
    <select className="dropdown" onChange={handleChange} value={currentPath}>
      {enableOverallLeaderboard && <option value={`${baseLink}/overall`}>Overall XP</option>}
      {enableContestLeaderboard &&
        publishedContests.map(({ title, contest_id: id }) => (
          <Fragment key={id}>
            <option value={`${baseLink}/contests/${id}/score`}>{title} (Score)</option>
            <option value={`${baseLink}/contests/${id}/popularvote`}>{title} (Popular Vote)</option>
          </Fragment>
        ))}
    </select>
  );
}

export default LeaderboardDropdown;
