import { useContext } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';

type Props = { awaitPublish: boolean; publishChanges: () => void };

function AchievementPreviewFixture({ awaitPublish, publishChanges }: Props) {
  const inferencer = useContext(AchievementContext);
  return (
    <>
      <p>{inferencer.getAchievement('achievement').title}</p>
      {awaitPublish && <button onClick={publishChanges}>Publish</button>}
    </>
  );
}

export default AchievementPreviewFixture;
