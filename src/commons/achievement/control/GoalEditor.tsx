import { useContext, useState } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';

import EditableGoal from './goalEditor/EditableGoal';
import GoalAdder from './goalEditor/GoalAdder';

type Props = {
  requestPublish: () => void;
};

function GoalEditor({ requestPublish }: Props) {
  const inferencer = useContext(AchievementContext);
  const [addedUuids, setAddedUuids] = useState<string[]>([]);
  const [removedUuids, setRemovedUuids] = useState<string[]>([]);
  const goals = [
    ...addedUuids,
    ...inferencer
      .getAllGoalUuids()
      .filter(uuid => !addedUuids.includes(uuid) && !removedUuids.includes(uuid)),
  ];

  /**
   * newUuid helps us to ensure that only ONE goal is added at any point of time.
   *
   * By default,  the newUuid is an empty string, which means currently no new goal
   * is being added and the admin is able to add a new goal.
   *
   * Conversely, if the newUuid is not an empty string, this means currently a goal
   * is being added to the system and the admin is not allowed to add two goals
   * at one go. The newUuid holds the newly created goal uuid until the new goal
   * is added into the inferencer.
   */
  const [newUuid, setNewUuid] = useState('');
  const allowNewUuid = newUuid === '';
  const releaseUuid = () => setNewUuid('');

  const removeCard = (uuid: string) => {
    setAddedUuids(uuids => uuids.filter(item => item !== uuid));
    setRemovedUuids(uuids => [...uuids, uuid]);
  };

  const generateEditableGoal = (goalUuid: string, isNewGoal: boolean) => (
    <EditableGoal
      key={goalUuid}
      uuid={goalUuid}
      isNewGoal={isNewGoal}
      releaseUuid={releaseUuid}
      requestPublish={requestPublish}
      removeCard={removeCard}
    />
  );

  const addNewGoal = (uuid: string) => {
    setNewUuid(uuid);
    setAddedUuids(uuids => [uuid, ...uuids]);
    setRemovedUuids(uuids => uuids.filter(item => item !== uuid));
  };

  return (
    <div className="goal-editor">
      <div className="command">
        <GoalAdder allowNewUuid={allowNewUuid} setNewUuid={addNewGoal} />
      </div>
      <ul className="goal-container">
        {goals.map(uuid => generateEditableGoal(uuid, addedUuids.includes(uuid)))}
      </ul>
    </div>
  );
}

export default GoalEditor;
