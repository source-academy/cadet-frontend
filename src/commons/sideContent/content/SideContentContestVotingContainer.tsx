import { useState } from 'react';
import { showWarningMessage } from 'src/commons/utils/notifications/NotificationsHelper';

import type { ContestEntry } from '../../assessment/AssessmentTypes';
import SideContentContestVoting from './SideContentContestVoting';

export type SideContentContestVotingContainerProps = {
  handleContestEntryClick: (submissionId: number, answer: string) => void;
  handleSave: (votingSubmission: ContestEntry[]) => void;
  canSave: boolean;
  contestEntries: ContestEntry[];
};

/**
 * Container to separate behaviour concerns from rendering concerns
 * Stores component-level voting ranking state
 */
function SideContentContestVotingContainer({
  canSave,
  contestEntries,
  handleSave,
  handleContestEntryClick,
}: SideContentContestVotingContainerProps) {
  const [isValid, setIsValid] = useState(true);
  const [votingSubmission, setVotingSubmission] = useState(contestEntries);
  const [previousEntries, setPreviousEntries] = useState(contestEntries);

  if (previousEntries !== contestEntries) {
    setPreviousEntries(contestEntries);
    setVotingSubmission(contestEntries);
  }

  const submissionHasNoNull = (votingSubmission: ContestEntry[]) => {
    return votingSubmission.reduce((noNull, vote) => {
      return noNull && vote.score !== undefined && vote.score !== null;
    }, true);
  };

  const handleVotingSubmissionChange = (submissionId: number, score: number): void => {
    // update the votes
    const updatedSubmission = votingSubmission.map(vote =>
      vote.submission_id === submissionId ? { ...vote, score: score } : vote,
    );
    setVotingSubmission(updatedSubmission);
    const noNull = submissionHasNoNull(updatedSubmission);
    if (noNull) {
      handleSave(updatedSubmission);
      setIsValid(true);
    } else {
      showWarningMessage(`Please assign every entry to a tier.`);
      setIsValid(false);
    }
  };

  return (
    <SideContentContestVoting
      isValid={isValid}
      canSave={canSave}
      handleContestEntryClick={handleContestEntryClick}
      handleVotingSubmissionChange={handleVotingSubmissionChange}
      contestEntries={votingSubmission}
    />
  );
}

export default SideContentContestVotingContainer;
