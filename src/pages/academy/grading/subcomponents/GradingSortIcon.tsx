import { Button, Icon, Tooltip } from '@blueprintjs/core';
import type { CustomHeaderProps } from 'ag-grid-react';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import WorkspaceActions from 'src/commons/workspace/WorkspaceActions';
import type { ColumnFieldsKeys, SortStateProperties } from 'src/features/grading/GradingTypes';
import { SortStates } from 'src/features/grading/GradingTypes';

import { freshSortState, getNextSortState } from '../../../../features/grading/gradingSortState';
import { useGradingTableParams } from '../useGradingTableParams';

const SORT_TOOLTIP = {
  [SortStates.ASC]: 'Ascending',
  [SortStates.DESC]: 'Descending',
  [SortStates.NONE]: 'Default',
};

type Props = {
  headerProps: CustomHeaderProps;
};

/**
 * Grading-specific sort control injected into the generic `ColumnHeader` via its
 * `extraActions` slot. Sorting is server-side: this only writes the desired sort
 * into redux (`allColsSortStates`) and the URL (`sort`/`dir`), which `Grading.tsx`
 * reads to build the backend query. Only the actively-sorted column shows a direction.
 */
function GradingSortIcon({ headerProps }: Props) {
  const colId = headerProps.column.getColId() as ColumnFieldsKeys;
  const dispatch = useAppDispatch();
  const { sort, setSort } = useGradingTableParams();
  const sortState = sort?.sortBy === colId ? sort.direction : SortStates.NONE;

  const handleClick = () => {
    const next = getNextSortState(sortState);
    const newState: SortStateProperties = { ...freshSortState };
    newState[colId] = next;
    dispatch(WorkspaceActions.updateAllColsSortStates({ currentState: newState, sortBy: colId }));
    setSort(next === SortStates.NONE ? undefined : { sortBy: colId, direction: next });
  };

  return (
    <Tooltip
      content={
        sortState === SortStates.NONE
          ? `Click to sort by ${headerProps.displayName}`
          : `Sorted by ${headerProps.displayName} (${SORT_TOOLTIP[sortState]})`
      }
      position="bottom"
    >
      <Button
        variant="minimal"
        aria-label={`Sort by ${headerProps.displayName}`}
        className="flex cursor-pointer rounded p-1.5 hover:bg-black/10"
        onClick={handleClick}
      >
        <Icon icon={sortState} />
      </Button>
    </Tooltip>
  );
}

export default GradingSortIcon;
