import { MenuItem } from '@blueprintjs/core';
import type { ItemPredicate, ItemRenderer } from '@blueprintjs/select';
import { MultiSelect } from '@blueprintjs/select';
import { without } from 'lodash-es';
import { useContext } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';
import type { AchievementGoal } from 'src/features/achievement/AchievementTypes';

type Props = {
  changeGoalUuids: (goalUuids: string[]) => void;
  goalUuids: string[];
};

function EditableGoalUuids({ changeGoalUuids, goalUuids }: Props) {
  const inferencer = useContext(AchievementContext);
  const allGoalUuids = inferencer.getAllGoalUuids();
  const selectedUuids = goalUuids.filter(
    uuid => !inferencer.isInvalidGoal(inferencer.getGoal(uuid)),
  );

  const getUuid = (text: string) => inferencer.getUuidByText(text);

  const goalRenderer: ItemRenderer<AchievementGoal> = (goal, { handleClick }) => (
    <MenuItem key={goal.uuid} onClick={handleClick} text={goal.text} />
  );
  const goalPredicate: ItemPredicate<AchievementGoal> = (query, item) =>
    item.text.toLowerCase().includes(query.toLowerCase());

  const selectedGoals = new Set(selectedUuids);
  const availableGoals = new Set(without(allGoalUuids, ...goalUuids));

  const selectGoal = (selectUuid: string) => {
    changeGoalUuids([...new Set([...selectedUuids, selectUuid])]);
  };

  const removeGoal = (removeUuid?: string) => {
    if (removeUuid === undefined) {
      return;
    }

    changeGoalUuids(selectedUuids.filter(uuid => uuid !== removeUuid));
  };

  return (
    <MultiSelect<AchievementGoal>
      itemRenderer={goalRenderer}
      items={[...availableGoals].map(uuid => inferencer.getGoal(uuid))}
      noResults={<MenuItem disabled text="No available goal" />}
      onItemSelect={goal => selectGoal(goal.uuid)}
      selectedItems={[...selectedGoals].map(uuid => inferencer.getGoal(uuid))}
      tagInputProps={{ onRemove: text => removeGoal(getUuid(text!.toString())) }}
      tagRenderer={goal => goal.text}
      itemPredicate={goalPredicate}
      resetOnSelect
    />
  );
}

export default EditableGoalUuids;
