import {
  Collapse,
  Dialog,
  DialogBody,
  DialogFooter,
  Divider,
  Intent,
  NumericInput,
  Switch,
  Tooltip,
} from '@blueprintjs/core';
import { IconNames, Team } from '@blueprintjs/icons';
import { useCallback, useState } from 'react';

import type { AssessmentOverview } from '../../../../commons/assessment/AssessmentTypes';
import ControlButton from '../../../../commons/ui/ControlButton';
import CalculateContestScoreButton from '../configureControls/CalculateContestScoreButton';
import DispatchContestXpButton from '../configureControls/DispatchContestXpButton';
import ExportScoreLeaderboardButton from '../configureControls/ExportScoreLeaderboardButton';
import ExportVoteLeaderboardButton from '../configureControls/ExportVoteLeaderboardButton';
import AssignEntriesButton from './configureControls/AssignEntriesButton';

type Props = {
  handleConfigureAssessment: (
    id: number,
    hasVotingFeatures: boolean,
    hasTokenCounter: boolean,
    isAutosaveEnabled: boolean,
  ) => void;
  handleAssignEntriesForVoting: (id: number) => void;
  data: AssessmentOverview;
};

function ConfigureCell({ handleConfigureAssessment, handleAssignEntriesForVoting, data }: Props) {
  const [isDialogOpen, setDialogState] = useState(false);
  const [hasVotingFeatures, setHasVotingFeatures] = useState(!!data.hasVotingFeatures);
  const [hasTokenCounter, setHasTokenCounter] = useState(!!data.hasTokenCounter);
  const [isAutosaveEnabled, setIsAutosaveEnabled] = useState(data.isAutosaveEnabled ?? false);
  const [isTeamAssessment, setIsTeamAssessment] = useState(false);
  const [isVotingPublished] = useState(!!data.isVotingPublished);

  const handleOpenDialog = useCallback(() => setDialogState(true), []);
  const handleCloseDialog = useCallback(() => setDialogState(false), []);

  // Updates assessment overview with changes to hasVotingFeatures, hasTokenCounter and isAutosaveEnabled
  const handleConfigure = useCallback(() => {
    const { id } = data;
    handleConfigureAssessment(id, hasVotingFeatures, hasTokenCounter, isAutosaveEnabled);
    handleCloseDialog();
  }, [
    data,
    handleCloseDialog,
    handleConfigureAssessment,
    hasTokenCounter,
    hasVotingFeatures,
    isAutosaveEnabled,
  ]);

  // Toggles in configuration pannel
  const toggleHasTokenCounter = useCallback(() => setHasTokenCounter(prev => !prev), []);
  const toggleVotingFeatures = useCallback(() => setHasVotingFeatures(prev => !prev), []);
  const toggleIsTeamAssessment = useCallback(() => setIsTeamAssessment(prev => !prev), []);
  const toggleIsAutosaveEnabled = useCallback(() => setIsAutosaveEnabled(prev => !prev), []);

  return (
    <>
      <Tooltip content="Configure" placement="top">
        <ControlButton icon={IconNames.COG} onClick={handleOpenDialog} />
      </Tooltip>
      <Dialog
        icon={IconNames.Cog}
        isOpen={isDialogOpen}
        onClose={handleCloseDialog}
        title="Configuring assessment"
        canOutsideClickClose
      >
        <DialogBody>
          <p>
            This <b>configuration tool</b> allows you to fine-tune this assessment. Any changes made
            here will <b>override</b> any assessment configurations in the admin panel.
          </p>
          <div className="general-configs">
            <p>
              <b>General Configurations</b>
            </p>
            <Divider />
            <Switch
              className="has-token-counter"
              checked={hasTokenCounter}
              onChange={toggleHasTokenCounter}
              inline
              label="Enable token counter"
            />
            <Switch
              className="is-autosave-enabled"
              checked={isAutosaveEnabled}
              onChange={toggleIsAutosaveEnabled}
              inline
              label="Enable autosave"
            />
          </div>
          <div className="team-related-configs">
            <p>
              <b>Team-Related Configurations</b>
            </p>
            <Divider />
            <Switch
              className="is-team-assessment"
              onChange={toggleIsTeamAssessment}
              inline
              label="Is team assessment"
            />
            <Collapse isOpen={isTeamAssessment}>
              <div className="numeric-input-container">
                <Team />
                <p className="max-team-size">Max team size</p>
                <NumericInput />
              </div>
            </Collapse>
          </div>
          <div className="voting-related-configs">
            <p>
              <b>Voting-Related Configurations</b>
            </p>
            <Divider />
            <Switch
              className="has-voting-features"
              checked={hasVotingFeatures}
              onChange={toggleVotingFeatures}
              inline
              label="Enable voting features"
            />
            <Collapse isOpen={hasVotingFeatures}>
              <div className="voting-related-controls">
                <CalculateContestScoreButton assessmentId={data.id} />
                <DispatchContestXpButton assessmentId={data.id} />
                <ExportScoreLeaderboardButton assessmentId={data.id} />
                <ExportVoteLeaderboardButton assessmentId={data.id} />
                <AssignEntriesButton
                  handleAssignEntriesForVoting={handleAssignEntriesForVoting}
                  assessmentId={data.id}
                  isVotingPublished={isVotingPublished}
                />
              </div>
            </Collapse>
          </div>
        </DialogBody>
        <DialogFooter
          actions={
            <ControlButton
              label="Save"
              icon={IconNames.UPLOAD}
              onClick={handleConfigure}
              options={{ variant: 'default', intent: Intent.PRIMARY }}
            />
          }
        />
      </Dialog>
    </>
  );
}

export default ConfigureCell;
