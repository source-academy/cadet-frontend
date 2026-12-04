import { Card, Elevation, H6, Icon, Text, Tooltip } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import classNames from 'classnames';
import { useResponsive } from 'src/commons/hooks/useResponsive';

import defaultCoverImage from '../../../assets/default_cover_image.jpg';
import { filterNotificationsByAssessment } from '../../notifications/NotificationBadgeHelper';
import NotificationBadge from '../../notifications/SessionNotificationBadge';
import Markdown from '../../ui/Markdown';
import { beforeNow, getPrettyDate, getPrettyDateAfterHours } from '../../utils/DateHelper';
import AssessmentInteractButton from '../AssessmentInteractButton';
import type { AssessmentOverview } from '../AssessmentTypes';
import AssessmentOverviewCardTitle from './AssessmentOverviewCardTitle';

type Props = {
  /** The assessment overview to display */
  overview: AssessmentOverview;
  /** Will only render the attempt button if true, regardless of attempt status. */
  renderAttemptButton: boolean;
  renderGradingTooltip: boolean;
  makeSubmissionButton: (overview: AssessmentOverview) => React.ReactElement;
};

/** A card to display `AssessmentOverview`s. */
function AssessmentOverviewCard({
  overview,
  renderAttemptButton,
  renderGradingTooltip,
  makeSubmissionButton,
}: Props) {
  const { isMobileBreakpoint } = useResponsive();
  return (
    <div>
      <Card className="row listing" elevation={Elevation.ONE}>
        <div className={classNames('listing-picture', !isMobileBreakpoint && 'col-xs-3')}>
          <NotificationBadge
            className="badge"
            notificationFilter={filterNotificationsByAssessment(overview.id)}
            large
          />
          <img
            alt="Assessment"
            className={`cover-image-${overview.status}`}
            src={overview.coverImage ? overview.coverImage : defaultCoverImage}
          />
        </div>
        <div className={classNames('listing-text', !isMobileBreakpoint && 'col-xs-9')}>
          <AssessmentOverviewCardTitle
            overview={overview}
            renderProgressStatus={renderGradingTooltip}
            makeSubmissionButton={makeSubmissionButton}
          />
          <div className="flex gap-2">
            <H6>
              {overview.isGradingPublished
                ? `XP: ${overview.xp} / ${overview.maxXp}`
                : `Max XP: ${overview.maxXp}`}
            </H6>
            {overview.earlySubmissionXp > 0 && (
              <Tooltip
                content={`Max XP ends on ${getPrettyDateAfterHours(overview.openAt, overview.hoursBeforeEarlyXpDecay)}`}
              >
                <Icon icon={IconNames.INFO_SIGN} />
              </Tooltip>
            )}
          </div>
          <div className="listing-description">
            <Markdown content={overview.shortSummary} />
          </div>
          {overview.maxTeamSize > 1 ? (
            <div className="listing-team_information">
              <H6> This is a team assessment. </H6>
            </div>
          ) : (
            <div>
              <H6> This is an individual assessment. </H6>
            </div>
          )}
          <div className="listing-footer">
            <div>
              <Text className="listing-due-date">
                <Icon className="listing-due-icon" size={12} icon={IconNames.CALENDAR} />
                {`${beforeNow(overview.openAt) ? 'Opened' : 'Opens'}: ${getPrettyDate(
                  overview.openAt,
                )}`}
              </Text>
              {beforeNow(overview.openAt) && (
                <Text className="listing-due-date">
                  <Icon className="listing-due-icon" size={12} icon={IconNames.TIME} />
                  {`Due: ${getPrettyDate(overview.closeAt)}`}
                </Text>
              )}
            </div>
            <div className="listing-button">
              {renderAttemptButton ? <AssessmentInteractButton overview={overview} /> : null}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default AssessmentOverviewCard;
