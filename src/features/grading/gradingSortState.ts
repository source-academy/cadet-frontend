import type { SortStateProperties } from 'src/features/grading/GradingTypes';
import { SortStates } from 'src/features/grading/GradingTypes';

export const getNextSortState = (current: SortStates) => {
  switch (current) {
    case SortStates.NONE:
      return SortStates.ASC;
    case SortStates.ASC:
      return SortStates.DESC;
    case SortStates.DESC:
      return SortStates.NONE;
  }
};

export const freshSortState: SortStateProperties = {
  assessmentName: SortStates.NONE,
  assessmentType: SortStates.NONE,
  studentName: SortStates.NONE,
  studentUsername: SortStates.NONE,
  groupName: SortStates.NONE,
  progressStatus: SortStates.NONE,
  xp: SortStates.NONE,
  actionsIndex: SortStates.NONE,
};
