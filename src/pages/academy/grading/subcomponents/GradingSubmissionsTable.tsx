import { Button, H6, Icon } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import type { CellClickedEvent, ColDef } from 'ag-grid-community';
import { AgGridReact, type CustomHeaderProps } from 'ag-grid-react';
import classNames from 'classnames';
import { debounce } from 'lodash-es';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ProgressStatuses } from 'src/commons/assessment/AssessmentTypes';
import GradingText from 'src/commons/grading/GradingText';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import ColumnHeader from 'src/commons/ui/agGrid/ColumnHeader';
import HiddenColumnsBar from 'src/commons/ui/agGrid/HiddenColumnsBar';
import { themeSource } from 'src/commons/ui/agGrid/theme';
import { useColumnVisibility } from 'src/commons/ui/agGrid/useColumnVisibility';
import WorkspaceActions from 'src/commons/workspace/WorkspaceActions';
import type {
  ColumnFieldsKeys,
  ColumnFilter,
  GradingOverview,
  IGradingTableProperties,
  IGradingTableRow,
} from 'src/features/grading/GradingTypes';
import { ColumnFields, ColumnName } from 'src/features/grading/GradingTypes';
import { convertFilterToBackendParams } from 'src/features/grading/GradingUtils';

import Flex from '../../../../commons/ui/Flex';
import classes from '../Grading.module.css';
import { useGradingTableParams } from '../useGradingTableParams';
import { getBadgeColorFromLabel } from './gradingBadges/gradingBadgeColors';
import GradingSortIcon from './GradingSortIcon';
import GradingSubmissionFilters from './GradingSubmissionFilters';
import { generateCols } from './gradingSubmissionsTableUtils';

const FILTER_CHANGE_DEBOUNCE_MS = 300;

const disabledEditModeCols: string[] = [ColumnFields.actionsIndex];

const disabledFilterModeCols: string[] = [ColumnFields.xp, ColumnFields.actionsIndex];

const disabledSortCols: string[] = [ColumnFields.actionsIndex];

type Props = {
  showAllSubmissions: boolean;
  totalRows: number;
  pageSize: number;
  submissions: GradingOverview[];
  updateEntries: (page: number, filterParams: object) => void;
};

const HEADER_HEIGHT: number = 48; // in px, declared here to calculate table height
const PAGE_CHANGE_DEBOUNCE_MS = 500; // debounce to allow for page skipping

function GradingSubmissionTable({
  showAllSubmissions,
  totalRows,
  pageSize,
  submissions,
  updateEntries,
}: Props) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const requestCounter = useAppSelector(state => state.workspaces.grading.requestCounter);
  const courseId = useAppSelector(store => store.session.courseId);

  const gridRef = useRef<AgGridReact<IGradingTableRow>>(null);

  const { page, setPage, columnFilters, setColumnFilters } = useGradingTableParams();
  // `pendingPage` is shown in the navigator immediately,
  // but actual `page` is fetched once debounce time up
  const [pendingPage, setPendingPage] = useState(page);
  const [cellFilters, setCellFilters] = useState<{ id: ColumnFields; value: string }[]>([]);
  const columnVisibility = useColumnVisibility({
    getColumnLabel: id => ColumnName[id as ColumnFieldsKeys],
  });
  // This is what that controls Grading Mode. If future feedback says it's better to default to filter mode, change it here.
  const [filterMode, setFilterMode] = useState<boolean>(false);

  const isLoading = useMemo(() => requestCounter > 0, [requestCounter]);
  const isPageChangePending = pendingPage !== page;

  const maxPage = useMemo(() => Math.ceil(totalRows / pageSize) - 1, [totalRows, pageSize]);
  const debouncedSetPage = useMemo(() => debounce(setPage, PAGE_CHANGE_DEBOUNCE_MS), [setPage]);

  const goToPage = (newPage: number) => {
    if (isLoading) {
      return;
    }
    setPendingPage(newPage);
    debouncedSetPage(newPage);
  };

  const loadingNavButtonProps = isLoading
    ? {
        'aria-disabled': true,
        className: 'cursor-not-allowed! hover:bg-transparent active:bg-transparent',
      }
    : {};

  useEffect(() => () => debouncedSetPage.cancel(), [debouncedSetPage]);

  // Loading resets pendingPage during render, so cancellation must not depend on it.
  useEffect(() => {
    if (isLoading) {
      debouncedSetPage.cancel();
    }
  }, [isLoading, debouncedSetPage]);
  if (isLoading && pendingPage !== page) {
    setPendingPage(page);
  }

  const defaultColumnDefs: ColDef = {
    filter: false,
    floatingFilter: true,
    resizable: true,
    sortable: true,
    headerComponentParams: {
      ...columnVisibility.headerProps,
      hideDisabledCols: [],
      extraActions: (headerProps: CustomHeaderProps) =>
        disabledSortCols.includes(headerProps.column.getColId()) ? null : (
          <GradingSortIcon headerProps={headerProps} />
        ),
    },
  };

  const tableProperties: IGradingTableProperties = {
    customComponents: {
      agColumnHeader: ColumnHeader,
    },
    defaultColDefs: defaultColumnDefs,
    headerHeight: HEADER_HEIGHT,
    overlayLoadingTemplate: '<div class="grading-loading-icon"></div>',
    overlayNoRowsTemplate:
      "Hmm... we didn't find any submissions, you might want to debug your filter() function.",
    pageSize: pageSize,
    pagination: true,
    suppressMenuHide: true,
    suppressPaginationPanel: true,
  };

  const debouncedUpdateCellFilters = useMemo(
    () => debounce(setCellFilters, FILTER_CHANGE_DEBOUNCE_MS),
    [],
  );

  // Converts the columnFilters array into backend query parameters.
  const backendFilterParams = useMemo(() => {
    const filters: Array<{ [key: string]: string | number | boolean | undefined }> = [
      ...columnFilters,
      ...cellFilters,
    ].map(convertFilterToBackendParams);

    const params: Record<string, string | number | boolean | undefined> = {};
    filters.forEach(e => {
      Object.keys(e).forEach(key => {
        params[key] = e[key];
      });
    });
    return params;
  }, [cellFilters, columnFilters]);

  const cellClickedEvent = (event: CellClickedEvent) => {
    const colClicked: string = event.colDef.field ? event.colDef.field : '';

    if (!filterMode && !disabledEditModeCols.includes(colClicked)) {
      navigate(`/courses/${courseId}/grading/${event.data.actionsIndex}`);
    } else if (filterMode && !disabledFilterModeCols.includes(colClicked)) {
      if (event.data[colClicked] === null || event.data[colClicked] === '') {
        return;
      }
      handleFilterAdd({ id: colClicked, value: event.data[colClicked] });
    }
  };

  // Filter is to filter by cell value
  const handleFilterAdd = ({ id, value }: ColumnFilter) => {
    const alreadyExists = columnFilters.some(curr => curr.id === id && curr.value === value);
    if (!alreadyExists) {
      setColumnFilters([...columnFilters, { id, value }]);
    }
  };

  const handleFilterRemove = ({ id, value }: ColumnFilter) => {
    const newFilters = columnFilters.filter(filter => filter.id !== id && filter.value !== value);
    setColumnFilters(newFilters);
  };

  useEffect(() => {
    if (
      !showAllSubmissions &&
      columnFilters.reduce(
        (doesItContain, currentFilter) =>
          doesItContain ||
          (currentFilter.id === ColumnFields.progressStatus &&
            String(currentFilter.value).toLowerCase() !== ProgressStatuses.graded &&
            String(currentFilter.value).toLowerCase() !== ProgressStatuses.submitted),
        false,
      )
    ) {
      setColumnFilters(columnFilters.filter(filter => filter.id !== ColumnFields.progressStatus));
      return;
    }
    dispatch(WorkspaceActions.updateSubmissionsTableFilters({ columnFilters }));
  }, [columnFilters, showAllSubmissions, setColumnFilters, dispatch]);

  useEffect(() => {
    updateEntries(page, backendFilterParams);
  }, [updateEntries, page, backendFilterParams]);

  const rowData = useMemo<IGradingTableRow[]>(
    () =>
      submissions.map(currentSubmission => ({
        assessmentName: currentSubmission.assessmentName,
        assessmentType: currentSubmission.assessmentType,
        studentName: currentSubmission.studentName
          ? currentSubmission.studentName
          : currentSubmission.studentNames
            ? currentSubmission.studentNames.join(', ')
            : '',
        studentUsername: currentSubmission.studentUsername
          ? currentSubmission.studentUsername
          : currentSubmission.studentUsernames
            ? currentSubmission.studentUsernames.join(', ')
            : '',
        groupName: currentSubmission.groupName,
        progressStatus: currentSubmission.progress,
        xp:
          currentSubmission.currentXp +
          ' (+' +
          currentSubmission.xpBonus +
          ') / ' +
          currentSubmission.maxXp,
        actionsIndex: currentSubmission.submissionId,
        courseID: courseId!,
      })),
    [submissions, courseId],
  );

  const colDefs = useMemo(() => generateCols(filterMode), [filterMode]);

  return (
    <>
      <HiddenColumnsBar
        {...columnVisibility.chipsProps}
        getBadgeColor={getBadgeColorFromLabel}
        className="mt-2"
        label={<GradingText isSecondaryText>Columns Hidden:</GradingText>}
      />

      <Flex justifyContent="space-between" alignItems="center" className="mt-2">
        <Flex alignItems="center">
          <Flex alignItems="center" className="h-7 w-full">
            <Icon icon={IconNames.FILTER_LIST} />
            <GradingText isSecondaryText className="ml-[7.5px]">
              {columnFilters.length > 0 ? (
                'Filters: '
              ) : filterMode === true ? (
                'No filters applied. Click on any cell to filter by its value.' +
                (columnVisibility.hiddenColumns.length === 0
                  ? " Click on any column header's eye icon to hide it."
                  : '')
              ) : (
                <strong>Disable Grading Mode to enable click to filter</strong>
              )}
            </GradingText>
          </Flex>
          <GradingSubmissionFilters filters={columnFilters} onFilterRemove={handleFilterRemove} />
        </Flex>

        <Button
          variant="minimal"
          className={classNames(
            classes['grading-filter-btn'],
            filterMode && classes['grading-filter-btn-on'],
          )}
          onClick={() => setFilterMode((prev: boolean) => !prev)}
        >
          {filterMode ? 'Filter Mode' : 'Grading Mode'}
        </Button>
      </Flex>

      <div className="mt-4">
        <AgGridReact
          theme={themeSource}
          onGridReady={grid => columnVisibility.onReady(grid.api)}
          onFirstDataRendered={columnVisibility.onFirstDataRendered}
          columnDefs={colDefs}
          onCellClicked={cellClickedEvent}
          ref={gridRef}
          rowData={rowData}
          components={tableProperties.customComponents}
          defaultColDef={tableProperties.defaultColDefs}
          headerHeight={tableProperties.headerHeight}
          loading={isLoading || isPageChangePending}
          overlayLoadingTemplate={tableProperties.overlayLoadingTemplate}
          overlayNoRowsTemplate={tableProperties.overlayNoRowsTemplate}
          pagination={tableProperties.pagination}
          paginationPageSize={tableProperties.pageSize}
          paginationPageSizeSelector={false}
          suppressMenuHide={tableProperties.suppressMenuHide}
          suppressPaginationPanel={tableProperties.suppressPaginationPanel}
          domLayout="autoHeight"
          enableCellTextSelection
          ensureDomOrder
          suppressCellFocus
          onFilterChanged={e => {
            if (!e.afterFloatingFilter) {
              return;
            }
            const filters = e.api.getFilterModel();
            const cellFilters = [];
            for (const [key, { filter: query }] of Object.entries(filters)) {
              switch (key) {
                // Fields that BE supports filtering on
                case ColumnFields.assessmentName:
                case ColumnFields.studentName:
                case ColumnFields.studentUsername:
                case ColumnFields.groupName:
                  cellFilters.push({ id: key, value: query });
                  break;
              }
            }
            debouncedUpdateCellFilters(cellFilters);
          }}
        />
      </div>

      <Flex justifyContent="center" className="grading-table-footer w-full gap-x-1.25">
        <Button
          size="small"
          variant="minimal"
          icon={IconNames.DOUBLE_CHEVRON_LEFT}
          onClick={() => goToPage(0)}
          disabled={pendingPage <= 0}
          {...loadingNavButtonProps}
        />
        <Button
          size="small"
          variant="minimal"
          icon={IconNames.ARROW_LEFT}
          onClick={() => goToPage(pendingPage - 1)}
          disabled={pendingPage <= 0}
          {...loadingNavButtonProps}
        />
        <H6 className="my-auto">
          Page {maxPage + 1 === 0 ? 0 : pendingPage + 1} of {maxPage + 1}
        </H6>
        <Button
          size="small"
          variant="minimal"
          icon={IconNames.ARROW_RIGHT}
          onClick={() => goToPage(pendingPage + 1)}
          disabled={pendingPage >= maxPage}
          {...loadingNavButtonProps}
        />
        <Button
          size="small"
          variant="minimal"
          icon={IconNames.DOUBLE_CHEVRON_RIGHT}
          onClick={() => goToPage(maxPage)}
          disabled={pendingPage >= maxPage}
          {...loadingNavButtonProps}
        />
      </Flex>
    </>
  );
}

export default GradingSubmissionTable;
