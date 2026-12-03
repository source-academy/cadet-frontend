import { useContext, useState } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';

import AchievementAdder from './achievementEditor/AchievementAdder';
import EditableCard from './achievementEditor/EditableCard';

type Props = {
  requestPublish: () => void;
};

function AchievementEditor({ requestPublish }: Props) {
  const inferencer = useContext(AchievementContext);
  const [addedUuids, setAddedUuids] = useState<string[]>([]);
  const [removedUuids, setRemovedUuids] = useState<string[]>([]);
  const cards = [
    ...addedUuids,
    ...inferencer
      .listSortedAchievementUuids()
      .filter(uuid => !addedUuids.includes(uuid) && !removedUuids.includes(uuid)),
  ];

  /**
   * newUuid helps us to ensure that only ONE achievement is added at any point of time.
   *
   * By default,  the newUuid is an empty string, which means currently no new achievement
   * is being added and the admin is able to add a new achievement.
   *
   * Conversely, if the newUuid is not an empty string, this means currently an achievement
   * is being added to the system and the admin is not allowed to add two achievements
   * at one go. The newUuid holds the newly created achievement uuid until the new achievement
   * is added into the inferencer.
   */
  const [newUuid, setNewUuid] = useState('');
  const allowNewUuid = newUuid === '';
  const releaseUuid = () => setNewUuid('');

  const removeCard = (uuid: string) => {
    setAddedUuids(uuids => uuids.filter(item => item !== uuid));
    setRemovedUuids(uuids => [...uuids, uuid]);
  };

  const generateEditableCard = (achievementUuid: string, isNewAchievement: boolean) => (
    <EditableCard
      key={achievementUuid}
      uuid={achievementUuid}
      isNewAchievement={isNewAchievement}
      releaseUuid={releaseUuid}
      removeCard={removeCard}
      requestPublish={requestPublish}
    />
  );

  const addNewAchievement = (uuid: string) => {
    setNewUuid(uuid);
    setAddedUuids(uuids => [uuid, ...uuids]);
    setRemovedUuids(uuids => uuids.filter(item => item !== uuid));
  };

  return (
    <div className="achievement-editor">
      <div className="command">
        <AchievementAdder allowNewUuid={allowNewUuid} setNewUuid={addNewAchievement} />
      </div>
      <ul className="achievement-container">
        {cards.map(uuid => generateEditableCard(uuid, addedUuids.includes(uuid)))}
      </ul>
    </div>
  );
}

export default AchievementEditor;
