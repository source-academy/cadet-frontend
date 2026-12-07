import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { mockInitialStore } from 'src/commons/mocks/StoreMocks';
import { expect, test } from 'vitest';

import type {
  CodeOutput,
  ErrorOutput,
  InterpreterOutput,
  ResultOutput,
  RunningOutput,
} from '../application/ApplicationTypes';
import { ErrorSeverity, ErrorType, type InterpreterError } from '../errors/InterpreterError';
import Repl, { Output, type ReplProps } from './Repl';

const mockRunningOutput: RunningOutput = {
  type: 'running',
  consoleLogs: ['a', 'bb', 'cccccccccccccccccccccccccccccccc', 'd'],
};

const mockCodeOutput: CodeOutput = {
  type: 'code',
  value: "display('');",
};

const mockResultOutput: ResultOutput = {
  type: 'result',
  value: 42,
  consoleLogs: [],
};

const mockError: InterpreterError = {
  type: ErrorType.RUNTIME,
  severity: ErrorSeverity.ERROR,
  location: { start: { line: -1, column: -1 }, end: { line: -1, column: -1 } },
  explain: () => 'Expected , got .',
  elaborate: () => '',
};

const mockErrorOutput: ErrorOutput = {
  type: 'errors',
  errors: [mockError],
  consoleLogs: [],
};

test('Repl renders correctly', async () => {
  const props: ReplProps = {
    handleBrowseHistoryDown: () => {},
    handleBrowseHistoryUp: () => {},
    handleReplValueChange: (newCode: string) => {},
    handleReplEval: () => {},
    output: [mockResultOutput, mockCodeOutput, mockErrorOutput, mockRunningOutput],
    replValue: '',
    replButtons: [],
  };
  const { asFragment } = render(
    <Provider store={mockInitialStore()}>
      <Repl {...props} />
    </Provider>,
  );
  expect(asFragment()).toMatchSnapshot();
});

test('Code output renders correctly', async () => {
  const { asFragment } = render(<Output {...{ output: mockCodeOutput }} />);
  expect(asFragment()).toMatchSnapshot();
});

test('Running output renders correctly', async () => {
  const { asFragment } = render(<Output {...{ output: mockRunningOutput }} />);
  expect(asFragment()).toMatchSnapshot();
});

test('Result output (no consoleLogs) renders correctly', async () => {
  const { asFragment } = render(<Output {...{ output: mockResultOutput }} />);
  expect(asFragment()).toMatchSnapshot();
});

test('Result output (with consoleLogs) renders correctly', async () => {
  const props = {
    ...mockResultOutput,
    consoleLogs: mockRunningOutput.consoleLogs,
  };
  const { asFragment } = render(<Output {...{ output: props }} />);
  expect(asFragment()).toMatchSnapshot();
});

test('Error output (no consoleLogs) renders correctly', async () => {
  const { asFragment } = render(<Output {...{ output: mockErrorOutput }} />);
  expect(asFragment()).toMatchSnapshot();
});

test('Error output (with consoleLogs) renders correctly', async () => {
  const props = {
    ...mockErrorOutput,
    consoleLogs: mockRunningOutput.consoleLogs,
  };
  const { asFragment } = render(<Output {...{ output: props }} />);
  expect(asFragment()).toMatchSnapshot();
});

test('Empty output renders an empty card', async () => {
  const { asFragment } = render(<Output {...{ output: {} as InterpreterOutput }} />);
  expect(asFragment()).toMatchSnapshot();
});
