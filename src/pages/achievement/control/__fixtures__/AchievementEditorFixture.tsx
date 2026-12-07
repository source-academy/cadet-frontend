import { useContext } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';
import { useAchievementDraftActions } from 'src/features/achievement/AchievementDraftContext';

function AchievementEditorFixture() {
  const draft = useAchievementDraftActions();
  const inferencer = useContext(AchievementContext);
  return (
    <button
      onClick={() => {
        const achievement = inferencer.getAchievement('achievement');
        draft.modifyAchievement({ ...achievement, title: achievement.title + '!' });
      }}
    >
      Edit achievement
    </button>
  );
}

export default AchievementEditorFixture;
