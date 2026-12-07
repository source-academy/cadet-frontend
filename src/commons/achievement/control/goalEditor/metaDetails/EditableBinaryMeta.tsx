import { Button, EditableText, MenuItem, NumericInput, Tooltip } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import type { ItemRenderer } from '@blueprintjs/select';
import { Select } from '@blueprintjs/select';
import type { BinaryMeta, GoalMeta } from 'src/features/achievement/AchievementTypes';
import { AND, type BooleanExpression, OR } from 'src/features/achievement/ExpressionTypes';

/**
 * Possible extension: event should be a select of type EventTypes (import from ExpressionTypes)
 * This is very much possible, but the possible false value in BooleanExpression really prevents it
 * Why is this even a possible boolean expression? why would anyone ever use false?
 */

type Joiner = 'AND' | 'OR';
const joinerRenderer: ItemRenderer<Joiner> = (joiner, { handleClick }) => (
  <MenuItem key={joiner} onClick={handleClick} text={joiner} />
);

// Takes the current condition, splits it into an array of strings
const conditionSplitter = (condition: BooleanExpression): string[] => {
  // only OR or AND Expressions have type property
  if (typeof condition === 'object' && 'type' in condition) {
    const { type, operands } = condition;
    const len = operands.length;
    const conditions = [];
    // make conditions [cond1, joiner, cond2, joiner, ..., condn]
    for (let i = 0; i < len; i++) {
      conditions.push(conditionSplitter(operands[i]));
      if (i !== len - 1) {
        conditions.push(type);
      }
    }
    // each recursive call flattens itself, so max depth is always 1
    return conditions.flat();
  } else {
    return [JSON.stringify(condition)];
  }
};

type Props = {
  binaryMeta: BinaryMeta;
  changeMeta: (meta: GoalMeta) => void;
};

function EditableBinaryMeta({ binaryMeta, changeMeta }: Props) {
  const { condition, targetCount } = binaryMeta;

  const joiners: string[] = [];
  const conditions: string[] = [];
  const condArray: string[] = conditionSplitter(condition);
  for (let i = 0; i < condArray.length; i++) {
    if (i % 2 === 0) {
      conditions[conditions.length] = condArray[i];
    } else {
      joiners[joiners.length] = condArray[i];
    }
  }

  // Joins the conditions array, and changes the goalMeta
  const changeCondition = (nextConditions: string[], nextJoiners: string[]) => {
    // find the first joiner, join the left and right
    // repeat until no more joiners left
    let condition = JSON.parse(nextConditions[0]);
    for (let i = 1; i < nextConditions.length; i++) {
      if (nextJoiners[i - 1] === 'AND') {
        condition = AND(condition, JSON.parse(nextConditions[i]));
      } else {
        condition = OR(condition, JSON.parse(nextConditions[i]));
      }
    }
    changeMeta({ ...binaryMeta, condition: condition });
  };

  const changeTargetCount = (targetCount: number) =>
    changeMeta({ ...binaryMeta, targetCount: targetCount });

  // Adds the and/or, adds the condition to be edited
  const addCondition = () => {
    changeCondition([...conditions, '{"event":"", "restriction":""}'], [...joiners, 'AND']);
  };

  const changeConditionArray = (cond: string, idx: number) => {
    changeCondition(
      conditions.map((value, index) => (index === idx ? cond : value)),
      joiners,
    );
  };

  const changeJoinerArray = (joiner: Joiner, idx: number) => {
    changeCondition(
      conditions,
      joiners.map((value, index) => (index === idx ? joiner : value)),
    );
  };

  const deleteCondition = (idx: number) => {
    const nextConditions = conditions.filter((_, index) => index !== idx);
    const nextJoiners = joiners.filter((_, index) => index !== Math.min(idx, joiners.length - 1));
    changeCondition(nextConditions, nextJoiners);
  };

  // Generates the components for editing conditions
  const generateConditions = () => {
    return condArray.map((op: string, idx: number) => (
      <div key={idx}>
        {
          // even idx is condition, odd is joiner
          idx % 2 === 0 ? (
            // the text to change the condition
            <>
              <Tooltip content="Condition">
                <EditableText
                  onChange={value => changeConditionArray(value, idx / 2)}
                  multiline
                  placeholder="Enter condition here"
                  value={op}
                />
              </Tooltip>
              {
                // should only be deleteable if not the only condition
                conditions.length > 1 && (
                  <Tooltip content="Delete Condition">
                    <Button intent="danger" icon="trash" onClick={() => deleteCondition(idx / 2)} />
                  </Tooltip>
                )
              }
            </>
          ) : (
            // the button to choose the joiner to use
            <Tooltip content="And/Or">
              <Select<Joiner>
                filterable={false}
                itemRenderer={joinerRenderer}
                items={['AND', 'OR']}
                onItemSelect={value => changeJoinerArray(value, (idx - 1) / 2)}
              >
                <Button variant="outlined" text={op} />
              </Select>
            </Tooltip>
          )
        }
      </div>
    ));
  };

  return (
    <>
      <Tooltip content="Target Count">
        <NumericInput
          allowNumericCharactersOnly
          leftIcon={IconNames.BANK_ACCOUNT}
          min={0}
          onValueChange={changeTargetCount}
          placeholder="Enter target count here"
          value={targetCount}
        />
      </Tooltip>
      {generateConditions()}
      <br />
      <Button variant="outlined" text="Add Condition" onClick={addCondition} />
    </>
  );
}

export default EditableBinaryMeta;
