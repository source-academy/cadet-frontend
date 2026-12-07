import { cloneDeep } from 'lodash-es';
import CommonsActions from 'src/commons/application/actions/CommonsActions';
import InterpreterActions from 'src/commons/application/actions/InterpreterActions';
import {
  setEditorSessionId,
  setSharedbConnected,
} from 'src/commons/collabEditing/CollabEditingActions';
import { describe, expect, test } from 'vitest';

import {
  type CodeOutput,
  createDefaultWorkspace,
  defaultWorkspaceManager,
  type InterpreterOutput,
  type ResultOutput,
  type RunningOutput,
} from '../application/ApplicationTypes';
import { type Testcase, TestcaseTypes } from '../assessment/AssessmentTypes';
import type { HighlightedLines, Position } from '../editor/EditorTypes';
import { errorFromException } from '../errors/InterpreterError';
import Constants from '../utils/Constants';
import WorkspaceActions from './WorkspaceActions';
import { WorkspaceReducer } from './WorkspaceReducer';
import type {
  EditorTabState,
  PlaygroundWorkspaceState,
  WorkspaceLocation,
  WorkspaceManagerState,
} from './WorkspaceTypes';

const locations: ReadonlyArray<WorkspaceLocation> = [
  'assessment',
  'grading',
  'playground',
  'sicp',
] as const;

function generateActions<T>(func: (loc: WorkspaceLocation) => T) {
  return locations.map(func);
}

// cloneDeep not required for proper redux
// only required because of high performance console mutating instead of cloning the entire consoleLogs buffer just to push 1 item.
// Basically breaks redux guarantees but works perfectly fine in practice.
function generateDefaultWorkspace(payload: any = {}): WorkspaceManagerState {
  return {
    assessment: {
      ...defaultWorkspaceManager.assessment,
      ...cloneDeep(payload),
    },
    grading: {
      ...defaultWorkspaceManager.grading,
      ...cloneDeep(payload),
    },
    playground: {
      ...defaultWorkspaceManager.playground,
      ...cloneDeep(payload),
    },
    sicp: {
      ...defaultWorkspaceManager.sicp,
      ...cloneDeep(payload),
    },
  };
}

describe('BROWSE_REPL_HISTORY_DOWN', () => {
  test('works on non-null browseIndex and returns replValue to last value on no further records', () => {
    const originalValue = 'browsing history';
    const records = ['first history', 'second history'];

    const replHistory = {
      browseIndex: 1,
      records,
      originalValue,
    };

    const replDownDefaultState: WorkspaceManagerState = generateDefaultWorkspace({ replHistory });
    const actions = generateActions(WorkspaceActions.browseReplHistoryDown);

    actions.forEach(action => {
      let result = WorkspaceReducer(replDownDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...replDownDefaultState,
        [location]: {
          ...replDownDefaultState[location],
          replValue: replHistory.records[0],
          replHistory: {
            ...replHistory,
            browseIndex: 0,
          },
        },
      });

      // no earlier records left, should set replValue to last value before browsing
      result = WorkspaceReducer(result, action);
      expect(result).toEqual({
        ...replDownDefaultState,
        [location]: {
          ...replDownDefaultState[location],
          replValue: originalValue,
          replHistory: {
            browseIndex: null,
            records,
            originalValue: '',
          },
        },
      });
    });
  });

  test('returns unchanged state on null browseIndex', () => {
    const originalValue = 'history';
    const records = ['first history', 'second history'];
    const replHistory = {
      browseIndex: null,
      records,
      originalValue,
    };

    const replDownDefaultState: WorkspaceManagerState = generateDefaultWorkspace({ replHistory });
    const actions = generateActions(WorkspaceActions.browseReplHistoryDown);

    actions.forEach(action => {
      const result = WorkspaceReducer(replDownDefaultState, action);
      expect(result).toEqual(replDownDefaultState);
    });
  });
});

describe('BROWSE_REPL_HISTORY_UP', () => {
  test('works on non-null browseIndex and returns unchanged state when there is no more history', () => {
    const replValue = 'repl history';
    const records = ['first history', 'second history'];

    const replHistory = {
      browseIndex: null,
      records,
    };

    const replUpDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      replHistory,
      replValue,
    });
    const actions = generateActions(WorkspaceActions.browseReplHistoryUp);

    actions.forEach(action => {
      let result = WorkspaceReducer(replUpDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...replUpDefaultState,
        [location]: {
          ...replUpDefaultState[location],
          replValue: replHistory.records[0],
          replHistory: {
            records,
            browseIndex: 0,
            originalValue: replValue,
          },
        },
      });

      // should advance browseIndex and update replValue
      result = WorkspaceReducer(result, action);
      expect(result).toEqual({
        ...replUpDefaultState,
        [location]: {
          ...replUpDefaultState[location],
          replValue: replHistory.records[1],
          replHistory: {
            records,
            browseIndex: 1,
            originalValue: replValue,
          },
        },
      });

      // Should return unchanged state as we are at end of array
      result = WorkspaceReducer(result, action);
      expect(result).toEqual({
        ...replUpDefaultState,
        [location]: {
          ...replUpDefaultState[location],
          replValue: replHistory.records[1],
          replHistory: {
            records,
            browseIndex: 1,
            originalValue: replValue,
          },
        },
      });
    });
  });
});

describe('CLEAR_REPL_INPUT', () => {
  test('clears replValue', () => {
    const replValue = 'test repl value';
    const clearReplDefaultState: WorkspaceManagerState = generateDefaultWorkspace({ replValue });
    const actions = generateActions(WorkspaceActions.clearReplInput);

    actions.forEach(action => {
      const result = WorkspaceReducer(clearReplDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...clearReplDefaultState,
        [location]: {
          ...clearReplDefaultState[location],
          replValue: '',
        },
      });
    });
  });
});

describe('CLEAR_REPL_OUTPUT', () => {
  test('clears output', () => {
    const output: InterpreterOutput[] = [{ type: 'code', value: 'test repl input' }];
    const clearReplDefaultState: WorkspaceManagerState = generateDefaultWorkspace({ output });
    const actions = generateActions(WorkspaceActions.clearReplOutput);

    actions.forEach(action => {
      const result = WorkspaceReducer(clearReplDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...clearReplDefaultState,
        [location]: {
          ...clearReplDefaultState[location],
          output: [],
        },
      });
    });
  });
});

describe('CLEAR_REPL_OUTPUT_LAST', () => {
  test('removes the last entry from the REPL', () => {
    const output: InterpreterOutput[] = [
      {
        type: 'result',
        value: 'undefined',
        consoleLogs: ['hello', 'world'],
      },
      {
        type: 'result',
        value: 420,
        consoleLogs: ['these', 'are', 'display', 'calls'],
      },
    ];
    const clearReplLastPriorState: WorkspaceManagerState = generateDefaultWorkspace({ output });
    const actions = generateActions(WorkspaceActions.clearReplOutputLast);

    actions.forEach(action => {
      const result = WorkspaceReducer(clearReplLastPriorState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...clearReplLastPriorState,
        [location]: {
          ...clearReplLastPriorState[location],
          output: [output[0]],
        },
      });
    });
  });
});

describe('END_INTERRUPT_EXECUTION', () => {
  test('sets isRunning', () => {
    const isRunning = true;
    const interruptExecutionDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      isRunning,
    });
    const actions = generateActions(InterpreterActions.endInterruptExecution);

    actions.forEach(action => {
      const result = WorkspaceReducer(interruptExecutionDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...interruptExecutionDefaultState,
        [location]: {
          ...interruptExecutionDefaultState[location],
          isRunning: false,
        },
      });
    });
  });
});

describe('EVAL_EDITOR', () => {
  test('sets isRunning to true', () => {
    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({});
    const actions = generateActions(WorkspaceActions.evalEditor);

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: true,
        },
      });
    });
  });
});

// Test data for EVAL_INTERPRETER_ERROR, EVAL_INTERPRETER_SUCCESS, EVAL_TESTCASE_SUCCESS and HANDLE_CONSOLE_OUTPUT
const outputWithRunningOutput: RunningOutput[] = [
  { type: 'running', consoleLogs: ['console-log-test'] },
  { type: 'running', consoleLogs: ['console-log-test-2'] },
];

const outputWithRunningAndCodeOutput: InterpreterOutput[] = [
  { type: 'running', consoleLogs: ['console-log-test'] },
  { type: 'code', value: 'sample code' },
];

describe('EVAL_INTERPRETER_ERROR', () => {
  test('works correctly with RunningOutput', () => {
    const isRunning = true;

    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      output: outputWithRunningOutput,
      isRunning,
    });
    const actions = generateActions(l => InterpreterActions.evalInterpreterError([], l));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: false,
          output: [
            { ...outputWithRunningOutput[0] },
            { type: 'errors', errors: [], consoleLogs: ['console-log-test-2'] },
          ],
        },
      });
    });
  });

  test('works correctly with other outputs', () => {
    const isRunning = true;
    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      output: outputWithRunningAndCodeOutput,
      isRunning,
    });

    const actions = generateActions(l => InterpreterActions.evalInterpreterError([], l));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: false,
          output: [
            { ...outputWithRunningAndCodeOutput[0] },
            { ...outputWithRunningAndCodeOutput[1] },
            { type: 'errors', errors: [], consoleLogs: [] },
          ],
        },
      });
    });
  });
});

describe('EVAL_INTERPRETER_SUCCESS', () => {
  test('works correctly with RunningOutput', () => {
    const isRunning = true;
    const breakpoints = ['1', '2'];
    const highlightedLines = [[3], [5]];

    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      output: outputWithRunningOutput,
      isRunning,
      editorTabs: [{ highlightedLines, breakpoints }],
    });

    const actions = generateActions(l => InterpreterActions.evalInterpreterSuccess(undefined, l));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: false,
          output: [
            { ...outputWithRunningOutput[0] },
            { type: 'result', consoleLogs: ['console-log-test-2'], value: undefined },
          ],
        },
      });
    });
  });

  test('works correctly with other outputs', () => {
    const isRunning = true;
    const breakpoints = ['1', '2'];
    const highlightedLines = [[3], [5]];

    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      output: outputWithRunningAndCodeOutput,
      isRunning,
      editorTabs: [{ highlightedLines, breakpoints }],
    });

    const expectedOutput: ResultOutput = {
      type: 'result',
      consoleLogs: [],
      value: undefined,
    };

    const actions = generateActions(l => InterpreterActions.evalInterpreterSuccess(undefined, l));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: false,
          output: [
            { ...outputWithRunningAndCodeOutput[0] },
            { ...outputWithRunningAndCodeOutput[1] },
            expectedOutput,
          ],
        },
      });
    });
  });
});

describe('APPEND_INTERPRETER_RESULT', () => {
  test('updates output without changing isRunning', () => {
    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      output: outputWithRunningOutput,
      isRunning: true,
    });

    const actions = generateActions(l => InterpreterActions.appendInterpreterResult(undefined, l));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: true,
          output: [
            { ...outputWithRunningOutput[0] },
            { type: 'result', consoleLogs: ['console-log-test-2'], value: undefined },
          ],
        },
      });
    });
  });
});

describe('EVAL_REPL', () => {
  test('sets isRunning to true', () => {
    const actions = generateActions(WorkspaceActions.evalRepl);

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          isRunning: true,
        },
      });
    });
  });
});

describe('SET_IS_RUNNING', () => {
  test('sets isRunning to the provided value', () => {
    const actions = generateActions(l => InterpreterActions.setIsRunning(false, l));

    actions.forEach(action => {
      const initialState: WorkspaceManagerState = generateDefaultWorkspace({ isRunning: true });
      const result = WorkspaceReducer(initialState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;

      expect(result).toEqual({
        ...initialState,
        [location]: {
          ...initialState[location],
          isRunning: false,
        },
      });
    });
  });
});

describe('APPEND_INTERPRETER_ERROR', () => {
  test('updates output without changing isRunning', () => {
    const evalEditorDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      output: outputWithRunningAndCodeOutput,
      isRunning: true,
    });

    const actions = generateActions(l => InterpreterActions.appendInterpreterError([], l));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalEditorDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalEditorDefaultState,
        [location]: {
          ...evalEditorDefaultState[location],
          isRunning: true,
          output: [
            { ...outputWithRunningAndCodeOutput[0] },
            { ...outputWithRunningAndCodeOutput[1] },
            { type: 'errors', errors: [], consoleLogs: [] },
          ],
        },
      });
    });
  });
});

// Test data for EVAL_TESTCASE_FAILURE and EVAL_TESTCASE_SUCCESS
const outputWithCodeAndRunningOutput: InterpreterOutput[] = [
  { type: 'code', value: 'sample code' },
  { type: 'running', consoleLogs: ['console-log-test'] },
];

const outputWithCodeOutput: CodeOutput[] = [
  { type: 'code', value: 'code 1' },
  { type: 'code', value: 'code 2' },
];

const editorTestcases: Testcase[] = [
  {
    type: TestcaseTypes.public,
    answer: 'abc',
    score: 10,
    program: 'test program',
  },
  {
    type: TestcaseTypes.public,
    answer: 'def',
    score: 20,
    program: 'another program',
  },
];

describe('EVAL_TESTCASE_FAILURE', () => {
  test('sets editorTestcases correctly', () => {
    const value = [errorFromException(new Error('test-value-failure'))];
    const evalFailureDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      editorTestcases,
    });
    const actions = generateActions(l => InterpreterActions.evalTestcaseFailure(value, l, 1));

    actions.forEach(action => {
      const result = WorkspaceReducer(evalFailureDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...evalFailureDefaultState,
        [location]: {
          ...evalFailureDefaultState[location],
          editorTestcases: [
            { ...editorTestcases[0] },
            { ...editorTestcases[1], result: undefined, errors: value },
          ],
        },
      });
    });
  });
});

describe('EVAL_TESTCASE_SUCCESS', () => {
  test('works correctly on RunningOutput and CodeOutput', () => {
    const isRunning = true;
    const value = (outputWithCodeAndRunningOutput[0] as CodeOutput).value;
    const testcaseSuccessDefaultState = generateDefaultWorkspace({
      output: outputWithCodeAndRunningOutput,
      isRunning,
      editorTestcases,
    });

    const actions = generateActions(l => InterpreterActions.evalTestcaseSuccess(value, l, 1));

    actions.forEach(action => {
      const result = WorkspaceReducer(testcaseSuccessDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...testcaseSuccessDefaultState,
        [location]: {
          ...testcaseSuccessDefaultState[location],
          isRunning: false,
          output: outputWithCodeAndRunningOutput,
          editorTestcases: [
            { ...editorTestcases[0] },
            { ...editorTestcases[1], result: value, errors: undefined },
          ],
        },
      });
    });
  });

  test('works correctly on other output', () => {
    const isRunning = true;
    const value = (outputWithCodeAndRunningOutput[0] as CodeOutput).value;
    const testcaseSuccessDefaultState = generateDefaultWorkspace({
      output: outputWithCodeOutput,
      isRunning,
      editorTestcases,
    });

    const actions = generateActions(l => InterpreterActions.evalTestcaseSuccess(value, l, 0));

    actions.forEach(action => {
      const result = WorkspaceReducer(testcaseSuccessDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...testcaseSuccessDefaultState,
        [location]: {
          ...testcaseSuccessDefaultState[location],
          isRunning: false,
          output: outputWithCodeOutput,
          editorTestcases: [
            { ...editorTestcases[0], result: value, errors: undefined },
            { ...editorTestcases[1] },
          ],
        },
      });
    });
  });
});

describe('HANDLE_CONSOLE_LOG', () => {
  test('works correctly with RunningOutput', () => {
    const logString = 'test-log-string';
    const consoleLogDefaultState = generateDefaultWorkspace({ output: outputWithRunningOutput });
    const actions = generateActions(l => InterpreterActions.handleConsoleLog(l, logString));

    actions.forEach(action => {
      const result = WorkspaceReducer(cloneDeep(consoleLogDefaultState), action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;

      expect(result).toEqual({
        ...consoleLogDefaultState,
        [location]: {
          ...consoleLogDefaultState[location],
          output: [
            { ...outputWithRunningOutput[0] },
            {
              ...outputWithRunningOutput[1],
              consoleLogs: outputWithRunningOutput[1].consoleLogs.concat(logString),
            },
          ],
        },
      });
    });
  });

  test('works correctly with other output', () => {
    const logString = 'test-log-string-2';
    const consoleLogDefaultState = generateDefaultWorkspace({
      output: outputWithRunningAndCodeOutput,
    });
    const actions = generateActions(l => InterpreterActions.handleConsoleLog(l, logString));

    actions.forEach(action => {
      const result = WorkspaceReducer(consoleLogDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...consoleLogDefaultState,
        [location]: {
          ...consoleLogDefaultState[location],
          output: outputWithRunningAndCodeOutput.concat({
            type: 'running',
            consoleLogs: [logString],
          }),
        },
      });
    });
  });

  test('works correctly with empty output', () => {
    const logString = 'test-log-string-3';
    const consoleLogDefaultState = generateDefaultWorkspace({ output: [] });

    const actions = generateActions(l => InterpreterActions.handleConsoleLog(l, logString));

    actions.forEach(action => {
      const result = WorkspaceReducer(consoleLogDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...consoleLogDefaultState,
        [location]: {
          ...consoleLogDefaultState[location],
          output: [{ type: 'running', consoleLogs: [logString] }],
        },
      });
    });
  });
});

describe('LOG_OUT', () => {
  test('preserves playground workspace after logout', () => {
    const defaultPlaygroundState = createDefaultWorkspace('playground');
    const newPlayground: PlaygroundWorkspaceState = {
      ...defaultPlaygroundState,
      editorTabs: [
        {
          ...defaultPlaygroundState.editorTabs[0],
          highlightedLines: [
            [1, 2],
            [3, 4],
          ],
        },
      ],
      replValue: 'test repl value here',
      sharedbConnected: false,
    };

    const logoutDefaultState: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      playground: newPlayground,
    };

    const playgroundAction = {
      type: CommonsActions.logOut.type,
      payload: {},
    } as const;

    const result = WorkspaceReducer(logoutDefaultState, playgroundAction);
    expect(result).toEqual({
      ...defaultWorkspaceManager,
      playground: newPlayground,
    });
  });
});

describe('RESET_TESTCASE', () => {
  test('correctly resets the targeted testcase to its default state', () => {
    const resetTestcaseDefaultState = generateDefaultWorkspace({
      editorTestcases,
    });

    const actions = generateActions(l => WorkspaceActions.resetTestcase(l, 1));
    actions.forEach(action => {
      const result = WorkspaceReducer(resetTestcaseDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...resetTestcaseDefaultState,
        [location]: {
          ...resetTestcaseDefaultState[location],
          editorTestcases: [
            { ...editorTestcases[0] },
            { ...editorTestcases[1], result: undefined, errors: undefined },
          ],
        },
      });
    });
  });
});

describe('RESET_WORKSPACE', () => {
  test('works correctly', () => {
    const resetWorkspaceDefaultState: WorkspaceManagerState = generateDefaultWorkspace({});

    const workspaceOptions = {
      editorTabs: [
        {
          highlightedLines: [[1], [10]],
          breakpoints: ['1', '3'],
        },
      ],
      replValue: 'test repl value',
    };

    const actions = generateActions(l =>
      WorkspaceActions.resetWorkspace(l, workspaceOptions as any),
    );

    actions.forEach(action => {
      const result = WorkspaceReducer(resetWorkspaceDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      const newContext = createDefaultWorkspace(location);
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...resetWorkspaceDefaultState,
          [location]: {
            ...defaultWorkspaceManager[location],
            ...newContext,
            ...workspaceOptions,
          },
        }),
      );
    });
  });
});

describe('SEND_REPL_INPUT_TO_OUTPUT', () => {
  test('works correctly and pops replHistory when exceeding MAX_BROWSE_INDEX', () => {
    const replHistory = {
      browseIndex: null,
      records: Array.from(Array(Constants.maxBrowseIndex), (x, index) => index + ''), // Create an array with size MAX_BROWSE_INDEX
    };

    const inputToOutputDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      replHistory,
    });
    const newOutput = 'new-output-test';

    const actions = generateActions(l => WorkspaceActions.sendReplInputToOutput(newOutput, l));

    const newArray = [newOutput].concat(replHistory.records);
    newArray.pop();

    actions.forEach(action => {
      const result = WorkspaceReducer(inputToOutputDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...inputToOutputDefaultState,
        [location]: {
          ...inputToOutputDefaultState[location],
          output: [
            {
              type: 'code',
              workspaceLocation: location,
              value: newOutput,
            },
          ],
          replHistory: {
            ...replHistory,
            records: newArray,
          },
        },
      });
    });
  });

  test('works correctly with empty newOutput value', () => {
    const replHistory = {
      browseIndex: null,
      records: ['record-1', 'record-2'],
    };
    const inputToOutputDefaultState: WorkspaceManagerState = generateDefaultWorkspace({
      replHistory,
    });
    const newOutput = '';

    const actions = generateActions(l => WorkspaceActions.sendReplInputToOutput(newOutput, l));

    actions.forEach(action => {
      const result = WorkspaceReducer(inputToOutputDefaultState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...inputToOutputDefaultState,
        [location]: {
          ...inputToOutputDefaultState[location],
          output: [{ type: 'code', workspaceLocation: location, value: newOutput }],
          replHistory,
        },
      });
    });
  });
});

describe('SET_EDITOR_SESSION_ID', () => {
  test('sets editorSessionId correctly', () => {
    const editorSessionId = 'test_editor_session_id';
    const actions = generateActions(l => setEditorSessionId(l, editorSessionId));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          editorSessionId,
        },
      });
    });
  });
});

describe('SET_SHAREDB_CONNECTED', () => {
  test('sets sharedbConnected correctly', () => {
    const connected = true;
    const actions = generateActions(l => setSharedbConnected(l, connected));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          sharedbConnected: connected,
        },
      });
    });
  });
});

describe('UPDATE_CURRENT_ASSESSMENT_ID', () => {
  test('sets currentAssessment and currentQuestion correctly', () => {
    const assessmentId = 3;
    const questionId = 7;
    const assessmentAction = {
      type: WorkspaceActions.updateCurrentAssessmentId.type,
      payload: { assessmentId, questionId },
    } as const;

    const result = WorkspaceReducer(defaultWorkspaceManager, assessmentAction);
    expect(result).toEqual({
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        currentAssessment: assessmentId,
        currentQuestion: questionId,
      },
    });
  });
});

describe('UPDATE_CURRENT_SUBMISSION_ID', () => {
  test('sets currentSubmission and currentQuestion correctly', () => {
    const submissionId = 5;
    const questionId = 8;
    const assessmentAction = {
      type: WorkspaceActions.updateCurrentSubmissionId.type,
      payload: { submissionId, questionId },
    } as const;

    const result = WorkspaceReducer(defaultWorkspaceManager, assessmentAction);
    expect(result).toEqual({
      ...defaultWorkspaceManager,
      grading: {
        ...defaultWorkspaceManager.grading,
        currentSubmission: submissionId,
        currentQuestion: questionId,
      },
    });
  });
});

describe('SET_FOLDER_MODE', () => {
  test('sets isFolderModeEnabled correctly', () => {
    const isFolderModeEnabled = true;
    const actions = generateActions(l => WorkspaceActions.setFolderMode(l, isFolderModeEnabled));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          isFolderModeEnabled,
        },
      });
    });
  });
});

describe('UPDATE_ACTIVE_EDITOR_TAB_INDEX', () => {
  const editorTabs: EditorTabState[] = [
    {
      value: 'Hello World!',
      highlightedLines: [],
      breakpoints: [],
    },
    {
      value: 'Goodbye World!',
      highlightedLines: [],
      breakpoints: [],
    },
  ];

  test('throws an error if the active editor tab index is negative', () => {
    const activeEditorTabIndex = -1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.updateActiveEditorTabIndex(l, activeEditorTabIndex),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Active editor tab index must be non-negative!');
    });
  });

  test('sets the active editor tab index if it is within bounds', () => {
    const activeEditorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.updateActiveEditorTabIndex(l, activeEditorTabIndex),
    );

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex,
            editorTabs,
          },
        }),
      );
    });
  });

  test('throws an error if the active editor tab index is non-negative but does not have a corresponding editor tab', () => {
    const activeEditorTabIndex = 2;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.updateActiveEditorTabIndex(l, activeEditorTabIndex),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Active editor tab index must have a corresponding editor tab!');
    });
  });
});

describe('UPDATE_EDITOR_VALUE', () => {
  const zerothEditorTab: EditorTabState = {
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];
  const newEditorValue = 'The quick brown fox jumps over the lazy dog.';

  test('throws an error if the editor tab index is negative', () => {
    const editorTabIndex = -1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.updateEditorValue(l, editorTabIndex, newEditorValue),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must be non-negative!');
    });
  });

  test('throws an error if the editor tab index is non-negative but does not have a corresponding editor tab', () => {
    const editorTabIndex = 2;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.updateEditorValue(l, editorTabIndex, newEditorValue),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must have a corresponding editor tab!');
    });
  });

  test('updates the value of the specified editor tab if the editor tab index is valid', () => {
    const editorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.updateEditorValue(l, editorTabIndex, newEditorValue),
    );

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceState,
        [location]: {
          ...defaultWorkspaceState[location],
          editorTabs: [zerothEditorTab, { ...firstEditorTab, value: newEditorValue }],
        },
      });
    });
  });
});

describe('UPDATE_EDITOR_BREAKPOINTS', () => {
  const zerothEditorTab: EditorTabState = {
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];
  const newBreakpoints = [null, null, 'ace_breakpoint', null, 'ace_breakpoint'] as string[];

  test('throws an error if the editor tab index is negative', () => {
    const editorTabIndex = -1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.setEditorBreakpoint(l, editorTabIndex, newBreakpoints),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must be non-negative!');
    });
  });

  test('throws an error if the editor tab index is non-negative but does not have a corresponding editor tab', () => {
    const editorTabIndex = 2;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.setEditorBreakpoint(l, editorTabIndex, newBreakpoints),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must have a corresponding editor tab!');
    });
  });

  test('updates the breakpoints of the specified editor tab if the editor tab index is valid', () => {
    const editorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.setEditorBreakpoint(l, editorTabIndex, newBreakpoints),
    );

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceState,
        [location]: {
          ...defaultWorkspaceState[location],
          editorTabs: [zerothEditorTab, { ...firstEditorTab, breakpoints: newBreakpoints }],
        },
      });
    });
  });
});

describe('UPDATE_EDITOR_HIGHLIGHTED_LINES', () => {
  const zerothEditorTab: EditorTabState = {
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];
  const newHighlightedLines: HighlightedLines[] = [
    [1, 3],
    [6, 9],
  ];

  test('throws an error if the editor tab index is negative', () => {
    const editorTabIndex = -1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.setEditorHighlightedLines(l, editorTabIndex, newHighlightedLines),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must be non-negative!');
    });
  });

  test('throws an error if the editor tab index is non-negative but does not have a corresponding editor tab', () => {
    const editorTabIndex = 2;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.setEditorHighlightedLines(l, editorTabIndex, newHighlightedLines),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must have a corresponding editor tab!');
    });
  });

  test('updates the highlighted lines of the specified editor tab if the editor tab index is valid', () => {
    const editorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.setEditorHighlightedLines(l, editorTabIndex, newHighlightedLines),
    );

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceState,
        [location]: {
          ...defaultWorkspaceState[location],
          editorTabs: [
            zerothEditorTab,
            { ...firstEditorTab, highlightedLines: newHighlightedLines },
          ],
        },
      });
    });
  });
});

describe('MOVE_CURSOR', () => {
  const zerothEditorTab: EditorTabState = {
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];
  const newCursorPosition: Position = {
    row: 2,
    column: 5,
  };

  test('throws an error if the editor tab index is negative', () => {
    const editorTabIndex = -1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.moveCursor(l, editorTabIndex, newCursorPosition),
    );

    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must be non-negative!');
    });
  });

  test('throws an error if the editor tab index is non-negative but does not have a corresponding editor tab', () => {
    const editorTabIndex = 2;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.moveCursor(l, editorTabIndex, newCursorPosition),
    );
    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must have a corresponding editor tab!');
    });
  });

  test('updates the cursor position of the specified editor tab if the editor tab index is valid', () => {
    const editorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.moveCursor(l, editorTabIndex, newCursorPosition),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceState,
        [location]: {
          ...defaultWorkspaceState[location],
          editorTabs: [zerothEditorTab, { ...firstEditorTab, newCursorPosition }],
        },
      });
    });
  });
});

describe('ADD_EDITOR_TAB', () => {
  const zerothEditorTab: EditorTabState = {
    filePath: '/helloworld.js',
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    filePath: '/goodbyeworld.js',
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];

  test('adds a new editor tab to the back & sets it as the active editor tab', () => {
    const filePath = '/playground/interpreter.js';
    const editorValue = 'The quick brown fox jumped over the lazy pomeranian.';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.addEditorTab(l, filePath, editorValue));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceState[location],
            activeEditorTabIndex: 2,
            editorTabs: [
              zerothEditorTab,
              firstEditorTab,
              { filePath, value: editorValue, highlightedLines: [], breakpoints: [] },
            ],
          },
        }),
      );
    });
  });

  test('sets the active editor tab index if the file is already open as an editor tab', () => {
    const filePath = '/goodbyeworld.js';
    const editorValue = 'The quick brown fox jumped over the lazy pomeranian.';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.addEditorTab(l, filePath, editorValue));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceState[location],
            activeEditorTabIndex: 1,
          },
        }),
      );
    });
  });
});

describe('REMOVE_EDITOR_TAB', () => {
  const zerothEditorTab: EditorTabState = {
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];

  test('throws an error if the editor tab index is negative', () => {
    const editorTabIndex = -1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must be non-negative!');
    });
  });

  test('throws an error if the editor tab index is non-negative but does not have a corresponding editor tab', () => {
    const editorTabIndex = 2;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const resultThunk = () => WorkspaceReducer(defaultWorkspaceState, action);
      expect(resultThunk).toThrow('Editor tab index must have a corresponding editor tab!');
    });
  });

  test('removes the editor tab & sets the active editor tab index to null if there is only one editor tab', () => {
    const editorTabIndex = 0;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs: [zerothEditorTab],
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: null,
            editorTabs: [],
          },
        }),
      );
    });
  });

  test('removes the editor tab & leaves the active editor tab index unchanged if it is not the removed editor tab and has a smaller index', () => {
    const editorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [zerothEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tab & decrements the active editor tab index by 1 if it is not the removed editor tab and has a larger index', () => {
    const editorTabIndex = 0;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 1,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [firstEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tab & sets the active editor tab index to 0 if the removed editor tab index is 0 if the removed tab is the active tab', () => {
    const editorTabIndex = 0;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [firstEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tab & sets the active editor tab index to 1 lower than the removed editor tab index if the removed editor tab index is not 0 if the removed tab is the active tab', () => {
    const editorTabIndex = 1;
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 1,
      editorTabs,
    });

    const actions = generateActions(l => WorkspaceActions.removeEditorTab(l, editorTabIndex));
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [zerothEditorTab],
          },
        }),
      );
    });
  });
});

describe('REMOVE_EDITOR_TAB_FOR_FILE', () => {
  const zerothEditorTab: EditorTabState = {
    filePath: '/a.js',
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    filePath: '/b.js',
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];

  test('does nothing if there are no editor tabs that correspond to the removed file path', () => {
    const removedFilePath = '/c.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabForFile(l, removedFilePath),
    );

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(JSON.stringify(defaultWorkspaceState));
    });
  });

  test('removes the editor tab corresponding to the removed file path & sets the active editor tab index to null if there is only one editor tab', () => {
    const removedFilePath = '/a.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs: [zerothEditorTab],
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabForFile(l, removedFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: null,
            editorTabs: [],
          },
        }),
      );
    });
  });

  test('removes the editor tab corresponding to the removed file path & leaves the active editor tab index unchanged if it is not the removed editor tab and has a smaller index', () => {
    const removedFilePath = '/b.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabForFile(l, removedFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [zerothEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tab corresponding to the removed file path & decrements the active editor tab index by 1 if it is not the removed editor tab and has a larger index', () => {
    const removedFilePath = '/a.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 1,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabForFile(l, removedFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [firstEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tab corresponding to the removed file path & sets the active editor tab index to 0 if the removed editor tab index is 0 if the removed tab is the active tab', () => {
    const removedFilePath = '/a.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabForFile(l, removedFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [firstEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tab corresponding to the removed file path & sets the active editor tab index to 1 lower than the removed editor tab index if the removed editor tab index is not 0 if the removed tab is the active tab', () => {
    const removedFilePath = '/b.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 1,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabForFile(l, removedFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [zerothEditorTab],
          },
        }),
      );
    });
  });
});

describe('REMOVE_EDITOR_TABS_FOR_DIRECTORY', () => {
  const zerothEditorTab: EditorTabState = {
    filePath: '/dir1/dir3/a.js',
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    filePath: '/dir1/dir2/a.js',
    value: 'Hello World Again!',
    highlightedLines: [],
    breakpoints: [],
  };
  const secondEditorTab: EditorTabState = {
    filePath: '/dir1/b.js',
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const thirdEditorTab: EditorTabState = {
    filePath: '/dir1/dir2/b.js',
    value: 'Goodbye World Again!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [
    zerothEditorTab,
    firstEditorTab,
    secondEditorTab,
    thirdEditorTab,
  ];

  test('does nothing if there are no editor tabs that correspond to the removed directory path', () => {
    const removedDirectoryPath = '/dir3';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(JSON.stringify(defaultWorkspaceState));
    });
  });

  test('removes the editor tabs corresponding to the removed directory path & sets the active editor tab index to null if there are none left', () => {
    const removedDirectoryPath = '/dir1';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: null,
            editorTabs: [],
          },
        }),
      );
    });
  });

  test('removes the editor tabs corresponding to the removed directory path & leaves the active editor tab index unchanged if it is not one of the removed editor tabs and has a smaller index', () => {
    const removedDirectoryPath = '/dir1/dir2';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [zerothEditorTab, secondEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tabs corresponding to the removed directory path & decrements the active editor tab index if it is not one of the removed editor tabs and has a larger index', () => {
    const removedDirectoryPath = '/dir1/dir2';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 2,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 1,
            editorTabs: [zerothEditorTab, secondEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tabs corresponding to the removed directory path & sets the active editor tab index to 0 if one of the removed editor tab indices is 0 and is the active tab', () => {
    const removedDirectoryPath = '/dir1/dir3';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 1,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [firstEditorTab, secondEditorTab, thirdEditorTab],
          },
        }),
      );
    });
  });

  test('removes the editor tabs corresponding to the removed directory path & sets the active editor tab index to 1 lower than the removed editor tab index if the removed editor tab index is not 0 and is the active tab', () => {
    const removedDirectoryPath = '/dir1/dir2';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 1,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [zerothEditorTab, secondEditorTab],
          },
        }),
      );
    });
  });

  test('removes editor tabs whose filePath is missing a leading slash, given a removed directory path that has one', () => {
    // Share links have historically encoded file paths without a leading slash (e.g.
    // `playground/program.py` instead of `/playground/program.py`). Restoring such a tab
    // from a previous session should still be recognized as being under the removed
    // directory, rather than silently surviving the removal.
    const unprefixedEditorTab: EditorTabState = {
      filePath: 'dir1/dir2/c.js',
      value: 'Stale content from a previous session',
      highlightedLines: [],
      breakpoints: [],
    };
    const removedDirectoryPath = '/dir1/dir2';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs: [unprefixedEditorTab, secondEditorTab],
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            activeEditorTabIndex: 0,
            editorTabs: [secondEditorTab],
          },
        }),
      );
    });
  });

  test('does not remove editor tabs in a sibling directory that merely shares the same string prefix', () => {
    // `/dir1/dir20` is not inside `/dir1/dir2` - a plain string-prefix check would wrongly
    // treat it as such and remove its tabs too.
    const siblingEditorTab: EditorTabState = {
      filePath: '/dir1/dir20/c.js',
      value: 'Sibling directory content',
      highlightedLines: [],
      breakpoints: [],
    };
    const removedDirectoryPath = '/dir1/dir2';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs: [siblingEditorTab],
    });

    const actions = generateActions(l =>
      WorkspaceActions.removeEditorTabsForDirectory(l, removedDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(JSON.stringify(defaultWorkspaceState));
    });
  });
});

describe('RENAME_EDITOR_TAB_FOR_FILE', () => {
  const zerothEditorTab: EditorTabState = {
    filePath: '/a.js',
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    filePath: '/b.js',
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab];

  test('does nothing if there are no editor tabs that correspond to the old file path', () => {
    const oldFilePath = '/c.js';
    const newFilePath = '/d.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.renameEditorTabForFile(l, oldFilePath, newFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(JSON.stringify(defaultWorkspaceState));
    });
  });

  test('renames the file path of the editor tab corresponding to the old file path to the new file path', () => {
    const oldFilePath = '/b.js';
    const newFilePath = '/d.js';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      activeEditorTabIndex: 0,
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.renameEditorTabForFile(l, oldFilePath, newFilePath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            editorTabs: [zerothEditorTab, { ...firstEditorTab, filePath: newFilePath }],
          },
        }),
      );
    });
  });
});

describe('RENAME_EDITOR_TABS_FOR_DIRECTORY', () => {
  const zerothEditorTab: EditorTabState = {
    filePath: '/dir1/a.js',
    value: 'Hello World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const firstEditorTab: EditorTabState = {
    filePath: '/dir2/b.js',
    value: 'Goodbye World!',
    highlightedLines: [],
    breakpoints: [],
  };
  const secondEditorTab: EditorTabState = {
    value: 'The quick brown fox jumped over the lazy pomeranian.',
    highlightedLines: [],
    breakpoints: [],
  };
  const editorTabs: EditorTabState[] = [zerothEditorTab, firstEditorTab, secondEditorTab];

  test('does nothing if there are no editor tabs that correspond to the old directory path', () => {
    const oldDirectoryPath = '/dir3';
    const newDirectoryPath = '/dir4';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.renameEditorTabsForDirectory(l, oldDirectoryPath, newDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(JSON.stringify(defaultWorkspaceState));
    });
  });

  test('renames the file path of editor tabs that start with the old directory path by replacing with the new directory path', () => {
    const oldDirectoryPath = '/dir2';
    const newDirectoryPath = '/dir4';
    const defaultWorkspaceState: WorkspaceManagerState = generateDefaultWorkspace({
      editorTabs,
    });

    const actions = generateActions(l =>
      WorkspaceActions.renameEditorTabsForDirectory(l, oldDirectoryPath, newDirectoryPath),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceState, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      // Note: we stringify because context contains functions which cause
      // the two to compare unequal; stringifying strips functions
      expect(JSON.stringify(result)).toEqual(
        JSON.stringify({
          ...defaultWorkspaceState,
          [location]: {
            ...defaultWorkspaceManager[location],
            editorTabs: [
              zerothEditorTab,
              {
                ...firstEditorTab,
                filePath: firstEditorTab.filePath?.replace(oldDirectoryPath, newDirectoryPath),
              },
              secondEditorTab,
            ],
          },
        }),
      );
    });
  });
});

describe('UPDATE_HAS_UNSAVED_CHANGES', () => {
  test('sets hasUnsavedChanges correctly', () => {
    const hasUnsavedChanges = true;
    const actions = generateActions(l =>
      WorkspaceActions.updateHasUnsavedChanges(l, hasUnsavedChanges),
    );
    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          hasUnsavedChanges: true,
        },
      });
    });
  });
});

describe('UPDATE_REPL_VALUE', () => {
  test('sets replValue correctly', () => {
    const newReplValue = 'test new repl value';
    const actions = generateActions(l => WorkspaceActions.updateReplValue(newReplValue, l));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;
      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          replValue: newReplValue,
        },
      });
    });
  });
});

// Version History Reducer Tests

describe('FETCH_VERSION_HISTORY', () => {
  test('sets isLoading to true when fetching version history', () => {
    const actions = generateActions(l => WorkspaceActions.fetchVersionHistory(l));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;

      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          versionHistory: {
            ...defaultWorkspaceManager[location].versionHistory,
            isLoading: true,
          },
        },
      });
    });
  });
});

describe('RECEIVE_VERSION_HISTORY', () => {
  test('updates versions and sets isLoading to false', () => {
    const versions = [
      {
        id: 'v1',
        code: 'const x = 1;',
        timestamp: 1234567890,
        name: 'Version 1',
      },
      {
        id: 'v2',
        code: 'const x = 2;',
        timestamp: 1234567900,
      },
    ];

    const actions = generateActions(l => WorkspaceActions.receiveVersionHistory(l, versions));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;

      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          versionHistory: {
            ...defaultWorkspaceManager[location].versionHistory,
            versions,
            isLoading: false,
          },
        },
      });
    });
  });

  test('handles empty versions array', () => {
    const versions: any[] = [];
    const actions = generateActions(l => WorkspaceActions.receiveVersionHistory(l, versions));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;

      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          versionHistory: {
            ...defaultWorkspaceManager[location].versionHistory,
            versions: [],
            isLoading: false,
          },
        },
      });
    });
  });
});

describe('RESTORE_VERSION', () => {
  test('restores version code to active editor tab', () => {
    const versionId = 'v1';
    const versionCode = 'const restored = true;';

    // Create a state with version history
    const stateWithVersions: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        activeEditorTabIndex: 0,
        editorTabs: [
          {
            value: 'const old = false;',
            highlightedLines: [],
            breakpoints: [],
          },
        ],
        versionHistory: {
          versions: [
            {
              id: versionId,
              timestamp: 1234567890,
              name: 'Test Version',
            },
          ],
          selectedVersion: null,
          selectedVersionCode: null,
          isLoadingCode: false,
          isLoading: false,
          isHistoryPanelOpen: false,
          isAutoSaving: false,
        },
      },
    };

    const action = WorkspaceActions.restoreVersion(
      'assessment',
      versionId,
      'Test Version',
      1234567890,
      versionCode,
    );
    const result = WorkspaceReducer(stateWithVersions, action);

    expect(result.assessment.editorTabs[0].value).toEqual(versionCode);
  });

  test('does not restore if no active editor tab', () => {
    const versionId = 'v1';
    const versionCode = 'const restored = true;';

    const stateWithNoActiveTab: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        activeEditorTabIndex: null,
      },
    };

    const action = WorkspaceActions.restoreVersion(
      'assessment',
      versionId,
      undefined,
      1234567890,
      versionCode,
    );
    const result = WorkspaceReducer(stateWithNoActiveTab, action);

    // State should remain unchanged - no active tab to restore to
    expect(result.assessment.activeEditorTabIndex).toBeNull();
  });
});

describe('TOGGLE_HISTORY_PANEL', () => {
  test('toggles isHistoryPanelOpen from false to true', () => {
    const actions = generateActions(l => WorkspaceActions.toggleHistoryPanel(l));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const location: WorkspaceLocation = action.payload.workspaceLocation;

      expect(result).toEqual({
        ...defaultWorkspaceManager,
        [location]: {
          ...defaultWorkspaceManager[location],
          versionHistory: {
            ...defaultWorkspaceManager[location].versionHistory,
            isHistoryPanelOpen: true,
          },
        },
      });
    });
  });

  test('toggles isHistoryPanelOpen from true to false', () => {
    const stateWithPanelOpen: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        versionHistory: {
          ...defaultWorkspaceManager.assessment.versionHistory,
          isHistoryPanelOpen: true,
        },
      },
    };

    const action = WorkspaceActions.toggleHistoryPanel('assessment');
    const result = WorkspaceReducer(stateWithPanelOpen, action);

    expect(result.assessment.versionHistory.isHistoryPanelOpen).toBe(false);
  });
});

describe('NAME_VERSION', () => {
  test('updates version name correctly', () => {
    const versionId = 'v1';
    const newName = 'Final Version';

    const stateWithVersions: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        versionHistory: {
          versions: [
            {
              id: versionId,
              timestamp: 1234567890,
            },
            {
              id: 'v2',
              timestamp: 1234567900,
            },
          ],
          selectedVersion: null,
          selectedVersionCode: null,
          isLoadingCode: false,
          isLoading: false,
          isHistoryPanelOpen: false,
          isAutoSaving: false,
        },
      },
    };

    const action = WorkspaceActions.nameVersion('assessment', versionId, newName);
    const result = WorkspaceReducer(stateWithVersions, action);

    const updatedVersion = result.assessment.versionHistory.versions.find(v => v.id === versionId);
    expect(updatedVersion?.name).toEqual(newName);

    // Other versions should remain unchanged
    const otherVersion = result.assessment.versionHistory.versions.find(v => v.id === 'v2');
    expect(otherVersion?.name).toBeUndefined();
  });

  test('does not update if version not found', () => {
    const versionId = 'non-existent';
    const newName = 'Should Not Apply';

    const stateWithVersions: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        versionHistory: {
          versions: [
            {
              id: 'v1',
              timestamp: 1234567890,
            },
          ],
          selectedVersion: null,
          selectedVersionCode: null,
          isLoadingCode: false,
          isLoading: false,
          isHistoryPanelOpen: false,
          isAutoSaving: false,
        },
      },
    };

    const action = WorkspaceActions.nameVersion('assessment', versionId, newName);
    const result = WorkspaceReducer(stateWithVersions, action);

    // Version should not have the new name
    const version = result.assessment.versionHistory.versions.find(v => v.id === 'v1');
    expect(version?.name).toBeUndefined();
  });

  test('can clear version name by setting it to empty string', () => {
    const versionId = 'v1';
    const newName = '';

    const stateWithVersions: WorkspaceManagerState = {
      ...defaultWorkspaceManager,
      assessment: {
        ...defaultWorkspaceManager.assessment,
        versionHistory: {
          versions: [
            {
              id: versionId,
              timestamp: 1234567890,
              name: 'Old Name',
            },
          ],
          selectedVersion: null,
          selectedVersionCode: null,
          isLoadingCode: false,
          isLoading: false,
          isHistoryPanelOpen: false,
          isAutoSaving: false,
        },
      },
    };

    const action = WorkspaceActions.nameVersion('assessment', versionId, newName);
    const result = WorkspaceReducer(stateWithVersions, action);

    const updatedVersion = result.assessment.versionHistory.versions.find(v => v.id === versionId);
    expect(updatedVersion?.name).toEqual('');
  });
});

describe('UPDATE_SAVE_STATUS', () => {
  test('sets saveStatus to saving on workspace', () => {
    const actions = generateActions(l => WorkspaceActions.updateSaveStatus(l, 'saving'));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const workspaceLocation = action.payload.workspaceLocation;
      expect(result[workspaceLocation].saveStatus).toEqual('saving');
    });
  });

  test('sets saveStatus to saved on workspace', () => {
    const actions = generateActions(l => WorkspaceActions.updateSaveStatus(l, 'saved'));

    actions.forEach(action => {
      const result = WorkspaceReducer(defaultWorkspaceManager, action);
      const workspaceLocation = action.payload.workspaceLocation;
      expect(result[workspaceLocation].saveStatus).toEqual('saved');
    });
  });

  test('sets saveStatus to saveFailed on workspace', () => {
    const action = WorkspaceActions.updateSaveStatus('assessment', 'saveFailed');
    const result = WorkspaceReducer(defaultWorkspaceManager, action);
    expect(result.assessment.saveStatus).toEqual('saveFailed');
  });
});

// TODO: Add toggleusingcse
