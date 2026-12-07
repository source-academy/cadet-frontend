import { Button, Card, Classes, Collapse, Elevation, Icon, Pre, Tooltip } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { ContestEntry } from '../../assessment/AssessmentTypes';

type Props = {
  handleContestEntryClick: (submissionId: number, answer: string) => void;
  canSave: boolean;
  isValid: boolean;
  handleVotingSubmissionChange: (entryId: number, score: number) => void;
  contestEntries: ContestEntry[];
};

const UNRANKED_SCORE = 0;
// Tier scores are also the persisted representation of each entry's placement.
const TIERS = [
  { name: 'S', color: 'rgb(255, 127, 127)', score: 10 },
  { name: 'A', color: 'rgb(255, 223, 127)', score: 7 },
  { name: 'B', color: 'rgb(255, 255, 127)', score: 4 },
  { name: 'C', color: 'rgb(191, 255, 127)', score: 2 },
  { name: 'D', color: 'rgb(127, 191, 255)', score: 1 },
];

function entryTier(score: ContestEntry['score']) {
  // Preserve legacy scores that fall between today's tier boundaries.
  return TIERS.find(tier => score != null && score >= tier.score);
}

function SideContentContestVoting({
  contestEntries,
  canSave,
  isValid,
  handleContestEntryClick,
  handleVotingSubmissionChange,
}: Props) {
  const [showContestEntries, setShowContestEntries] = useState(true);
  const [draggedEntryId, setDraggedEntryId] = useState<number | null>(null);
  const [hoveredTier, setHoveredTier] = useState<string | null>(null);
  const sortedContestEntries = useMemo(
    () => [...contestEntries].sort((a, b) => a.submission_id - b.submission_id),
    [contestEntries],
  );

  function endDrag() {
    setDraggedEntryId(null);
    setHoveredTier(null);
  }

  function handleDrop(event: React.DragEvent, score: number) {
    event.preventDefault();
    if (
      canSave &&
      draggedEntryId !== null &&
      contestEntries.some(entry => entry.submission_id === draggedEntryId)
    ) {
      handleVotingSubmissionChange(draggedEntryId, score);
    }
    endDrag();
  }

  function dropZoneProps(id: string, score: number) {
    return {
      onDragOver: (event: React.DragEvent) => {
        if (!canSave) {
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      },
      onDragEnter: () => {
        if (canSave) {
          setHoveredTier(id);
        }
      },
      onDragLeave: (event: React.DragEvent) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setHoveredTier(null);
        }
      },
      onDrop: (event: React.DragEvent) => handleDrop(event, score),
    };
  }

  function renderEntries(tierName?: string) {
    return sortedContestEntries.flatMap((entry, index) =>
      entryTier(entry.score)?.name === tierName
        ? [
            <div
              className={classNames('item', { wrong: !isValid })}
              draggable={canSave}
              key={entry.submission_id}
              id={`item-${entry.submission_id}`}
              onDragStart={event => {
                if (!canSave) {
                  event.preventDefault();
                  return;
                }
                setDraggedEntryId(entry.submission_id);
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData?.('text/plain', String(entry.submission_id));
              }}
              onDragEnd={endDrag}
              data-testid="voting-item"
            >
              <Card
                className={Classes.INTERACTIVE}
                elevation={Elevation.ONE}
                onClick={() =>
                  handleContestEntryClick(entry.submission_id, entry.answer.code ?? '')
                }
              >
                <Pre className="contestentry-entryid">{index + 1}</Pre>
              </Card>
            </div>,
          ]
        : [],
    );
  }

  return (
    <div className="ContestEntryVoting">
      <Button
        className="collapse-button"
        icon={showContestEntries ? IconNames.CARET_DOWN : IconNames.CARET_RIGHT}
        variant="minimal"
        onClick={() => setShowContestEntries(!showContestEntries)}
      >
        <span>Contest Voting</span>
        <Tooltip
          content={
            <span>Rank your favourite contest entries from tiers D (worst) to S (best)!</span>
          }
        >
          <Icon icon={IconNames.HELP} />
        </Tooltip>
      </Button>
      <Collapse isOpen={showContestEntries} keepChildrenMounted>
        <div className="tier-list">
          {TIERS.map(tier => {
            const id = `tier-${tier.name.toLowerCase()}`;
            return (
              <div
                className={classNames('tier', { 'hovered-tier': hoveredTier === id })}
                key={id}
                id={id}
                data-testid="tier"
              >
                <h2 style={{ backgroundColor: tier.color }}>{tier.name}</h2>
                <div className="item-container" {...dropZoneProps(id, tier.score)}>
                  {renderEntries(tier.name)}
                </div>
              </div>
            );
          })}
          {sortedContestEntries.length > 0 ? (
            <div className="tier" id="bank" data-testid="tier">
              <div
                className="item-container"
                id="items"
                {...dropZoneProps('bank', UNRANKED_SCORE)}
                data-testid="voting-item-container"
              >
                {renderEntries()}
              </div>
            </div>
          ) : (
            <div className="noResults">There are no eligible entries for voting found.</div>
          )}
        </div>
      </Collapse>
    </div>
  );
}

export default SideContentContestVoting;
