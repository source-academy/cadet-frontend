import { Button } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useAchievementDraftActions } from 'src/features/achievement/AchievementDraftContext';

import { goalDefinitionTemplate } from './GoalTemplate';

type Props = {
  allowNewUuid: boolean;
  setNewUuid: (uuid: string) => void;
};

function GoalAdder({ allowNewUuid, setNewUuid }: Props) {
  const draft = useAchievementDraftActions();

  const addGoal = () => setNewUuid(draft.insertGoalDefinition(goalDefinitionTemplate));

  return (
    <Button
      className="command-button"
      disabled={!allowNewUuid}
      icon={IconNames.NEW_OBJECT}
      onClick={addGoal}
      text="Create Goal"
    />
  );
}

export default GoalAdder;
