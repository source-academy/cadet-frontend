import { useEffect } from 'react';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';

import AchievementEditor from '../../../commons/achievement/control/AchievementEditor';
import AchievementPreview from '../../../commons/achievement/control/AchievementPreview';
import GoalEditor from '../../../commons/achievement/control/GoalEditor';
import NavigationPrompt from '../../../commons/navigation/NavigationPrompt';
import AchievementActions from '../../../features/achievement/AchievementActions';
import { AchievementContext } from '../../../features/achievement/AchievementConstants';
import { AchievementDraftContext } from '../../../features/achievement/AchievementDraftContext';
import { useAchievementDraft } from '../../../features/achievement/useAchievementDraft';

function AchievementControl() {
  const dispatch = useAppDispatch();
  const achievements = useAppSelector(state => state.achievement.achievements);
  const goals = useAppSelector(state => state.achievement.goals);
  const courseId = useAppSelector(state => state.session.courseId);
  const [draft, snapshot] = useAchievementDraft(achievements, goals, courseId);
  const { inferencer, isDirty, deletedAchievementUuids, deletedGoalUuids } = snapshot;

  useEffect(() => {
    dispatch(AchievementActions.getAchievements());
    dispatch(AchievementActions.getOwnGoals());
  }, [dispatch, courseId]);

  function publishChanges() {
    // Goals must exist in the backend before achievements can refer to them.
    dispatch(AchievementActions.bulkUpdateGoals(inferencer.getAllGoals()));
    dispatch(AchievementActions.bulkUpdateAchievements(inferencer.getAllAchievements()));
    deletedGoalUuids.forEach(uuid => dispatch(AchievementActions.removeGoal(uuid)));
    deletedAchievementUuids.forEach(uuid => dispatch(AchievementActions.removeAchievement(uuid)));
    draft.markPublished();
  }

  return (
    <AchievementDraftContext.Provider value={draft}>
      <AchievementContext.Provider value={inferencer}>
        <NavigationPrompt
          message="You have unpublished changes. Are you sure you want to leave?"
          when={isDirty}
        />
        <div className="AchievementControl">
          <AchievementPreview
            key={courseId}
            awaitPublish={isDirty}
            publishChanges={publishChanges}
          />
          <AchievementEditor key={courseId} />
          <GoalEditor key={courseId} />
        </div>
      </AchievementContext.Provider>
    </AchievementDraftContext.Provider>
  );
}

export const Component = AchievementControl;
