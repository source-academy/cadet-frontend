import type { IConduit } from '@sourceacademy/conductor/conduit';
import { RunnerStatus } from '@sourceacademy/conductor/types';
import type { IEvaluatorDefinition } from '@sourceacademy/language-directory/dist/types';
import { channel, eventChannel, type SagaIterator, type Task } from 'redux-saga';
import { call, cancel, cancelled, fork, put, race, select, spawn, take } from 'redux-saga/effects';

import type { BrowserHostPlugin } from '../../../../features/conductor/BrowserHostPlugin';
import LanguageDirectoryActions from '../../../../features/directory/LanguageDirectoryActions';
import { tabBehaviour } from '../../../../features/directory/toolTabs';
import { type OverallState } from '../../../application/ApplicationTypes';
import { getBreakpointLineNumbers } from '../../../editor/breakpoints';
import { ErrorSeverity, ErrorType, type InterpreterError } from '../../../errors/InterpreterError';
import { visitSideContent } from '../../../sideContent/SideContentActions';
import { getTabId } from '../../../sideContent/SideContentHelper';
import sideContentManager from '../../../sideContent/SideContentManager';
import { type SideContentTabId, SideContentType } from '../../../sideContent/SideContentTypes';
import { actions } from '../../../utils/ActionsHelper';
import { closeDialog, showSimplePromptDialog } from '../../../utils/DialogHelper';
import WorkspaceActions from '../../../workspace/WorkspaceActions';
import type { WorkspaceLocation } from '../../../workspace/WorkspaceTypes';
import {
  getPreparedConductorSaga,
  preloadConductorEvaluatorSaga,
} from '../../helpers/conductorEvaluatorCache';
import { getEvaluatorDefinitionSaga } from '../../LanguageDirectorySaga';
import { selectWorkspace } from '../../SafeEffects';

const OUTPUT_DRAIN_TIMEOUT_MS = 5_000;
const OUTPUT_DRAIN_POLL_INTERVAL_MS = 5;
const HELD_MESSAGE_QUIET_POLLS = 2;
const SESSION_OUTPUT_FLUSH_DELAY_MS = 50;
const EVALUATOR_INITIALIZATION_TIMEOUT_MS = 5_000;

/**
 * `lineOffset` is the number of prepend lines concatenated onto the entrypoint before it was sent
 * to the evaluator (see evalEditorSaga's Conductor branch, which joins `${prepend}\n` onto the
 * entrypoint, and evalCodeConductorSaga's own `preludeLineOffset`, which shifts breakpointLines the
 * other way for the same reason) - without subtracting it back out here, an error at the student's
 * own line 1 would be reported as `prepend line count + 1` (source-academy/frontend#4244).
 *
 * A Worker's postMessage clones a thrown EvaluatorError via the structured clone algorithm, which
 * drops its prototype chain (EvaluatorError's `name` isn't a recognised built-in Error subtype, so
 * the clone lands on plain `Error.prototype`) but keeps custom own properties like
 * `line`/`column`/`rawMessage` intact - so this checks shape rather than `instanceof
 * EvaluatorError`.
 */
function toConductorInterpreterError(error: unknown, lineOffset: number = 0): InterpreterError {
  if (
    typeof error === 'object' &&
    error !== null &&
    'line' in error &&
    typeof (error as { line: unknown }).line === 'number'
  ) {
    const evaluatorError = error as {
      line: number;
      column?: number;
      rawMessage?: string;
      message?: unknown;
    };
    const line = Math.max(1, evaluatorError.line - lineOffset);
    const column = evaluatorError.column ?? 0;
    const explanation =
      typeof evaluatorError.rawMessage === 'string'
        ? evaluatorError.rawMessage
        : String(evaluatorError.message);
    return {
      type: ErrorType.RUNTIME,
      severity: ErrorSeverity.ERROR,
      location: {
        start: { line, column },
        end: { line, column },
      },
      explain: () => explanation,
      elaborate: () => '',
    };
  }
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message)
      : String(error);
  return {
    type: ErrorType.RUNTIME,
    severity: ErrorSeverity.ERROR,
    location: {
      start: {
        line: 0,
        column: 0,
      },
      end: {
        line: 0,
        column: 0,
      },
    },
    explain: () => message,
    elaborate: () => '',
  };
}

/**
 * Shared, mutable count of sendOutput/sendResult/sendError messages actually received so far in
 * the current run — incremented by handleStdout/handleResults/handleErrors as each one arrives,
 * and compared by handleStatuses against a terminal status's own sentCount (see IStatusMessage)
 * to wait for genuine delivery instead of guessing with a fixed delay.
 */
type ReceivedCount = { count: number };

/**
 * Mutable box holding the prepend line-offset (see toConductorInterpreterError's doc comment) to apply
 * to errors from whichever chunk a session is currently evaluating. It's mutable, not a value
 * baked into handleErrors at spawn time, because a single session's handleErrors task outlives
 * every chunk sent to it (see ReplSession's own doc comment): the offset applies to the initial
 * entrypoint chunk (which had prepend concatenated onto it), but must be reset to 0 before any
 * later REPL chunk is sent to that same session, since sendChunk sends raw REPL input with no
 * prepend concatenation at all.
 */
type LineOffsetRef = { current: number };

/**
 * Results and errors a session has received but not yet shown. Each arrives on its own
 * MessagePort, so it can overtake output the program printed before it
 * (source-academy/frontend#3746). It is held until that output is in: when handleStatuses' count
 * says the chunk's messages have all arrived, or, if the chunk still has pending work (e.g.
 * set_timeout) and so no status yet, once no message has arrived for a few poll intervals.
 * They are dropped once the session's run is interrupted or superseded: a new Run clears the REPL
 * before the old session is torn down, and must not receive that session's output.
 */
type HeldMessages = {
  queue: Array<{ result: unknown } | { error: unknown; lineOffset: number }>;
  showing: boolean;
  generation: number;
  interrupted: boolean;
};

/** Shows the held results and errors, in the order they arrived. */
function* showHeldMessages(held: HeldMessages, workspaceLocation: WorkspaceLocation): SagaIterator {
  if (held.showing) {
    return;
  }
  held.showing = true;
  try {
    while (held.queue.length > 0) {
      if (held.interrupted || runGenerations.get(workspaceLocation) !== held.generation) {
        held.queue.length = 0;
        return;
      }
      const message = held.queue.shift()!;
      if ('error' in message) {
        yield* surfaceConductorError(message.error, workspaceLocation, false, message.lineOffset);
      } else {
        yield put(actions.appendInterpreterResult(message.result, workspaceLocation));
      }
    }
  } finally {
    held.showing = false;
  }
}

function* showHeldMessagesWhenQuiet(
  held: HeldMessages,
  workspaceLocation: WorkspaceLocation,
  receivedCount: ReceivedCount,
): SagaIterator {
  let seen = receivedCount.count;
  for (let quietPolls = 0; quietPolls < HELD_MESSAGE_QUIET_POLLS;) {
    yield call(() => new Promise(resolve => setTimeout(resolve, OUTPUT_DRAIN_POLL_INTERVAL_MS)));
    if (receivedCount.count === seen) {
      quietPolls++;
    } else {
      seen = receivedCount.count;
      quietPolls = 0;
    }
  }
  yield* showHeldMessages(held, workspaceLocation);
}

/** Drops the held messages once this workspace's run is interrupted (Stop, or a new Run, which
 * interrupts before it clears the REPL). */
function* dropHeldMessagesOnInterrupt(
  held: HeldMessages,
  workspaceLocation: WorkspaceLocation,
): SagaIterator {
  yield take(
    (action: any) =>
      action.type === actions.beginInterruptExecution.type &&
      action.payload?.workspaceLocation === workspaceLocation,
  );
  held.interrupted = true;
  held.queue.length = 0;
}

/** Reported by handleStatuses (via a session's chunkSettledChan) each time a chunk finishes:
 * `terminal: false` for an ordinary chunk boundary (RunnerStatus.EVAL_READY - the evaluator is
 * alive and waiting for the next chunk), `terminal: true` when the session is actually over
 * (STOPPED/ERROR, or the caller was interrupted while waiting - see waitForChunkSettled). */
type ChunkSettled = { terminal: boolean };

function* handleStdout(
  hostPlugin: BrowserHostPlugin,
  workspaceLocation: WorkspaceLocation,
  receivedCount: ReceivedCount,
): SagaIterator {
  const outputChan = eventChannel(emitter => {
    hostPlugin.receiveOutput = emitter;
    return () => {
      if (hostPlugin.receiveOutput === emitter) {
        delete hostPlugin.receiveOutput;
      }
    };
  });
  try {
    while (true) {
      const { output, interrupted } = yield race({
        output: take(outputChan),
        interrupted: take(actions.beginInterruptExecution.type),
      });
      if (interrupted) {
        // Stop is a hard Worker.terminate(), not a cooperative signal the runner checks - so a
        // fast-but-large output burst (e.g. a module's per-sample loop calling print() tens of
        // thousands of times) can already be fully buffered and about to flood this channel by
        // the time Stop is clicked. Once interrupted, stop rendering: the runner is already gone,
        // so draining and dispatching every remaining queued message would just make the REPL
        // look like the program kept running long after Stop was pressed.
        outputChan.close();
        break;
      }
      receivedCount.count++;
      yield put(actions.handleConsoleLog(workspaceLocation, output));
    }
  } finally {
    if (yield cancelled()) {
      outputChan.close();
    }
  }
}

/**
 * Listens for the runner requesting standard-input (e.g. Python's `input(...)`), shows a
 * blocking popup asking the user for a string, and sends the answer back via `hostPlugin.sendInput`.
 * Runs for the lifetime of the evaluation so a program may call `input()` any number of times.
 */
function* handleInputRequest(
  hostPlugin: BrowserHostPlugin,
  workspaceLocation: WorkspaceLocation,
): SagaIterator {
  const inputRequestChan = eventChannel<string>(emitter => {
    hostPlugin.receiveInputRequest = emitter;
    return () => {
      if (hostPlugin.receiveInputRequest === emitter) {
        delete hostPlugin.receiveInputRequest;
      }
    };
  });
  try {
    while (true) {
      const prompt: string = yield take(inputRequestChan);
      yield put(actions.setIsWaitingForInput(true, workspaceLocation));
      try {
        const response: { buttonResponse: boolean; value: string } = yield call(
          showSimplePromptDialog,
          {
            title: 'Program is requesting input',
            contents: prompt || undefined,
            positiveLabel: 'Submit',
          },
        );
        hostPlugin.sendInput(response.buttonResponse ? response.value : '');
      } catch {
        // showSimplePromptDialog's underlying promise rejects if the dialog is dismissed via its
        // onClose path (e.g. clicking outside) rather than a button response. Without this catch,
        // that rejection would escape the while(true) loop and kill this saga permanently, leaving
        // the runner blocked forever with no way to answer any future input() call either.
        hostPlugin.sendInput('');
      } finally {
        yield put(actions.setIsWaitingForInput(false, workspaceLocation));
      }
    }
  } finally {
    if (yield cancelled()) {
      inputRequestChan.close();
      closeDialog();
    }
  }
}

function* handleResults(
  hostPlugin: BrowserHostPlugin,
  workspaceLocation: WorkspaceLocation,
  receivedCount: ReceivedCount,
  held: HeldMessages,
): SagaIterator {
  const resultChan = eventChannel(emitter => {
    const onReceiveResult = (result: any) => emitter({ value: result });
    hostPlugin.receiveResult = onReceiveResult;
    return () => {
      if (hostPlugin.receiveResult === onReceiveResult) {
        delete hostPlugin.receiveResult;
      }
    };
  });
  try {
    while (true) {
      const { value: result } = yield take(resultChan);
      receivedCount.count++;
      if (result !== undefined) {
        held.queue.push({ result });
        yield fork(showHeldMessagesWhenQuiet, held, workspaceLocation, receivedCount);
      }
      // Completion is signalled by a genuine terminal STATUS (handleStatuses), not by RESULT:
      // an evaluator may still have pending async work after sending its result (e.g. Python's
      // set_timeout — see BasicEvaluator's beginPendingWork/endPendingWork), so treating RESULT
      // itself as "done" would tear the runner down before that work has a chance to run.
    }
  } finally {
    if (yield cancelled()) {
      resultChan.close();
    }
  }
}

/**
 * Surfaces a conductor evaluation error: appends it to the REPL and, when the (REPL-hiding) conductor
 * tool tab is active, or any other tab a module dynamically registered (e.g. sound's
 * tab), switches to the Introduction tab so the error is visible rather than failing silently — the
 * conductor analogue of the legacy `usingSubst`/`usingCse` path.
 *
 * `interrupt` (default true) additionally unblocks the run loop right away — appropriate when there is
 * no runner left to send a terminal status at all (a rejected startEvaluator, or a setup failure before
 * one even exists). A genuine `sendError` from a still-running evaluator (handleErrors' normal path)
 * passes `interrupt: false`: the runner is expected to still send its own terminal STOPPED/ERROR once
 * any pending work (e.g. Python's set_timeout) settles, and handleStatuses drives the interrupt then.
 *
 * `lineOffset` is forwarded to toConductorInterpreterError - see its own doc comment for why.
 */
function* surfaceConductorError(
  error: unknown,
  workspaceLocation: WorkspaceLocation,
  interrupt: boolean = true,
  lineOffset: number = 0,
): SagaIterator {
  yield put(
    actions.appendInterpreterError(
      [toConductorInterpreterError(error, lineOffset)],
      workspaceLocation,
    ),
  );
  const selectedTab: SideContentTabId | undefined = yield select(
    (state: OverallState) => state.sideContent[workspaceLocation]?.selectedTab,
  );
  const pluginMap: OverallState['pluginDirectory']['pluginMap'] = yield select(
    (state: OverallState) => state.pluginDirectory.pluginMap,
  );
  const isModuleTabSelected = sideContentManager
    .getTabs(workspaceLocation)
    .some(tab => getTabId(tab) === selectedTab);
  if (tabBehaviour(pluginMap, selectedTab).hidesRepl || isModuleTabSelected) {
    yield put(visitSideContent(SideContentType.introduction, selectedTab, workspaceLocation));
  }
  if (interrupt) {
    yield put(actions.beginInterruptExecution(workspaceLocation));
  }
}

function* handleErrors(
  hostPlugin: BrowserHostPlugin,
  workspaceLocation: WorkspaceLocation,
  receivedCount: ReceivedCount,
  lineOffsetRef: LineOffsetRef,
  held: HeldMessages,
): SagaIterator {
  const errorChan = eventChannel(emitter => {
    // Wrapped in an object, not emitted bare: eventChannel forbids undefined (and the conductor
    // package's BasicHostPlugin calls receiveError with errorMessage.error directly, which isn't
    // guaranteed to be defined), and redux-saga's take THROWS an Error instance into the
    // generator instead of returning it. A bare runtime error would therefore land in the catch
    // below, which interrupts at once and tears the Worker down before the output the program
    // printed ahead of the error (queued on its own MessagePort) has arrived.
    const onReceiveError = (error: unknown) => emitter({ error });
    hostPlugin.receiveError = onReceiveError;
    return () => {
      if (hostPlugin.receiveError === onReceiveError) {
        delete hostPlugin.receiveError;
      }
    };
  });
  try {
    while (true) {
      const { error } = yield take(errorChan);
      receivedCount.count++;
      held.queue.push({ error, lineOffset: lineOffsetRef.current });
      yield fork(showHeldMessagesWhenQuiet, held, workspaceLocation, receivedCount);
    }
  } catch (e) {
    // A conductor evaluator may report a preprocessing/syntax error by rejecting its run rather than
    // via the error channel (the Python stepper does this: the rejection is thrown into this forked
    // task by redux-saga). Handle it the same way and do NOT re-throw — otherwise it aborts the run
    // saga and escapes as an uncaught error (invisible to the user). redux-saga task cancellations are
    // not Error instances, so re-raise those to preserve normal teardown. No runner is expected to send
    // a terminal status after this kind of failure, so this path still interrupts immediately.
    if (e instanceof Error) {
      yield* surfaceConductorError(e, workspaceLocation, true, lineOffsetRef.current);
    } else {
      throw e;
    }
  } finally {
    if (yield cancelled()) {
      errorChan.close();
    }
  }
}

/**
 * Listens for the runner's status updates. A session only applies them while its generation is
 * still the workspace's current run: a superseded session's teardown can take a moment, and a
 * status arriving in that window must not clear the new run's `isRunning` (and hide its Stop
 * button - source-academy/frontend#4555).
 */
function* handleStatuses(
  hostPlugin: BrowserHostPlugin,
  workspaceLocation: WorkspaceLocation,
  receivedCount: ReceivedCount,
  chunkSettledChan: ReturnType<typeof channel<ChunkSettled>>,
  generation: number,
  held: HeldMessages,
): SagaIterator {
  const statusChan = eventChannel<{ status: RunnerStatus; isActive: boolean; sentCount: number }>(
    emitter => {
      const onStatusUpdate = (status: RunnerStatus, isActive: boolean, sentCount: number) =>
        emitter({ status, isActive, sentCount });
      hostPlugin.receiveStatusUpdate = onStatusUpdate;
      return () => {
        if (hostPlugin.receiveStatusUpdate === onStatusUpdate) {
          delete hostPlugin.receiveStatusUpdate;
        }
      };
    },
  );
  try {
    while (true) {
      const { status, isActive, sentCount } = yield take(statusChan);
      // This session belongs to an older run. Stop applying its state updates; the run that
      // superseded it owns `isRunning` now. Breaking also frees this handler before the rest of
      // the teardown finishes.
      if (runGenerations.get(workspaceLocation) !== generation) {
        break;
      }
      // A chunk boundary: the evaluator finished whatever it was just sent (the entrypoint file,
      // or a later REPL line) and is waiting for the next one - see conductor's
      // BasicEvaluator.startEvaluator, which reports EVAL_READY between chunks instead of
      // STOPPED so the session (and everything declared in it) survives. STOPPED/ERROR are
      // genuinely terminal: the evaluator crashed, or setup (e.g. loading the entrypoint file)
      // failed before the chunk loop ever started.
      const isChunkBoundary = isActive && status === RunnerStatus.EVAL_READY;
      const isTerminalStatus =
        isActive && (status === RunnerStatus.STOPPED || status === RunnerStatus.ERROR);
      if (status === RunnerStatus.RUNNING) {
        yield put(actions.setIsRunning(isActive, workspaceLocation));
      }
      if (isChunkBoundary || isTerminalStatus) {
        yield put(actions.setIsRunning(false, workspaceLocation));
        // The runner has finished this chunk (including any pending async work — e.g. Python's
        // set_timeout — see BasicEvaluator's beginPendingWork/endPendingWork), but sentCount's
        // matching output/result/error may still be in flight on their own MessagePort (no
        // cross-channel ordering guarantee against STATUS). Wait for our own receivedCount to
        // catch up before reporting this chunk settled, instead of guessing with a fixed delay.
        // Bounded, not open-ended: the chunk has already finished by this point (STATUS said so),
        // so this is only ever waiting on a few already-sent straggler bytes, not gating a
        // student program's own run time the way the removed execTime watchdog did. A message
        // that's merely delayed clears this in low single-digit milliseconds; only a genuine bug
        // elsewhere (a sibling handler dying before consuming its channel, a runner misreporting
        // sentCount) would ever run out this clock, and this is the fallback for exactly that.
        const drainDeadline = Date.now() + OUTPUT_DRAIN_TIMEOUT_MS;
        while (receivedCount.count < sentCount) {
          if (Date.now() > drainDeadline) {
            console.warn(
              `Timed out waiting for ${sentCount - receivedCount.count} pending message(s) before continuing ${workspaceLocation}.`,
            );
            break;
          }
          yield call(
            () => new Promise(resolve => setTimeout(resolve, OUTPUT_DRAIN_POLL_INTERVAL_MS)),
          );
        }
        // Every message of the chunk is in, so its held result or error can follow its output.
        yield* showHeldMessages(held, workspaceLocation);
        chunkSettledChan.put({ terminal: isTerminalStatus });
        if (isTerminalStatus) {
          // The session itself is over - nothing more will ever come through this channel.
          statusChan.close();
          return;
        }
      }
    }
  } finally {
    statusChan.close();
  }
}

/**
 * A REPL session: one live conductor Worker that survives across a Run's initial chunk and every
 * REPL line submitted afterward, so a later chunk can see an earlier chunk's declarations (e.g.
 * `x` from an earlier line) — see conductor's BasicEvaluator.startEvaluator, which loops on
 * further chunks instead of stopping after the first (source-academy/conductor#66). Ends (Worker
 * killed, background tasks cancelled) only via endReplSessionSaga: explicitly on Stop or the next
 * Run, never automatically just because one chunk finished, the way a Run or REPL submission used
 * to tear its own one-shot Worker down unconditionally.
 */
type ReplSession = {
  hostPlugin: BrowserHostPlugin;
  conduit: IConduit;
  /** The evaluator path this session was established against - see evalCodeConductorSaga's own
   * evaluatorPath check for why a REPL chunk send validates this before reusing a session. */
  evaluatorPath: string;
  /** The run generation this session belongs to - see nextRunGeneration's doc comment for why a
   * teardown must not reset the workspace's running state once a newer run has started. */
  generation: number;
  chunkSettledChan: ReturnType<typeof channel<ChunkSettled>>;
  /** handleStdout/handleInputRequest/handleResults/handleErrors/handleStatuses,
   * spawn()ed (not fork()ed) when the session was established - their
   * lifetime is this session's, not tied to whichever saga call happens to be sending the
   * current chunk, so they must keep running after that call returns. */
  tasks: Task[];
  /** See LineOffsetRef's own doc comment - shared with handleErrors so this session's error
   * offset can be updated in place per chunk without restarting that task. */
  lineOffsetRef: LineOffsetRef;
};

const replSessions = new Map<WorkspaceLocation, ReplSession>();

/**
 * Identifies the newest Run (or REPL line that starts a session) in each workspace.
 *
 * A session's teardown is asynchronous: it waits briefly for in-flight output, then cancels its
 * tasks and terminates its Worker before resetting the workspace's interpreter state. An older
 * teardown can therefore still be running after a newer run has started. Only the newest run may
 * reset that state - otherwise the old teardown's `isRunning = false` lands after the new run
 * began, hiding the Stop button for the whole new program (source-academy/frontend#4555).
 */
const runGenerations = new Map<WorkspaceLocation, number>();

/** Claims and returns the next run generation for `workspaceLocation` - see the map's comment. */
export function nextRunGeneration(workspaceLocation: WorkspaceLocation): number {
  const generation = (runGenerations.get(workspaceLocation) ?? 0) + 1;
  runGenerations.set(workspaceLocation, generation);
  return generation;
}

/**
 * Resets the workspace's interpreter state only when `generation` is still the current run. A
 * superseded run's asynchronous teardown must not hide the Stop button of the run that replaced it
 * (source-academy/frontend#4555).
 */
function* resetRunStateIfCurrent(
  workspaceLocation: WorkspaceLocation,
  generation: number,
): SagaIterator {
  if (runGenerations.get(workspaceLocation) !== generation) {
    return;
  }
  yield put(actions.endInterruptExecution(workspaceLocation));
  yield put(actions.setIsRunning(false, workspaceLocation));
}

/**
 * Ends `workspaceLocation`'s live REPL session, if any — the only place a session's Worker is
 * actually terminated. Idempotent and safe to call whether or not a session is currently live:
 * both Stop and starting a new Run call this unconditionally before doing anything else.
 */
function* endReplSessionSaga(workspaceLocation: WorkspaceLocation): SagaIterator {
  const session = replSessions.get(workspaceLocation);
  if (!session) {
    return;
  }
  replSessions.delete(workspaceLocation);
  try {
    // Each conductor channel is its own MessagePort with no cross-channel ordering, so a chunk's
    // terminal/boundary STATUS can be handled before output/result/error posted just before it on
    // their own ports. Cancelling the tasks immediately would drop those still-in-flight messages -
    // give them a brief window to process what the runner already sent first.
    yield call(() => new Promise(resolve => setTimeout(resolve, SESSION_OUTPUT_FLUSH_DELAY_MS)));
  } finally {
    // Runs even if the delay above is itself cancelled (e.g. a second Run's takeLatest
    // superseding whichever saga call ended up in here) - the session was already removed from
    // replSessions above, so this is the only remaining chance to cancel its tasks and kill its
    // Worker; skipping it would leak both for the rest of the page session.
    for (const task of session.tasks) {
      yield cancel(task);
    }
    session.chunkSettledChan.close();
    try {
      // This session's Worker is nobody else's responsibility to shut down - the conductor cache
      // keeps the underlying conductor object around afterward (its tabs stay on screen), but never
      // touches its Worker again. Without this, every session leaks its Worker instead of shutting
      // it down.
      session.conduit.terminate();
    } catch {
      // already terminated (e.g. the runner tore itself down before we got here)
    }
    // Only reset the interpreter state if this is still the workspace's current run. A teardown
    // that a newer run superseded must not hide the newer run's Stop button - see
    // nextRunGeneration's doc comment.
    yield* resetRunStateIfCurrent(workspaceLocation, session.generation);
  }
}

/**
 * Waits for the chunk the caller just sent to settle: naturally (chunkSettledChan, written by
 * handleStatuses), or because the user hit Stop, or because evalEditorSaga is about to start a
 * fresh Run over this same session (both dispatch beginInterruptExecution — see its own doc
 * comment). No watchdog timeout either way: the Conductor framework gives every session a
 * dedicated Worker that Stop/Run-again can always reclaim, so student programs are free to run
 * (or wait on set_timeout/input()) indefinitely without an arbitrary deadline killing them out
 * from under a legitimate long-running task. The caller is responsible for calling
 * endReplSessionSaga when this resolves `terminal: true`.
 */
function* waitForChunkSettled(
  workspaceLocation: WorkspaceLocation,
  chunkSettledChan: ReturnType<typeof channel<ChunkSettled>>,
): SagaIterator<ChunkSettled> {
  const { settled, interrupted } = yield race({
    settled: take(chunkSettledChan),
    // Matched by payload, not just type: beginInterruptExecution is dispatched per-workspace
    // (Stop, or evalEditorSaga starting a new Run), and an unfiltered take here would let a
    // Stop/Run in a *different* workspace end this workspace's session and Worker too.
    interrupted: take(
      (action: any) =>
        action.type === actions.beginInterruptExecution.type &&
        action.payload?.workspaceLocation === workspaceLocation,
    ),
  });
  return interrupted ? { terminal: true } : settled;
}

/**
 * Runs code using the evaluators in the Language Directory using the Conductor framework.
 *
 * A Run (EVAL_EDITOR) always starts a fresh REPL session, ending whatever was live before it -
 * matching the classic (non-Conductor) REPL's own "Run rebuilds the context" behavior. A REPL
 * submission (EVAL_REPL) sends its code as another chunk to the current session if one is live,
 * or - if the REPL is used before any Run - starts a fresh one-chunk session from just that line,
 * the same way Run does. Either way, the session (and everything declared in it) survives until
 * the next Run, Stop, or evaluator/language switch (see endReplSessionSaga / endConductorSession).
 */
export function* evalCodeConductorSaga(
  files: Record<string, string>,
  entrypointFilePath: string,
  workspaceLocation: WorkspaceLocation,
  actionType: string,
  storyEnv?: string,
): SagaIterator {
  // Wait 5 seconds for language directory to initialise before continuing evaluation
  let evaluator: IEvaluatorDefinition | undefined = yield call(getEvaluatorDefinitionSaga);
  if (!evaluator?.path) {
    const { timeout } = yield race({
      evaluatorSelected: take(LanguageDirectoryActions.setSelectedEvaluator.type),
      timeout: call(
        () =>
          new Promise(resolve =>
            setTimeout(() => resolve(true), EVALUATOR_INITIALIZATION_TIMEOUT_MS),
          ),
      ),
    });
    if (timeout) {
      throw Error('language directory could not be loaded in time');
    }
    evaluator = yield call(getEvaluatorDefinitionSaga);
    if (!evaluator?.path) {
      throw Error('no evaluator');
    }
  }

  const isReplChunk = actionType === WorkspaceActions.evalRepl.type;
  const existingSession = replSessions.get(workspaceLocation);

  // A live session only gets a chunk sent to it if it belongs to the currently selected
  // evaluator - one for a since-changed evaluator/language is stale (its Worker may already be
  // gone via endConductorSession's own teardown on a language switch) and must not receive a
  // chunk meant for a different evaluator; fall through to establishing a fresh one instead.
  if (isReplChunk && existingSession && existingSession.evaluatorPath === evaluator.path) {
    // A REPL chunk sent to an already-live session is raw REPL input with no prepend
    // concatenated onto it (unlike the session's own initial entrypoint chunk, see
    // toConductorInterpreterError's doc comment) - reset the shared offset so errors from *this*
    // chunk aren't corrected using whatever offset applied to the session's first chunk.
    existingSession.lineOffsetRef.current = 0;
    try {
      existingSession.hostPlugin.sendChunk(files[entrypointFilePath]);
    } catch (runError) {
      yield* surfaceConductorError(runError, workspaceLocation);
      yield* endReplSessionSaga(workspaceLocation);
      return;
    }
    const { terminal } = yield* waitForChunkSettled(
      workspaceLocation,
      existingSession.chunkSettledChan,
    );
    if (terminal) {
      yield* endReplSessionSaga(workspaceLocation);
    }
    return;
  }

  // Starting a fresh session: a Run always supersedes whatever REPL session was live before it; a
  // REPL line with no live (same-evaluator) session establishes one from just that line.
  //
  // Claim a new run generation before tearing the old session down. Its cleanup is asynchronous,
  // and must not reset the running state of the run we are about to start (see
  // nextRunGeneration's doc comment). The evalEditor/evalRepl actions set `isRunning` to true
  // already, but a teardown that finished before this point may have cleared it again - and the
  // initial entrypoint chunk sends no RUNNING status (conductor only sends that between REPL
  // chunks), so nothing else would show the Stop button while the program runs
  // (source-academy/frontend#4555).
  const generation = nextRunGeneration(workspaceLocation);
  yield* endReplSessionSaga(workspaceLocation);
  if (isReplChunk || actionType === WorkspaceActions.evalEditor.type) {
    yield put(actions.setIsRunning(true, workspaceLocation));
  }

  const { editorTabs, activeEditorTabIndex, programPrependValue } =
    yield* selectWorkspace(workspaceLocation);
  // Gutter-click breakpoints (py-slang#383): the active tab's ace breakpoints, resolved to
  // 1-indexed lines and threaded into /__run_config__ so the evaluator can mark the closest
  // enclosing statement, exactly like an explicit `breakpoint()` call. Conductor's own analogue of
  // insertDebuggerStatements.ts's `debugger;` insertion (which is a no-op under Conductor, see its
  // own doc comment) - a *line* is host-side editor state, so the host, not the evaluator bundle,
  // is what can resolve "the active tab's breakpoints" in the first place.
  //
  // Only a Run (EVAL_EDITOR) has editor-authored `entrypointFilePath` content to speak of - a REPL
  // chunk (isReplChunk, above) is unrelated one-off input that just happens to run through this
  // same saga, so a gutter breakpoint must not leak into it (nor into e.g. a test-case or
  // block/restoreExtraMethods run - none of those are "the student's Run" either). No active tab
  // (activeEditorTabIndex === null) likewise means there is nothing to source breakpoints from -
  // never guess by falling back to the first tab.
  const isEditorRun = actionType === WorkspaceActions.evalEditor.type;
  const activeEditorTab =
    isEditorRun && activeEditorTabIndex !== null ? editorTabs[activeEditorTabIndex] : undefined;
  // evalEditorSaga (evalEditor.ts) concatenates `${programPrependValue}\n` onto the entrypoint
  // before this saga ever runs, for a Conductor Run with a non-empty prepend - shifting every line
  // of the student's own code down by the prepend's own line count. Breakpoints are recorded against the student's un-prepended editor content, so
  // that same shift must be applied here to still land on the right line post-concatenation.
  const preludeLineOffset =
    isEditorRun && programPrependValue.length > 0 ? programPrependValue.split('\n').length : 0;
  const breakpointLines = getBreakpointLineNumbers(activeEditorTab?.breakpoints ?? []).map(
    line => line + 1 + preludeLineOffset,
  );
  // The per-run settings are a file of the run, named for the run and not for any tool: the
  // evaluator fetches it with `requestFile`.
  const filesWithConfig = {
    ...files,
    '/__run_config__': JSON.stringify({ breakpointLines }),
  };

  try {
    // Reuse a preloaded conductor instance when available.
    const prepared: {
      hostPlugin: BrowserHostPlugin;
      conduit: IConduit;
    } = yield call(getPreparedConductorSaga, {
      files: filesWithConfig,
      consume: true,
      workspaceLocation,
    });
    const { hostPlugin, conduit } = prepared;

    // Immediately start warming the next conductor in the background. forceFresh is required
    // here: the instance just obtained above is now consumed and kept alive as this workspace's
    // live REPL session, so without it this would just find that same consumed instance again and
    // do nothing, leaving the *next* Run to build fresh from scratch instead of reusing a spare.
    yield spawn(preloadConductorEvaluatorSaga, evaluator.path, { forceFresh: true });

    // receivedCount is shared by the background handlers below (see ReceivedCount's doc comment).
    // chunkSettledChan is how handleStatuses reports each chunk boundary back to whichever saga
    // call is currently waiting on one - this session's first chunk right now, or a later REPL
    // chunk send. spawn(), not fork(): these tasks must outlive this particular saga call and keep
    // running for every later chunk sent to this session, until endReplSessionSaga explicitly
    // cancels them - fork()'s attached-fork semantics would instead tie their lifetime to this
    // call's own completion.
    //
    // The session is registered *before* any handler is spawned, with an empty tasks list that
    // each spawn() below appends to - so a cancellation at any point during this setup (e.g. a
    // second Run's takeLatest superseding this one) always finds a registered session for the
    // `finally` guard below to hand to endReplSessionSaga, instead of orphaning whichever tasks
    // had already been spawned by that point.
    const receivedCount: ReceivedCount = { count: 0 };
    const chunkSettledChan = channel<ChunkSettled>();
    // preludeLineOffset only ever applies to this session's initial entrypoint chunk (the one
    // about to be sent via startEvaluator, below) - see LineOffsetRef's own doc comment for why a
    // later REPL chunk reuses this same ref but resets it to 0 first.
    const lineOffsetRef: LineOffsetRef = { current: preludeLineOffset };
    const held: HeldMessages = { queue: [], showing: false, generation, interrupted: false };
    const session: ReplSession = {
      hostPlugin,
      conduit,
      evaluatorPath: evaluator.path,
      generation,
      chunkSettledChan,
      tasks: [],
      lineOffsetRef,
    };
    replSessions.set(workspaceLocation, session);
    session.tasks.push(yield spawn(handleStdout, hostPlugin, workspaceLocation, receivedCount));
    session.tasks.push(yield spawn(handleInputRequest, hostPlugin, workspaceLocation));
    session.tasks.push(
      yield spawn(handleResults, hostPlugin, workspaceLocation, receivedCount, held),
    );
    session.tasks.push(yield spawn(dropHeldMessagesOnInterrupt, held, workspaceLocation));
    session.tasks.push(
      yield spawn(handleErrors, hostPlugin, workspaceLocation, receivedCount, lineOffsetRef, held),
    );
    session.tasks.push(
      yield spawn(
        handleStatuses,
        hostPlugin,
        workspaceLocation,
        receivedCount,
        chunkSettledChan,
        generation,
        held,
      ),
    );

    yield call([hostPlugin, 'startEvaluator'], entrypointFilePath);

    const { terminal } = yield* waitForChunkSettled(workspaceLocation, chunkSettledChan);
    if (terminal) {
      yield* endReplSessionSaga(workspaceLocation);
    }
  } catch (runError) {
    // Defensive: surface any setup error (e.g. failing to obtain the conductor) or synchronous
    // startEvaluator rejection here rather than letting it escape as an uncaught saga error. The
    // Python stepper's async rejection is delivered to and handled in `handleErrors`, not here.
    yield* surfaceConductorError(runError, workspaceLocation);
    const hadSession = replSessions.has(workspaceLocation);
    yield* endReplSessionSaga(workspaceLocation);
    // endReplSessionSaga already resets the state for a registered session; if setup failed before
    // one was registered, nothing else would clear the `isRunning` this fresh run just set.
    if (!hadSession) {
      yield* resetRunStateIfCurrent(workspaceLocation, generation);
    }
  } finally {
    // Guards against this call itself being cancelled mid-setup (e.g. a second Run's takeLatest
    // superseding this one) - without this, the tasks/conduit spawned just above would be
    // orphaned: spawn()'s whole point is that they don't die with this call, so nothing else
    // would ever clean them up. Safe (and a no-op) even before replSessions.set() has run yet,
    // since endReplSessionSaga simply returns when there's nothing registered for this
    // workspace - see its own early-registration comment above for why any cancellation from
    // that point onward always does find something to tear down.
    if (yield cancelled()) {
      yield* endReplSessionSaga(workspaceLocation);
    }
  }
}
