import { EditableText } from '@blueprintjs/core';
import { cloneDeep } from 'lodash-es';
import { useContext, useMemo, useReducer, useState } from 'react';
import { AchievementContext } from 'src/features/achievement/AchievementConstants';
import { useAchievementDraftActions } from 'src/features/achievement/AchievementDraftContext';
import type { GoalDefinition, GoalMeta } from 'src/features/achievement/AchievementTypes';

import ItemDeleter from '../common/ItemDeleter';
import ItemSaver from '../common/ItemSaver';
import type { EditableGoalAction as Action, EditableGoalState as State } from './EditableGoalTypes';
import { EditableGoalActionType as ActionType } from './EditableGoalTypes';
import EditableMeta from './EditableMeta';

const init = (goal: GoalDefinition): State => {
  return {
    editableGoal: goal,
    isDirty: false,
  };
};

const reducer = (state: State, action: Action) => {
  switch (action.type) {
    case ActionType.SAVE_CHANGES:
      return {
        ...state,
        isDirty: false,
      };
    case ActionType.DISCARD_CHANGES:
      return init(action.payload);
    case ActionType.DELETE_GOAL:
      return {
        ...state,
        isDirty: false,
      };
    case ActionType.CHANGE_META:
      return {
        editableGoal: {
          ...state.editableGoal,
          meta: action.payload,
        },
        isDirty: true,
      };
    case ActionType.CHANGE_TEXT:
      return {
        editableGoal: {
          ...state.editableGoal,
          text: action.payload,
        },
        isDirty: true,
      };
    default:
      return state;
  }
};

type Props = {
  uuid: string;
  isNewGoal: boolean;
  releaseUuid: () => void;
  removeCard: (uuid: string) => void;
};

function EditableGoal({ uuid, isNewGoal, releaseUuid, removeCard }: Props) {
  const inferencer = useContext(AchievementContext);
  const draft = useAchievementDraftActions();
  const goal = inferencer.getGoalDefinition(uuid);
  const goalClone = useMemo(() => cloneDeep(goal), [goal]);

  const [state, dispatch] = useReducer(reducer, goalClone, init);
  const [isNew, setIsNew] = useState(isNewGoal);
  const { editableGoal, isDirty } = state;
  const { meta, text } = editableGoal;

  const saveChanges = () => {
    dispatch({ type: ActionType.SAVE_CHANGES });
    draft.modifyGoalDefinition(editableGoal);
    if (isNew) {
      releaseUuid();
      setIsNew(false);
    }
  };

  const discardChanges = () => dispatch({ type: ActionType.DISCARD_CHANGES, payload: goalClone });

  const deleteGoal = () => {
    dispatch({ type: ActionType.DELETE_GOAL });
    draft.removeGoalDefinition(uuid);
    if (isNew) {
      releaseUuid();
      setIsNew(false);
    }
    removeCard(uuid);
  };

  const changeMeta = (meta: GoalMeta) => dispatch({ type: ActionType.CHANGE_META, payload: meta });

  const changeText = (text: string) => dispatch({ type: ActionType.CHANGE_TEXT, payload: text });

  return (
    <li className="editable-goal" id={uuid}>
      <div className="action-button">
        {isDirty ? (
          <ItemSaver discardChanges={discardChanges} saveChanges={saveChanges} />
        ) : (
          <ItemDeleter deleteItem={deleteGoal} item={text} />
        )}
      </div>
      <h3>
        <EditableText onChange={changeText} placeholder="Enter goal text here" value={text} />
      </h3>
      <div className="meta">
        <EditableMeta changeMeta={changeMeta} meta={meta} />
      </div>
    </li>
  );
}

export default EditableGoal;
