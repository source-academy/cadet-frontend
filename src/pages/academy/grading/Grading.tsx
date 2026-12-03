import { Button, Icon, NonIdealState, Position, Spinner, SpinnerSize } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import SessionActions from 'src/commons/application/actions/SessionActions';
import { Role } from 'src/commons/application/ApplicationTypes';
import GradingFlex from 'src/commons/grading/GradingFlex';
import GradingText from 'src/commons/grading/GradingText';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import { useSession } from 'src/commons/hooks/useSession';
import { getAllGradingOverviews } from 'src/commons/sagas/RequestsSaga';
import SimpleDropdown from 'src/commons/ui/SimpleDropdown';
import WorkspaceActions from 'src/commons/workspace/WorkspaceActions';
import { numberRegExp } from 'src/features/academy/AcademyTypes';
import { GRADING_PAGE_SIZES } from 'src/features/grading/gradingTableParams';
import type { AllColsSortStates, GradingOverview } from 'src/features/grading/GradingTypes';
import {
  exportGradingCSV,
  paginationToBackendParams,
  unpublishedToBackendParams,
} from 'src/features/grading/GradingUtils';

import ContentDisplay from '../../../commons/ui/ContentDisplay';
import { convertParamToInt } from '../../../commons/utils/ParamParseHelper';
import { freshSortState } from '../../../features/grading/gradingSortState';
import GradingSubmissionsTable from './subcomponents/GradingSubmissionsTable';
import GradingWorkspace from './subcomponents/GradingWorkspace';
import { useGradingTableParams } from './useGradingTableParams';

const groupOptions = [
  { value: true, label: 'my groups' },
  { value: false, label: 'all groups' },
];

const showOptions = [
  { value: false, label: 'unpublished' },
  { value: true, label: 'all' },
];

const pageSizeOptions = GRADING_PAGE_SIZES.map(size => ({ value: size, label: String(size) }));

function Grading() {
  const { courseId, gradingOverviews, role, group } = useSession();
  const params = useParams<{ submissionId: string; questionId: string }>();

  const isAdmin = role === Role.Admin;
  const defaultShowUserGroups = !isAdmin && group !== null;

  const tableParams = useGradingTableParams();
  const { setPage, pageSize, setPageSize, showAllSubmissions, setShowAllSubmissions, sort } =
    tableParams;
  const showUserGroups = tableParams.showUserGroups ?? defaultShowUserGroups;
  const setShowUserGroups = (value: boolean) =>
    tableParams.setShowUserGroups(value === defaultShowUserGroups ? undefined : value);
  const [refreshQueryData, setRefreshQueryData] = useState({ page: 1, filterParams: {} });
  const [animateRefresh, setAnimateRefresh] = useState(false); // for animation (becomes false on animation end)

  const dispatch = useAppDispatch();
  const allColsSortStates: AllColsSortStates = useMemo(
    () =>
      sort
        ? {
            currentState: { ...freshSortState, [sort.sortBy]: sort.direction },
            sortBy: sort.sortBy,
          }
        : { currentState: freshSortState, sortBy: '' },
    [sort],
  );
  const hasLoadedBefore = useAppSelector(state => state.workspaces.grading.hasLoadedBefore);
  const requestCounter = useAppSelector(state => state.workspaces.grading.requestCounter);
  const accessToken = useAppSelector(state => state.session.accessToken);
  const refreshToken = useAppSelector(state => state.session.refreshToken);

  const isLoading = useMemo(() => requestCounter > 0, [requestCounter]);

  const updateGradingOverviewsCallback = useCallback(
    (page: number, filterParams: object) => {
      setRefreshQueryData({ page, filterParams });
      dispatch(WorkspaceActions.setGradingHasLoadedBefore());
      dispatch(
        SessionActions.fetchGradingOverviews(
          showUserGroups,
          unpublishedToBackendParams(showAllSubmissions),
          paginationToBackendParams(page, pageSize),
          filterParams,
          allColsSortStates,
        ),
      );
    },
    [dispatch, showUserGroups, showAllSubmissions, pageSize, allColsSortStates],
  );

  const submissions = useMemo<GradingOverview[]>(
    () =>
      gradingOverviews?.data?.map(e =>
        !e.studentName
          ? {
              ...e,
              studentName: Array.isArray(e.studentNames)
                ? e.studentNames.join(', ')
                : e.studentNames,
            }
          : e,
      ) ?? [],
    [gradingOverviews],
  );

  const isPastLastPage = gradingOverviews?.data?.length === 0 && gradingOverviews.count > 0;
  useEffect(() => {
    if (isPastLastPage) {
      setPage(0);
    }
  }, [isPastLastPage, setPage]);

  // If submissionId or questionId is defined but not numeric, redirect back to the Grading overviews page
  if (
    (params.submissionId && !params.submissionId?.match(numberRegExp)) ||
    (params.questionId && !params.questionId?.match(numberRegExp))
  ) {
    return <Navigate to={`/courses/${courseId}/grading`} />;
  }

  const submissionId: number | null = convertParamToInt(params.submissionId);
  // default questionId is 0 (the first question)
  const questionId: number = convertParamToInt(params.questionId) || 0;

  /* Create a workspace to grade a submission. */
  if (submissionId !== null) {
    return <GradingWorkspace questionId={questionId} submissionId={submissionId} />;
  }

  /* Display either a loading screen or a table with overviews. */
  const loadingDisplay = (
    <NonIdealState
      className="Grading"
      description="Fetching submissions..."
      icon={<Spinner size={SpinnerSize.LARGE} />}
    />
  );

  return (
    <ContentDisplay
      loadContentDispatch={() => {
        if (!hasLoadedBefore) {
          dispatch(SessionActions.fetchGradingOverviews(showUserGroups));
        }
      }}
      display={
        gradingOverviews?.data === undefined ? (
          loadingDisplay
        ) : (
          <div className="grading-table-wrapper">
            <GradingFlex justifyContent="space-between">
              <GradingFlex justifyContent="flex-start" style={{ columnGap: '1.5rem' }}>
                <GradingText style={{ fontSize: '1.125rem', opacity: 0.9 }}>
                  Submissions
                </GradingText>
                <Button
                  variant="minimal"
                  icon={IconNames.EXPORT}
                  onClick={() => {
                    const tokens = {
                      accessToken: accessToken!,
                      refreshToken: refreshToken!,
                    };
                    getAllGradingOverviews(tokens).then(resp => exportGradingCSV(resp?.data));
                  }}
                  className="export-csv-btn"
                >
                  Export to CSV
                </Button>
              </GradingFlex>
            </GradingFlex>
            <GradingFlex
              justifyContent="flex-start"
              style={{ columnGap: '0.5rem', marginTop: '0.5rem' }}
            >
              <GradingText>Viewing</GradingText>
              <SimpleDropdown
                options={showOptions}
                selectedValue={showAllSubmissions}
                onClick={setShowAllSubmissions}
                popoverProps={{ position: Position.BOTTOM }}
                buttonProps={{ variant: 'minimal', endIcon: 'caret-down' }}
              />
              <GradingText>submissions from</GradingText>
              <SimpleDropdown
                options={groupOptions}
                selectedValue={showUserGroups}
                onClick={setShowUserGroups}
                popoverProps={{ position: Position.BOTTOM }}
                buttonProps={{ variant: 'minimal', endIcon: 'caret-down' }}
              />
              <GradingText>showing</GradingText>
              <SimpleDropdown
                options={pageSizeOptions}
                selectedValue={pageSize}
                onClick={setPageSize}
                popoverProps={{ position: Position.BOTTOM }}
                buttonProps={{ variant: 'minimal', endIcon: 'caret-down' }}
              />
              <GradingText>entries per page.</GradingText>
              <Button
                className={animateRefresh ? 'grading-refresh-loop' : ''}
                variant="minimal"
                style={{ padding: 0 }}
                onClick={e => {
                  updateGradingOverviewsCallback(
                    refreshQueryData.page,
                    refreshQueryData.filterParams,
                  );
                  setAnimateRefresh(true);
                }}
                onAnimationEnd={e => setAnimateRefresh(false)}
                disabled={isLoading}
              >
                <Icon htmlTitle="Refresh" icon={IconNames.REFRESH} />
              </Button>
            </GradingFlex>
            <GradingSubmissionsTable
              showAllSubmissions={showAllSubmissions}
              totalRows={gradingOverviews.count}
              pageSize={pageSize}
              submissions={submissions}
              updateEntries={updateGradingOverviewsCallback}
            />
          </div>
        )
      }
      fullWidth
    />
  );
}

export const Component = Grading;

export default Grading;
