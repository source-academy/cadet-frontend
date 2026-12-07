import { H4, Icon, Intent, Position, Text, Tooltip } from '@blueprintjs/core';
import { type IconName, IconNames } from '@blueprintjs/icons';

import type { AssessmentOverview } from '../AssessmentTypes';

type Props = {
  overview: AssessmentOverview;
  renderProgressStatus: boolean;
  makeSubmissionButton: (overview: AssessmentOverview) => React.ReactElement;
};

function AssessmentOverviewCardTitle({
  overview,
  renderProgressStatus,
  makeSubmissionButton,
}: Props) {
  return (
    <div className="listing-header">
      <Text ellipsize>
        <H4 className="listing-title">
          {overview.title}
          {overview.private ? (
            <Tooltip
              className="listing-title-tooltip"
              content="This assessment is password-protected."
            >
              <Icon icon="lock" />
            </Tooltip>
          ) : null}
          {renderProgressStatus ? showGradingTooltip(overview.isGradingPublished) : null}
        </H4>
      </Text>
      <div className="listing-button">{makeSubmissionButton(overview)}</div>
    </div>
  );
}

const showGradingTooltip = (isGradingPublished: boolean) => {
  let iconName: IconName;
  let intent: Intent;
  let tooltip: string;

  if (isGradingPublished) {
    iconName = IconNames.TICK;
    intent = Intent.SUCCESS;
    tooltip = 'Fully graded';
  } else {
    // shh, hide actual grading progress from users even if graded
    iconName = IconNames.TIME;
    intent = Intent.WARNING;
    tooltip = 'Grading in progress';
  }

  return (
    <Tooltip className="listing-title-tooltip" content={tooltip} placement={Position.RIGHT}>
      <Icon icon={iconName} intent={intent} />
    </Tooltip>
  );
};

export default AssessmentOverviewCardTitle;
