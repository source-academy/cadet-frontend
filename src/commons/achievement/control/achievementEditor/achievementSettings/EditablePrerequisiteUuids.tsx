import { MenuItem } from '@blueprintjs/core';
import type { ItemPredicate, ItemRenderer } from '@blueprintjs/select';
import { MultiSelect } from '@blueprintjs/select';
import { without } from 'lodash-es';
import { useContext } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';
import type { AchievementItem } from 'src/features/achievement/AchievementTypes';

type Props = {
  changePrerequisiteUuids: (prerequisiteUuids: string[]) => void;
  uuid: string;
  prerequisiteUuids: string[];
};

function EditablePrerequisiteUuids({ changePrerequisiteUuids, uuid, prerequisiteUuids }: Props) {
  const enablePrerequisites = false;

  const inferencer = useContext(AchievementContext);
  const availableUuids: string[] = enablePrerequisites
    ? inferencer.listAvailablePrerequisiteUuids(uuid)
    : [];
  const selectedUuids = prerequisiteUuids.filter(
    uuid => !inferencer.isInvalidAchievement(inferencer.getAchievement(uuid)),
  );

  const getUuid = (title: string) => inferencer.getUuidByTitle(title);

  const prerequisiteRenderer: ItemRenderer<AchievementItem> = (achievement, { handleClick }) => (
    <MenuItem key={achievement.uuid} onClick={handleClick} text={achievement.title} />
  );
  const prerequisitePredicate: ItemPredicate<AchievementItem> = (query, item) =>
    item.title.toLowerCase().includes(query.toLowerCase());

  const selectedPrereqs = new Set(selectedUuids);
  const availablePrereqs = new Set(without(availableUuids, ...selectedUuids));

  const selectPrereq = (selectUuid: string) => {
    changePrerequisiteUuids([...new Set([...selectedUuids, selectUuid])]);
  };

  const removePrereq = (removeUuid?: string) => {
    if (removeUuid === undefined) {
      return;
    }

    changePrerequisiteUuids(selectedUuids.filter(uuid => uuid !== removeUuid));
  };

  return (
    <MultiSelect<AchievementItem>
      itemRenderer={prerequisiteRenderer}
      items={[...availablePrereqs].map(uuid => inferencer.getAchievement(uuid))}
      noResults={<MenuItem disabled text="No available achievement" />}
      onItemSelect={achievement => selectPrereq(achievement.uuid)}
      selectedItems={[...selectedPrereqs].map(uuid => inferencer.getAchievement(uuid))}
      tagInputProps={{ onRemove: title => removePrereq(getUuid(title!.toString())) }}
      tagRenderer={achievement => achievement.title}
      itemPredicate={prerequisitePredicate}
      resetOnSelect
    />
  );
}

export default EditablePrerequisiteUuids;
