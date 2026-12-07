import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { renderTreeJson } from 'src/commons/utils/TestUtils';
import { beforeEach, expect, test, vi } from 'vitest';

beforeEach(() => vi.clearAllMocks());

import SideContentContestVotingContainer from './content/SideContentContestVotingContainer';

const mockContestEntries = [
  {
    submission_id: 1,
    answer: { code: "display('hello world')" },
  },
  {
    submission_id: 2,
    answer: { code: 'function test() { return 1; }' },
  },
  {
    submission_id: 3,
    answer: { code: 'return null' },
  },
];

const mockedHandleContestEntryClick = vi.fn();
const mockedHandleSave = vi.fn();

const mockProps = {
  handleContestEntryClick: mockedHandleContestEntryClick,
  handleSave: mockedHandleSave,
  canSave: true,
  contestEntries: mockContestEntries,
};

const element = <SideContentContestVotingContainer {...mockProps} />;

// Basic snapshot testing to catch unexpected changes
test('SideContentContestVotingContainer matches snapshot', async () => {
  const tree = await renderTreeJson(element);
  expect(tree).toMatchSnapshot();
});

test('Tiers and entry bank are properly rendered and displayed', async () => {
  await act(() => render(element));

  const mockTiers = screen.getAllByTestId('tier');
  const [mockSTier, mockATier, mockBTier, mockCTier, mockDTier, mockBank] = mockTiers;

  expect(mockSTier.id).toBe('tier-s');
  expect(mockATier.id).toBe('tier-a');
  expect(mockBTier.id).toBe('tier-b');
  expect(mockCTier.id).toBe('tier-c');
  expect(mockDTier.id).toBe('tier-d');
  expect(mockBank.id).toBe('bank');
});

test('Entries are only saved when all entries are assigned a tier', async () => {
  await act(() => render(element));

  const contestCards = screen.getAllByTestId('voting-item');
  const mockSContainer = screen.getAllByTestId('tier')[0].querySelector('.item-container')!;
  expect(contestCards).toHaveLength(3);

  // simulate incomplete assignment of tiers
  fireEvent.dragStart(contestCards[0], { dataTransfer: { effectAllowed: 'none' } });
  fireEvent.drop(mockSContainer);
  fireEvent.dragEnd(contestCards[0]);
  expect(mockedHandleSave).toHaveBeenCalledTimes(0);

  fireEvent.dragStart(contestCards[1], { dataTransfer: { effectAllowed: 'none' } });
  fireEvent.drop(mockSContainer);
  fireEvent.dragEnd(contestCards[1]);
  expect(mockedHandleSave).toHaveBeenCalledTimes(0);

  // simulate complete assignment of tiers
  fireEvent.dragStart(contestCards[2], { dataTransfer: { effectAllowed: 'none' } });
  fireEvent.drop(mockSContainer);
  fireEvent.dragEnd(contestCards[2]);
  expect(mockedHandleSave).toHaveBeenCalledTimes(1);
});

test('saved tiers and subsequent entry removals are rendered through React', () => {
  const entries = [
    { ...mockContestEntries[0], score: 8 },
    { ...mockContestEntries[1], score: 10 },
    { ...mockContestEntries[2], score: 0 },
  ];
  const { container, rerender } = render(
    <SideContentContestVotingContainer {...mockProps} contestEntries={entries} />,
  );
  const aTier = container.querySelector('#tier-a .item-container')!;
  const sTier = container.querySelector('#tier-s .item-container')!;
  expect(aTier.querySelector('#item-1')).not.toBeNull();
  expect(sTier.querySelector('#item-2')).not.toBeNull();
  fireEvent.dragStart(container.querySelector('#item-3')!, {
    dataTransfer: { effectAllowed: 'none' },
  });
  fireEvent.drop(aTier);
  expect(aTier.querySelector('#item-3')).not.toBeNull();
  expect(container.querySelector('#items #item-3')).toBeNull();
  expect(mockedHandleSave).toHaveBeenLastCalledWith([
    entries[0],
    entries[1],
    { ...entries[2], score: 7 },
  ]);
  expect(() =>
    rerender(<SideContentContestVotingContainer {...mockProps} contestEntries={[entries[1]]} />),
  ).not.toThrow();
  expect(container.querySelector('#item-1')).toBeNull();
  expect(container.querySelector('#item-3')).toBeNull();
  expect(sTier.querySelector('#item-2')).not.toBeNull();
});

test('read-only voting and external drops do not change scores', () => {
  const { container } = render(
    <SideContentContestVotingContainer {...mockProps} canSave={false} />,
  );
  fireEvent.dragStart(container.querySelector('#item-1')!, {
    dataTransfer: { effectAllowed: 'none' },
  });
  fireEvent.drop(container.querySelector('#tier-s .item-container')!);
  expect(container.querySelector('#items #item-1')).not.toBeNull();
  expect(mockedHandleSave).not.toHaveBeenCalled();
});
