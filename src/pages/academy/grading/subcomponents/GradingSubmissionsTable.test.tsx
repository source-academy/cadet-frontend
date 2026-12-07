import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import GradingSubmissionTable from './GradingSubmissionsTable';

const data = vi.hoisted(() => ({
  state: { workspaces: { grading: { requestCounter: 0 } }, session: { courseId: 1 } },
  dispatch: vi.fn(),
  navigate: vi.fn(),
  setPage: vi.fn(),
  setColumnFilters: vi.fn(),
  filters: [],
}));
vi.mock('ag-grid-react', () => ({ AgGridReact: () => null }));
vi.mock('src/commons/hooks/useAppSelector', () => ({
  useAppSelector: (selector: (state: typeof data.state) => unknown) => selector(data.state),
}));
vi.mock('src/commons/hooks/useAppDispatch', () => ({ useAppDispatch: () => data.dispatch }));
vi.mock('react-router', async importActual => ({
  ...(await importActual()),
  useNavigate: () => data.navigate,
}));
vi.mock('../useGradingTableParams', () => ({
  useGradingTableParams: () => ({
    page: 0,
    setPage: data.setPage,
    columnFilters: data.filters,
    setColumnFilters: data.setColumnFilters,
  }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  data.state.workspaces.grading.requestCounter = 0;
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

test('cancels a queued page jump when a refresh starts loading the current page', () => {
  const props = {
    showAllSubmissions: false,
    totalRows: 100,
    pageSize: 10,
    submissions: [],
    updateEntries: vi.fn(),
  };
  const { container, rerender } = render(<GradingSubmissionTable {...props} />);
  const next = container.querySelector('[data-icon="arrow-right"]')!.closest('button')!;
  fireEvent.click(next);
  expect(screen.getByText('Page 2 of 10')).toBeInTheDocument();

  data.state.workspaces.grading.requestCounter = 1;
  rerender(<GradingSubmissionTable {...props} />);
  expect(screen.getByText('Page 1 of 10')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(600));
  expect(data.setPage).not.toHaveBeenCalled();
});

test('commits an idle page change only after the debounce interval', () => {
  const { container } = render(
    <GradingSubmissionTable
      showAllSubmissions={false}
      totalRows={100}
      pageSize={10}
      submissions={[]}
      updateEntries={vi.fn()}
    />,
  );
  const next = container.querySelector('[data-icon="arrow-right"]')!.closest('button')!;
  fireEvent.click(next);
  expect(screen.getByText('Page 2 of 10')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(499));
  expect(data.setPage).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(data.setPage).toHaveBeenCalledExactlyOnceWith(1);
});
