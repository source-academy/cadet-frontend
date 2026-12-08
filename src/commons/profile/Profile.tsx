import { Drawer, DrawerSize, NonIdealState, Spinner } from '@blueprintjs/core';
import { type IconName, IconNames } from '@blueprintjs/icons';
import { useEffect } from 'react';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useSession } from 'src/commons/hooks/useSession';

import SessionActions from '../application/actions/SessionActions';
import { AssessmentStatuses, type AssessmentType } from '../assessment/AssessmentTypes';
import Constants from '../utils/Constants';
import ProfileCard from './ProfileCard';

const XP_PER_FULFILLMENT_LEVEL = 1_000;

export type ProfileProps = OwnProps;

type OwnProps = {
  isOpen: boolean;
  onClose: () => void;
};

function Profile(props: ProfileProps) {
  // FIXME(#4672): `xp` is actually of type number | undefined here!
  // Fix the session type, then remove the typecast below
  const {
    isLoggedIn,
    isEnrolledInACourse,
    name,
    role,
    assessmentOverviews,
    assessmentConfigurations,
    xp,
    courseId,
  } = useSession();

  const dispatch = useAppDispatch();
  useEffect(() => {
    if (isLoggedIn && isEnrolledInACourse && !assessmentOverviews) {
      // If assessment overviews are not loaded, fetch them
      dispatch(SessionActions.fetchAssessmentOverviews());
    }
  }, [assessmentOverviews, dispatch, isLoggedIn, isEnrolledInACourse, xp]);

  useEffect(() => {
    if (isEnrolledInACourse && !xp) {
      dispatch(SessionActions.fetchTotalXp());
    }
  }, [isEnrolledInACourse, dispatch, xp]);

  const isLoaded = isLoggedIn && isEnrolledInACourse && assessmentOverviews;

  // Render
  let content: React.ReactElement;

  if (!isLoaded) {
    content = <NonIdealState description="Loading..." icon={<Spinner />} />;
  } else {
    // Check if there are any closed assessments, else render a placeholder <div>
    const numClosed = assessmentOverviews!.filter(
      item => item.status === AssessmentStatuses.submitted,
    ).length;

    const userXp = xp || 0;
    const caFulfillmentLevel = Constants.caFulfillmentLevel;
    const fullXp = caFulfillmentLevel * XP_PER_FULFILLMENT_LEVEL;

    const userDetails = (
      <div className="profile-header shrink-0 text-center pb-[1.75em]">
        <div className="profile-username">
          <div className="name text-2xl font-extrabold mb-[0.3em]">{name}</div>
          <div className="role text-base italic">{role}</div>
        </div>
      </div>
    );

    if (numClosed === 0) {
      content = (
        <div className="profile-content h-[calc(100vh-40px)] flex-1 p-5 leading-[18px] flex flex-col">
          {userDetails}
          <div
            className="profile-placeholder shrink-0 text-center"
            data-testid="profile-placeholder"
          >
            There are no closed assessments to render grade and XP of.
          </div>
        </div>
      );
    } else {
      // Performs boundary checks if denominator is 0 or if it exceeds 1 (100%)
      const getFrac = (num: number, den: number): number => {
        return den <= 0 || num / den > 1 ? 1 : num / den;
      };

      // Given a fraction between 0 and 1 inclusive, returns a className to apply colour with CSS
      const parseColour = (frac: number): string => {
        return frac < 0
          ? ''
          : frac >= 0.8
            ? ' [&_svg_path:last-of-type]:stroke-[#137cbd] [&>div:empty]:bg-[#137cbd]'
            : frac >= 0.45
              ? ' [&_svg_path:last-of-type]:stroke-[#579ecb] [&>div:empty]:bg-[#579ecb]'
              : ' [&_svg_path:last-of-type]:stroke-[#9ac0d8] [&>div:empty]:bg-[#9ac0d8]';
      };

      // Given an assessment category, return its icon
      const renderIcon = (assessmentType: AssessmentType) => {
        const icons: IconName[] = [
          IconNames.FLAME,
          IconNames.LIGHTBULB,
          IconNames.PREDICTIVE_ANALYSIS,
          IconNames.COMPARISON,
          IconNames.MANUAL,
        ];
        if (assessmentConfigurations) {
          const index = assessmentConfigurations.findIndex(c => c.type === assessmentType);

          // For rendering hidden assessments not visible to the student
          // e.g. studio participation marks
          return index > 0 ? icons[index] : IconNames.PULSE;
        } else {
          // Should never hit this case as there are no assessments, submissions or answers
          // if there are no assessmentTypes
          return IconNames.PULSE;
        }
      };

      // Build condensed assessment cards from an array of assessments
      const summaryCallouts = assessmentOverviews!
        .filter(item => item.isGradingPublished)
        .map((assessment, index) => {
          return (
            <ProfileCard
              key={index}
              item={assessment}
              getFrac={getFrac}
              parseColour={parseColour}
              renderIcon={renderIcon}
              courseId={courseId}
            />
          );
        });

      content = (
        <div className="h-[calc(100vh-40px)] flex-1 p-5 leading-[18px] flex flex-col">
          {userDetails}

          <div
            className="profile-progress shrink-0 flex flex-row pb-3 justify-around items-stretch"
            data-testid="profile-progress"
          >
            <div className="profile-xp relative w-[42%] shrink-0 mb-[0.3em]">
              <Spinner
                className={'profile-spinner' + parseColour(getFrac(userXp, fullXp))}
                size={144}
                value={getFrac(userXp, fullXp)}
                data-testid="profile-spinner"
              />
              <div
                className="type absolute text-center w-full font-bold text-[1.35em] top-[35%]"
                data-testid="profile-type"
              >
                XP Progress
              </div>
              <div
                className="total-value absolute text-center w-full text-[1.15em] top-[52%]"
                data-testid="profile-total-value"
              >
                {userXp} / {fullXp}*
              </div>
              <div
                className="percentage absolute text-center w-full text-[0.95em] top-[78%]"
                data-testid="profile-percentage"
              >
                {(getFrac(userXp, fullXp) * 100).toFixed(2)}%
              </div>
            </div>
          </div>
          <div className="profile-xp-footer italic text-center pb-3">
            *{fullXp}XP needed to reach full CA level of {caFulfillmentLevel}
          </div>
          <div
            className="profile-callouts flex-1 overflow-y-auto space-y-2"
            data-testid="profile-callouts"
          >
            {summaryCallouts}
          </div>
        </div>
      );
    }
  }

  return (
    <Drawer
      className="profile min-w-[410px]"
      icon={IconNames.USER}
      isCloseButtonShown
      isOpen={props.isOpen}
      onClose={props.onClose}
      title="User Profile"
      position="left"
      size={DrawerSize.SMALL}
    >
      {content}
    </Drawer>
  );
}

export default Profile;
