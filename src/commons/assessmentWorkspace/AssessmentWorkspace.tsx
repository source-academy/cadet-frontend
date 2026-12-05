import {
  Button,
  Card,
  Classes,
  Dialog,
  DialogBody,
  DialogFooter,
  Intent,
  NonIdealState,
  Spinner,
  SpinnerSize,
} from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import type { Ace } from 'ace-builds';
import classNames from 'classnames';
import { isEqual } from 'lodash-es';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import { useResponsive } from 'src/commons/hooks/useResponsive';
import { showSimpleConfirmDialog } from 'src/commons/utils/DialogHelper';
import { onClickProgress } from 'src/features/assessments/AssessmentUtils';
import LeaderboardActions from 'src/features/leaderboard/LeaderboardActions';
import Messages, { sendToWebview } from 'src/features/vscode/messages';
import { mobileOnlyTabIds } from 'src/pages/playground/PlaygroundTabs';

import { initSession, log } from '../../features/eventLogging';
import type {
  CodeDelta,
  Input,
  SelectionRange,
} from '../../features/eventLogging/EventLoggingTypes';
import { KeyboardCommand } from '../../features/eventLogging/EventLoggingTypes';
import SessionActions from '../application/actions/SessionActions';
import { defaultWorkspaceManager } from '../application/ApplicationTypes';
import type {
  AssessmentConfiguration,
  AutogradingResult,
  ContestEntry,
  IContestVotingQuestion,
  IMCQQuestion,
  IProgrammingQuestion,
  Testcase,
} from '../assessment/AssessmentTypes';
import { QuestionTypes } from '../assessment/AssessmentTypes';
import type { ControlBarProps } from '../controlBar/ControlBar';
import ControlBarChapterSelect from '../controlBar/ControlBarChapterSelect';
import ControlBarClearButton from '../controlBar/ControlBarClearButton';
import ControlBarEvalButton from '../controlBar/ControlBarEvalButton';
import ControlBarNextButton from '../controlBar/ControlBarNextButton';
import ControlBarPreviousButton from '../controlBar/ControlBarPreviousButton';
import ControlBarQuestionViewButton from '../controlBar/ControlBarQuestionViewButton';
import ControlBarResetButton from '../controlBar/ControlBarResetButton';
import ControlBarRunButton from '../controlBar/ControlBarRunButton';
import ControlBarSaveButton from '../controlBar/ControlBarSaveButton';
import ControlBarSaveStatusIndicator from '../controlBar/ControlBarSaveStatusIndicator';
import ControlBarVersionHistoryButton from '../controlBar/ControlBarVersionHistoryButton';
import VersionHistoryPanel from '../controlBar/VersionHistoryPanel';
import { type NormalEditorContainerProps } from '../editor/EditorContainer';
import { convertEditorTabStateToProps } from '../editor/editorTabs';
import type { MobileSideContentProps } from '../mobileWorkspace/mobileSideContent/MobileSideContent';
import MobileWorkspace, { type MobileWorkspaceProps } from '../mobileWorkspace/MobileWorkspace';
import SideContentAutograder from '../sideContent/content/SideContentAutograder';
import SideContentContestLeaderboard from '../sideContent/content/SideContentContestLeaderboard';
import SideContentContestVotingContainer from '../sideContent/content/SideContentContestVotingContainer';
import SideContentDocumentation from '../sideContent/content/SideContentDocumentation';
import type { SideContentProps } from '../sideContent/SideContent';
import { changeSideContentHeight, resetSideContent } from '../sideContent/SideContentActions';
import { useSideContent } from '../sideContent/SideContentHelper';
import {
  type SideContentTab,
  type SideContentTabId,
  SideContentType,
} from '../sideContent/SideContentTypes';
import ControlButton from '../ui/ControlButton';
import Markdown from '../ui/Markdown';
import { assessmentTypeLink } from '../utils/ParamParseHelper';
import { assertType } from '../utils/TypeHelper';
import Workspace, { type WorkspaceProps } from '../workspace/Workspace';
import WorkspaceActions from '../workspace/WorkspaceActions';
import {
  type CodeVersion,
  type CodeVersionMetadata,
  type WorkspaceLocation,
  type WorkspaceState,
} from '../workspace/WorkspaceTypes';
import AssessmentWorkspaceGradingResult from './AssessmentWorkspaceGradingResult';

const SAVE_BUTTON_RESET_DELAY_MS = 3_000;
const ASSESSMENT_REFRESH_DELAY_MS = 1_000;

export type AssessmentWorkspaceProps = {
  assessmentId: number;
  needsPassword: boolean;
  questionId: number;
  notAttempted: boolean;
  canSave: boolean;
  assessmentConfiguration: AssessmentConfiguration;
  fromContestLeaderboard: boolean;
};

const workspaceLocation = 'assessment' satisfies WorkspaceLocation;

function AssessmentWorkspace(props: AssessmentWorkspaceProps) {
  const [showOverlay, setShowOverlay] = useState(props.questionId === 0 && props.notAttempted);
  const [isSaving, setIsSaving] = useState(false);
  const [showResetTemplateOverlay, setShowResetTemplateOverlay] = useState(false);
  const sessionId = useRef('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { isMobileBreakpoint } = useResponsive();
  const isVscode = useAppSelector(state => state.vscode.isVscode);

  const assessment = useAppSelector(state => state.session.assessments[props.assessmentId]);
  const assessmentOverviews = useAppSelector(state => state.session.assessmentOverviews);
  const teamFormationOverview = useAppSelector(state => state.session.teamFormationOverview);
  const assessmentOverview = assessmentOverviews?.find(assessmentOverview => {
    return assessmentOverview.id === assessment?.id;
  });
  const { selectedTab, setSelectedTab } = useSideContent(
    workspaceLocation,
    assessment?.questions[props.questionId].grader !== undefined
      ? SideContentType.grading
      : SideContentType.questionOverview,
  );

  const navigate = useNavigate();

  const { courseId } = useAppSelector(state => state.session);
  const {
    isFolderModeEnabled,
    activeEditorTabIndex,
    editorTabs,
    autogradingResults,
    editorTestcases,
    hasUnsavedChanges,
    isRunning,
    output,
    replValue,
    currentAssessment: storedAssessmentId,
    currentQuestion: storedQuestionId,
    versionHistory,
    saveStatus,
  } = useAppSelector(store => store.workspaces[workspaceLocation]);

  const dispatch = useAppDispatch();
  const {
    handleTeamOverviewFetch,
    handleTestcaseEval,
    handleChangeExecTime,
    handleUpdateCurrentAssessmentId,
    handleResetWorkspace,
    handleRunAllTestcases,
    handleEditorEval,
    handleAssessmentFetch,
    handleEditorValueChange,
    handleEditorUpdateBreakpoints,
    handleReplEval,
    handleSave,
    handleCheckLastModifiedAt,
    handleUpdateHasUnsavedChanges,
    handleEnableTokenCounter,
    handleDisableTokenCounter,
    handleFetchVersionHistory,
    handleToggleHistoryPanel,
    handleSelectVersion,
    handleRestoreVersion,
    handleNameVersion,
  } = useMemo(() => {
    return {
      handleTeamOverviewFetch: (assessmentId: number) =>
        dispatch(SessionActions.fetchTeamFormationOverview(assessmentId)),
      handleTestcaseEval: (id: number) =>
        dispatch(WorkspaceActions.evalTestcase(workspaceLocation, id)),
      handleChangeExecTime: (execTimeMs: number) =>
        dispatch(WorkspaceActions.changeExecTime(execTimeMs, workspaceLocation)),
      handleUpdateCurrentAssessmentId: (assessmentId: number, questionId: number) =>
        dispatch(WorkspaceActions.updateCurrentAssessmentId(assessmentId, questionId)),
      handleResetWorkspace: (options: Partial<WorkspaceState>) =>
        dispatch(WorkspaceActions.resetWorkspace(workspaceLocation, options)),
      handleRunAllTestcases: () => dispatch(WorkspaceActions.runAllTestcases(workspaceLocation)),
      handleEditorEval: () => dispatch(WorkspaceActions.evalEditor(workspaceLocation)),
      handleAssessmentFetch: (assessmentId: number, assessmentPassword?: string) =>
        dispatch(SessionActions.fetchAssessment(assessmentId, assessmentPassword)),
      handleEditorValueChange: (editorTabIndex: number, newEditorValue: string) =>
        dispatch(
          WorkspaceActions.updateEditorValue(workspaceLocation, editorTabIndex, newEditorValue),
        ),
      handleEditorUpdateBreakpoints: (editorTabIndex: number, newBreakpoints: string[]) =>
        dispatch(
          WorkspaceActions.setEditorBreakpoint(workspaceLocation, editorTabIndex, newBreakpoints),
        ),
      handleReplEval: () => dispatch(WorkspaceActions.evalRepl(workspaceLocation)),
      handleCheckLastModifiedAt: (id: number, lastModifiedAt: string, saveAnswer: Function) =>
        dispatch(SessionActions.checkAnswerLastModifiedAt(id, lastModifiedAt, saveAnswer)),
      handleSave: (id: number, answer: number | string | ContestEntry[]) =>
        dispatch(SessionActions.submitAnswer(id, answer)),
      handleUpdateHasUnsavedChanges: (hasUnsavedChanges: boolean) =>
        dispatch(WorkspaceActions.updateHasUnsavedChanges(workspaceLocation, hasUnsavedChanges)),
      handleEnableTokenCounter: () =>
        dispatch(WorkspaceActions.enableTokenCounter(workspaceLocation)),
      handleDisableTokenCounter: () =>
        dispatch(WorkspaceActions.disableTokenCounter(workspaceLocation)),
      handleFetchVersionHistory: () =>
        dispatch(WorkspaceActions.fetchVersionHistory(workspaceLocation)),
      handleToggleHistoryPanel: () =>
        dispatch(WorkspaceActions.toggleHistoryPanel(workspaceLocation)),
      handleSelectVersion: (version: CodeVersionMetadata) =>
        dispatch(WorkspaceActions.selectVersion(workspaceLocation, version)),
      handleRestoreVersion: (version: CodeVersion) =>
        dispatch(
          WorkspaceActions.restoreVersion(
            workspaceLocation,
            version.id,
            version.name,
            version.timestamp,
            version.code,
          ),
        ),
      handleNameVersion: (versionId: string, name: string) =>
        dispatch(WorkspaceActions.nameVersion(workspaceLocation, versionId, name)),
    };
  }, [dispatch]);

  const code = useAppSelector(store => store.leaderboard.code);
  const initialRunCompleted = useAppSelector(store => store.leaderboard.initialRun);
  const votingId = props.assessmentId;

  useEffect(() => {
    if (initialRunCompleted[votingId] && props.fromContestLeaderboard && code != '') {
      dispatch(WorkspaceActions.updateEditorValue(workspaceLocation, 0, code));
      dispatch(LeaderboardActions.clearCode());
    }
  }, [code, dispatch, initialRunCompleted, props.fromContestLeaderboard, votingId]);

  useEffect(() => {
    if (assessmentOverview && assessmentOverview.maxTeamSize > 1) {
      handleTeamOverviewFetch(props.assessmentId);
    }
  }, [assessmentOverview, handleTeamOverviewFetch, props.assessmentId]);

  /**
   * After mounting (either an older copy of the assessment
   * or a loading screen), try to fetch a newer assessment,
   * and show the briefing.
   */
  useEffect(() => {
    let assessmentPassword: string | null = null;
    if (props.needsPassword) {
      // Only need to prompt for password the first time
      // Attempt to load password-protected assessment
      assessmentPassword = window.prompt('Please enter password.', '');
      if (!assessmentPassword) {
        window.history.back();
        return;
      }
    }
    handleAssessmentFetch(props.assessmentId, assessmentPassword || undefined);

    if (!assessment) {
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ================
     Helper Functions
     ================ */
  /**
   * Checks if there is a need to reset the workspace, then executes
   * a dispatch (in the props) if needed.
   */
  const checkWorkspaceReset = () => {
    /* Don't reset workspace if assessment not fetched yet. */
    if (assessment === undefined) {
      return;
    }

    /* Reset assessment if it has changed.*/
    const { assessmentId, questionId } = props;
    if (storedAssessmentId === assessmentId && storedQuestionId === questionId) {
      return;
    }

    const question = assessment.questions[questionId];

    const options: {
      autogradingResults?: AutogradingResult[];
      editorValue?: string;
      programPrependValue?: string;
      programPostpendValue?: string;
      editorTestcases?: Testcase[];
    } = {};

    switch (question.type) {
      case QuestionTypes.programming: {
        const programmingQuestionData: IProgrammingQuestion = question;
        options.autogradingResults = programmingQuestionData.autogradingResults;
        options.programPrependValue = programmingQuestionData.prepend;
        options.programPostpendValue = programmingQuestionData.postpend;
        options.editorTestcases = programmingQuestionData.testcases;

        // We use || not ?? to match both null and an empty string
        options.editorValue =
          programmingQuestionData.answer || programmingQuestionData.solutionTemplate;
        // Initialize session once the editorValue is known.
        if (!sessionId.current) {
          sessionId.current = initSession(`${(assessment as any).number}/${props.questionId}`, {
            chapter: question.library.chapter,
            editorValue: options.editorValue,
          });
        }
        break;
      }
      case QuestionTypes.voting: {
        const votingQuestionData: IContestVotingQuestion = question;
        options.programPrependValue = votingQuestionData.prepend;
        if (props.fromContestLeaderboard) {
          options.editorValue = code;
        }
        options.programPostpendValue = votingQuestionData.postpend;
        // maybe the following dispatch can be placed in a better location
        dispatch(LeaderboardActions.setWorkspaceInitialRun(votingId));
        break;
      }
      case QuestionTypes.mcq:
        // Do nothing
        break;
    }

    // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
    handleEditorUpdateBreakpoints(0, []);
    handleUpdateCurrentAssessmentId(assessmentId, questionId);
    const resetWorkspaceOptions = assertType<WorkspaceState>()({
      autogradingResults: options.autogradingResults ?? [],
      // TODO: Hardcoded to make use of the first editor tab. Rewrite after editor tabs are added.
      editorTabs: [
        {
          value: options.editorValue ?? '',
          highlightedLines: [],
          breakpoints: [],
        },
      ],
      programPrependValue: options.programPrependValue ?? '',
      programPostpendValue: options.programPostpendValue ?? '',
      editorTestcases: options.editorTestcases ?? [],
    });
    handleResetWorkspace(resetWorkspaceOptions);
    handleChangeExecTime(
      question.library.execTimeMs ?? defaultWorkspaceManager.assessment.execTime,
    );
    // Clear out any module tabs (e.g. Runes, Curves) left over from the
    // previous question, so they don't linger until the next run.
    dispatch(resetSideContent(workspaceLocation));
    handleUpdateHasUnsavedChanges(false);
    handleFetchVersionHistory();

    const chapter = question.library.chapter;
    const questionType = question.type;

    switch (questionType) {
      case QuestionTypes.mcq: {
        const mcqQuestionData = question;
        sendToWebview(
          Messages.McqQuestion(
            workspaceLocation,
            `assessment${assessment.id}`,
            mcqQuestionData.id,
            chapter,
            mcqQuestionData.choices.map(choice => choice.content),
          ),
        );
        break;
      }
      case QuestionTypes.programming || QuestionTypes.voting: {
        const prepend = question.prepend;
        const code = question.answer ?? question.solutionTemplate;
        const breakpoints = editorTabs[0]?.breakpoints ?? [];
        sendToWebview(
          Messages.NewEditor(
            workspaceLocation,
            `assessment${assessment.id}`,
            props.questionId,
            chapter,
            prepend,
            code,
            breakpoints,
          ),
        );
        break;
      }
    }
    if (options.editorValue) {
      // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
      handleEditorValueChange(0, options.editorValue);
    } else {
      handleEditorValueChange(0, '');
    }
  };

  /**
   * Once there is an update (due to the assessment being fetched), check
   * if a workspace reset is needed.
   */
  useEffect(() => {
    checkWorkspaceReset();
  });

  /**
   * Handles toggling enabling and disabling token counter depending on assessment properties
   */
  useEffect(() => {
    if (assessment?.hasTokenCounter) {
      handleEnableTokenCounter();
    } else {
      handleDisableTokenCounter();
    }
  }, [assessment?.hasTokenCounter, handleEnableTokenCounter, handleDisableTokenCounter]);

  /**
   * Handles toggling of relevant SideContentTabs when mobile breakpoint it hit
   */
  useEffect(() => {
    if (!selectedTab) {
      return;
    }

    if ((!isMobileBreakpoint || isVscode) && mobileOnlyTabIds.includes(selectedTab)) {
      setSelectedTab(SideContentType.questionOverview);
    }
  }, [isMobileBreakpoint, isVscode, props, selectedTab, setSelectedTab]);

  /* ==================
     onChange handlers
     ================== */
  const pushLog = useCallback((newInput: Input) => log(sessionId.current, newInput), []);

  const onChangeMethod = useCallback(
    (newCode: string, delta: CodeDelta) => {
      handleUpdateHasUnsavedChanges?.(true);
      // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
      handleEditorValueChange(0, newCode);

      const input: Input = {
        time: Date.now(),
        type: 'codeDelta',
        data: delta,
      };
      pushLog(input);
    },
    [handleUpdateHasUnsavedChanges, handleEditorValueChange, pushLog],
  );

  const onCursorChangeMethod = useCallback(
    (selection: Ace.Selection) => {
      const input: Input = {
        time: Date.now(),
        type: 'cursorPositionChange',
        data: selection.getCursor(),
      };
      pushLog(input);
    },
    [pushLog],
  );

  const onSelectionChangeMethod = useCallback(
    (selection: Ace.Selection) => {
      const range: SelectionRange = selection.getRange();
      const isBackwards: boolean = selection.isBackwards();
      if (!isEqual(range.start, range.end)) {
        const input: Input = {
          time: Date.now(),
          type: 'selectionRangeData',
          data: { range, isBackwards },
        };
        pushLog(input);
      }
    },
    [pushLog],
  );

  /**
   * handleEval used in both the Run button, and during 'shift-enter' in AceEditor
   *
   * However, AceEditor only binds commands on mount (https://github.com/securingsincity/react-ace/issues/684)
   * Thus, we use a mutable ref to overcome the stale closure problem
   */
  const activeTab = useRef(selectedTab);
  useEffect(() => {
    activeTab.current = selectedTab;
  }, [selectedTab]);
  const handleEval = useCallback(() => {
    // Run testcases when the autograder tab is selected
    if (activeTab.current === SideContentType.autograder) {
      handleRunAllTestcases();
    } else {
      handleEditorEval();
    }

    const input: Input = {
      time: Date.now(),
      type: 'keyboardCommand',
      data: KeyboardCommand.run,
    };
    pushLog(input);
  }, [handleEditorEval, handleRunAllTestcases, pushLog]);

  /**
   * sideContentProps() will only be called when assessment is not undefined
   * (see 'Rendering Logic' below), thus it is okay to use assessment!
   */
  const sideContentProps: (p: AssessmentWorkspaceProps, q: number) => SideContentProps = (
    props: AssessmentWorkspaceProps,
    questionId: number,
  ) => {
    const question = assessment!.questions[questionId];
    const isGraded = question.grader !== undefined;
    const isTeamAssessment =
      assessmentOverview !== undefined ? assessmentOverview.maxTeamSize > 1 : false;
    const isContestVoting = question?.type === QuestionTypes.voting;
    const isPublished = assessmentOverview?.isPublished;
    const handleContestEntryClick = (_submissionId: number, answer: string) => {
      // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
      handleEditorValueChange(0, answer);
      // Hacky way to view the editor, might cause issues
      const breakpoints = editorTabs[0]?.breakpoints ?? [];
      sendToWebview(
        Messages.NewEditor(
          workspaceLocation,
          `submission${_submissionId}`,
          questionId,
          question.library.chapter,
          '',
          answer,
          breakpoints,
        ),
      );
      //
    };

    const tabs: SideContentTab[] = [
      {
        label: `Question ${questionId + 1}`,
        iconName: IconNames.NINJA,
        body: <Markdown content={question.content} />,
        id: SideContentType.questionOverview,
      },
    ];

    if (isTeamAssessment) {
      tabs.push({
        label: `Team`,
        iconName: IconNames.PEOPLE,
        body: (
          <div>
            {teamFormationOverview === undefined ? (
              'You are not assigned to any team!'
            ) : (
              <div>
                Your teammates for this assessment:{' '}
                {teamFormationOverview.studentNames.map((name: string, index: number) => (
                  <span key={index}>
                    {index > 0 ? ', ' : ''}
                    {name}
                  </span>
                ))}
              </div>
            )}
          </div>
        ),
      });
    }

    if (isContestVoting) {
      tabs.push(
        {
          label: `Contest Voting Briefing`,
          iconName: IconNames.BRIEFCASE,
          body: <Markdown content={assessment!.longSummary} />,
          id: SideContentType.briefing,
        },
        {
          label: 'Contest Voting',
          iconName: IconNames.NEW_LAYERS,
          body: (
            <SideContentContestVotingContainer
              canSave={props.canSave}
              handleSave={votingSubmission =>
                handleSave((question as IContestVotingQuestion).id, votingSubmission)
              }
              handleContestEntryClick={handleContestEntryClick}
              contestEntries={(question as IContestVotingQuestion)?.contestEntries ?? []}
            />
          ),
          id: SideContentType.contestVoting,
        },
      );
      if (isPublished) {
        tabs.push(
          {
            label: 'Score Leaderboard',
            iconName: IconNames.CROWN,
            body: (
              <SideContentContestLeaderboard
                handleContestEntryClick={handleContestEntryClick}
                orderedContestEntries={(question as IContestVotingQuestion)?.scoreLeaderboard ?? []}
                leaderboardType={SideContentType.scoreLeaderboard}
              />
            ),
            id: SideContentType.scoreLeaderboard,
          },
          {
            label: 'Popular Vote Leaderboard',
            iconName: IconNames.PEOPLE,
            body: (
              <SideContentContestLeaderboard
                handleContestEntryClick={handleContestEntryClick}
                orderedContestEntries={
                  (question as IContestVotingQuestion)?.popularVoteLeaderboard ?? []
                }
                leaderboardType={SideContentType.popularVoteLeaderboard}
              />
            ),
            id: SideContentType.popularVoteLeaderboard,
          },
        );
      }
    } else {
      tabs.push(
        {
          label: `Briefing`,
          iconName: IconNames.BRIEFCASE,
          body: <Markdown className="sidecontent-overview" content={assessment!.longSummary} />,
          id: SideContentType.briefing,
        },
        {
          label: `Documentation`,
          iconName: IconNames.MANUAL,
          body: <SideContentDocumentation workspaceLocation={workspaceLocation} />,
          id: SideContentType.documentation,
        },
        {
          label: `Autograder`,
          iconName: IconNames.AIRPLANE,
          body: (
            <SideContentAutograder
              testcases={editorTestcases}
              autogradingResults={
                // Display autograding results if assessment has been graded by an avenger, OR does not need to be manually graded
                isGraded || !props.assessmentConfiguration.isManuallyGraded
                  ? autogradingResults
                  : []
              }
              handleTestcaseEval={handleTestcaseEval}
              workspaceLocation="assessment"
            />
          ),
          id: SideContentType.autograder,
        },
      );
    }

    if (isGraded) {
      tabs.push({
        label: `Report Card`,
        iconName: IconNames.TICK,
        body: (
          <AssessmentWorkspaceGradingResult
            graderName={question.grader!.name}
            gradedAt={question.gradedAt!}
            xp={question.xp}
            maxXp={question.maxXp}
            comments={question.comments}
          />
        ),
        id: SideContentType.grading,
      });
    }

    const onChangeTabs = (
      newTabId: SideContentTabId,
      prevTabId: SideContentTabId,
      event: React.MouseEvent<HTMLElement>,
    ) => {
      if (newTabId === prevTabId) {
        return;
      }
      setSelectedTab(newTabId);
    };

    return {
      selectedTabId: selectedTab,
      tabs: {
        leadingTabs: tabs,
        trailingTabs: [],
      },
      onChange: onChangeTabs,
      workspaceLocation,
    };
  };

  /**
   * controlBarProps() will only be called when assessment is not undefined
   * (see 'Rendering Logic' below), thus it is okay to use assessment!
   */
  const controlBarProps: (q: number) => ControlBarProps = (questionId: number) => {
    const listingPath = `/courses/${courseId}/${assessmentTypeLink(assessment!.type)}`;
    const assessmentWorkspacePath = listingPath + `/${assessment!.id.toString()}`;

    const questions = assessment!.questions;
    const question = questions[questionId];
    const questionProgress: [number, number] = [questionId + 1, questions.length];

    const onClickPrevious = () => {
      navigate(assessmentWorkspacePath + `/${(questionId - 1).toString()}`);
      setSelectedTab(SideContentType.questionOverview);
    };
    const onClickNext = () => {
      navigate(assessmentWorkspacePath + `/${(questionId + 1).toString()}`);
      setSelectedTab(SideContentType.questionOverview);
    };
    const onClickReturn = () => navigate(listingPath);
    const onClickSubmit = () => {
      dispatch(SessionActions.submitAssessment(assessment.id));
      setIsSubmitted(true);
    };

    const onClickSave = () => {
      if (isSaving) {
        return;
      }
      setIsSaving(true);
      if (isTeamAssessment) {
        checkLastModified();
      } else {
        saveClick(false);
      }
      setTimeout(() => {
        setIsSaving(false);
      }, SAVE_BUTTON_RESET_DELAY_MS);
    };

    const checkLastModified = () => {
      const isTeamAssessment: boolean = assessmentOverview?.maxTeamSize !== 1;
      if (isTeamAssessment && question.type === QuestionTypes.programming) {
        handleCheckLastModifiedAt(question.id, question.lastModifiedAt, saveClick);
      }
    };

    const saveClick = async (modified: boolean) => {
      const isTeamAssessment: boolean = assessmentOverview?.maxTeamSize !== 1;
      if (isTeamAssessment && question.type === QuestionTypes.programming) {
        if (modified) {
          const confirm = await showSimpleConfirmDialog({
            contents: (
              <>
                <p>Save answer?</p>
                <p>Note: The changes made by your teammate will be lost.</p>
              </>
            ),
            positiveIntent: 'danger',
            positiveLabel: 'Save',
          });

          if (!confirm) {
            return;
          }
        }
      }
      // TODO: Hardcoded to make use of the first editor tab. Rewrite after editor tabs are added.
      handleSave(question.id, editorTabs[0].value);
      setTimeout(() => {
        handleAssessmentFetch(props.assessmentId);
      }, ASSESSMENT_REFRESH_DELAY_MS);
    };

    const onClickResetTemplate = () => {
      setShowResetTemplateOverlay(true);
    };

    // Perform question blocking - determine the highest question number previously accessed
    // by counting the number of questions that have a non-null answer
    const blockedQuestionId = questions.filter(qn => qn.answer !== null).length - 1;
    const isBlocked = questionId >= blockedQuestionId;
    const nextButton = (
      <ControlBarNextButton
        onClickNext={
          question.blocking
            ? onClickProgress(onClickNext, question, editorTestcases, isBlocked)
            : onClickNext
        }
        onClickReturn={
          question.blocking
            ? onClickProgress(onClickReturn, question, editorTestcases, isBlocked)
            : onClickReturn
        }
        onClickSubmit={
          question.blocking
            ? onClickProgress(onClickSubmit, question, editorTestcases, isBlocked)
            : onClickSubmit
        }
        questionProgress={questionProgress}
        key="next_question"
        submitOnFinish={assessment.isMinigame}
      />
    );

    const previousButton = (
      <ControlBarPreviousButton
        onClick={onClickPrevious}
        questionProgress={questionProgress}
        key="previous_question"
      />
    );

    const questionView = (
      <ControlBarQuestionViewButton questionProgress={questionProgress} key="question_view" />
    );

    const resetButton =
      question.type !== QuestionTypes.mcq ? (
        <ControlBarResetButton onClick={onClickResetTemplate} key="reset_template" />
      ) : null;

    const runButton = (
      <ControlBarRunButton
        isEntrypointFileDefined={activeEditorTabIndex !== null}
        handleEditorEval={handleEval}
        key="run"
      />
    );

    const isTeamAssessment: boolean = assessmentOverview
      ? assessmentOverview.maxTeamSize !== 1
      : false;

    const isAutosaveEnabled = assessmentOverview ? assessmentOverview.isAutosaveEnabled : false;

    const showSaveButton =
      question.type === QuestionTypes.programming && (isTeamAssessment || !isAutosaveEnabled);

    const saveButton = showSaveButton ? (
      <ControlBarSaveButton
        key="save"
        hasUnsavedChanges={hasUnsavedChanges}
        onClickSave={onClickSave}
        isDisabled={!props.canSave || (isTeamAssessment && !teamFormationOverview)}
      />
    ) : null;

    const versionHistoryButton =
      question.type !== QuestionTypes.mcq ? (
        <ControlBarVersionHistoryButton
          onClick={() => {
            handleFetchVersionHistory();
            handleToggleHistoryPanel();
          }}
          key="version_history"
        />
      ) : null;

    const saveStatusIndicator =
      question.type !== QuestionTypes.mcq && !isTeamAssessment && isAutosaveEnabled ? (
        <ControlBarSaveStatusIndicator saveStatus={saveStatus} key="save_status" />
      ) : null;

    const chapterSelect = <ControlBarChapterSelect disabled key="chapter" />;

    return {
      editorButtons:
        !isMobileBreakpoint || isVscode
          ? [
              runButton,
              saveButton,
              resetButton,
              versionHistoryButton,
              saveStatusIndicator,
              chapterSelect,
            ]
          : [saveButton, resetButton, versionHistoryButton, saveStatusIndicator],
      flowButtons: [previousButton, questionView, nextButton],
    };
  };

  const mobileSideContentProps: (q: number) => MobileSideContentProps = (questionId: number) => {
    const onChangeTabs = (
      newTabId: SideContentTabId,
      prevTabId: SideContentTabId,
      event: React.MouseEvent<HTMLElement>,
    ) => {
      if (newTabId === prevTabId) {
        return;
      }

      // Do nothing when clicking the mobile 'Run' tab while on the autograder tab.
      if (
        !(prevTabId === SideContentType.autograder && newTabId === SideContentType.mobileEditorRun)
      ) {
        setSelectedTab(newTabId);
      }
    };

    return {
      mobileControlBarProps: {
        ...controlBarProps(questionId),
      },
      ...sideContentProps(props, questionId),
      onChange: onChangeTabs,
      selectedTabId: selectedTab,
      handleEditorEval: handleEval,
    };
  };

  const replButtons = useMemo(() => {
    const clearButton = (
      <ControlBarClearButton
        handleReplOutputClear={() => dispatch(WorkspaceActions.clearReplOutput(workspaceLocation))}
        key="clear_repl"
      />
    );
    const evalButton = (
      <ControlBarEvalButton handleReplEval={handleReplEval} isRunning={isRunning} key="eval_repl" />
    );

    return [evalButton, clearButton];
  }, [dispatch, isRunning, handleReplEval]);

  const editorContainerHandlers = useMemo(() => {
    return {
      setActiveEditorTabIndex: (activeEditorTabIndex: number | null) =>
        dispatch(
          WorkspaceActions.updateActiveEditorTabIndex(workspaceLocation, activeEditorTabIndex),
        ),
      removeEditorTabByIndex: (editorTabIndex: number) =>
        dispatch(WorkspaceActions.removeEditorTab(workspaceLocation, editorTabIndex)),
      handlePromptAutocomplete: (
        row: number,
        col: number,
        callback: (error?: Error | null, completions?: Ace.Completion[]) => void,
      ) => dispatch(WorkspaceActions.promptAutocomplete(workspaceLocation, row, col, callback)),
    };
  }, [dispatch]);

  const replHandlers = useMemo(() => {
    return {
      handleBrowseHistoryDown: () =>
        dispatch(WorkspaceActions.browseReplHistoryDown(workspaceLocation)),
      handleBrowseHistoryUp: () =>
        dispatch(WorkspaceActions.browseReplHistoryUp(workspaceLocation)),
      handleReplValueChange: (newValue: string) =>
        dispatch(WorkspaceActions.updateReplValue(newValue, workspaceLocation)),
    };
  }, [dispatch]);

  const workspaceHandlers = useMemo(() => {
    return {
      handleSideContentHeightChange: (heightChange: number) =>
        dispatch(changeSideContentHeight(heightChange, workspaceLocation)),
    };
  }, [dispatch]);

  /* ===============
     Rendering Logic
     =============== */
  if (!assessment?.questions.length) {
    return (
      <NonIdealState
        className={classNames('WorkspaceParent', Classes.DARK)}
        description="Getting mission ready..."
        icon={<Spinner size={SpinnerSize.LARGE} />}
      />
    );
  }

  const overlay = (
    <Dialog className="assessment-briefing" isOpen={showOverlay}>
      <Card>
        <Markdown content={assessment.longSummary} />
        <Button
          className="assessment-briefing-button"
          onClick={() => setShowOverlay(false)}
          text="Continue"
        />
      </Card>
    </Dialog>
  );

  const submissionOverlay = (
    <Dialog className="assessment-briefing" isOpen={isSubmitted}>
      <Card>
        <Markdown
          content={`## ${assessment.type.substring(0, assessment.type.length - 1)} complete!
You've successfully submitted this ${assessment.type.substring(0, assessment.type.length - 1)}!
It is safe to close this window.`}
        />
      </Card>
    </Dialog>
  );

  const closeOverlay = () => setShowResetTemplateOverlay(false);
  const resetTemplateOverlay = (
    <Dialog
      className="assessment-reset"
      icon={IconNames.ERROR}
      isCloseButtonShown
      isOpen={showResetTemplateOverlay}
      onClose={closeOverlay}
      title="Confirmation: Reset editor?"
    >
      <DialogBody>
        <Markdown content="Are you sure you want to reset the template?" />
        <Markdown content="*Note: This will not affect your version history.*" />
      </DialogBody>
      <DialogFooter
        actions={
          <>
            <ControlButton label="Cancel" onClick={closeOverlay} options={{ variant: 'default' }} />
            <ControlButton
              label="Confirm"
              onClick={() => {
                closeOverlay();
                // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
                handleEditorValueChange(
                  0,
                  (assessment!.questions[questionId] as IProgrammingQuestion).solutionTemplate,
                );
                handleUpdateHasUnsavedChanges(true);
                if (isVscode) {
                  sendToWebview(
                    Messages.ResetEditor(
                      workspaceLocation,
                      (assessment!.questions[questionId] as IProgrammingQuestion).solutionTemplate,
                    ),
                  );
                }
              }}
              options={{ variant: 'default', intent: Intent.DANGER }}
            />
          </>
        }
      />
    </Dialog>
  );

  /* If questionId is out of bounds, set it to the max. */
  const questionId =
    props.questionId >= assessment.questions.length
      ? assessment.questions.length - 1
      : props.questionId;
  const question = assessment.questions[questionId];
  const editorContainerProps: NormalEditorContainerProps | undefined =
    question.type === QuestionTypes.programming || question.type === QuestionTypes.voting
      ? {
          editorVariant: 'normal',
          isFolderModeEnabled,
          activeEditorTabIndex,
          setActiveEditorTabIndex: editorContainerHandlers.setActiveEditorTabIndex,
          removeEditorTabByIndex: editorContainerHandlers.removeEditorTabByIndex,
          editorTabs: editorTabs.map(convertEditorTabStateToProps),
          editorSessionId: '',
          sessionDetails: null,
          handleEditorEval: handleEval,
          handleEditorValueChange: handleEditorValueChange,
          handleUpdateHasUnsavedChanges: handleUpdateHasUnsavedChanges,
          handleEditorUpdateBreakpoints: handleEditorUpdateBreakpoints,
          handlePromptAutocomplete: editorContainerHandlers.handlePromptAutocomplete,
          onChange: onChangeMethod,
          onCursorChange: onCursorChangeMethod,
          onSelectionChange: onSelectionChangeMethod,
        }
      : undefined;
  const mcqProps = {
    mcq: question as IMCQQuestion,
    handleMCQSubmit: (option: number) => handleSave(assessment!.questions[questionId].id, option),
  };
  const replProps = {
    handleBrowseHistoryDown: replHandlers.handleBrowseHistoryDown,
    handleBrowseHistoryUp: replHandlers.handleBrowseHistoryUp,
    handleReplEval: handleReplEval,
    handleReplValueChange: replHandlers.handleReplValueChange,
    output: output,
    replValue: replValue,
    replButtons: replButtons,
  };
  const sideBarProps = {
    tabs: [],
  };
  const workspaceProps: WorkspaceProps = {
    controlBarProps: controlBarProps(questionId),
    editorContainerProps: editorContainerProps,
    handleSideContentHeightChange: workspaceHandlers.handleSideContentHeightChange,
    hasUnsavedChanges: hasUnsavedChanges,
    mcqProps: mcqProps,
    sideBarProps: sideBarProps,
    sideContentProps: sideContentProps(props, questionId),
    replProps: replProps,
  };
  const mobileWorkspaceProps: MobileWorkspaceProps = {
    editorContainerProps: editorContainerProps,
    hasUnsavedChanges: hasUnsavedChanges,
    mcqProps: mcqProps,
    replProps: replProps,
    sideBarProps: sideBarProps,
    mobileSideContentProps: mobileSideContentProps(questionId),
  };
  return (
    <div className={classNames('WorkspaceParent', Classes.DARK)}>
      {submissionOverlay}
      {overlay}
      {resetTemplateOverlay}
      <VersionHistoryPanel
        versions={versionHistory.versions}
        currentCode={editorTabs[activeEditorTabIndex ?? 0]?.value ?? ''}
        isOpen={versionHistory.isHistoryPanelOpen}
        isLoading={versionHistory.isLoading}
        selectedVersion={versionHistory.selectedVersion}
        selectedVersionCode={versionHistory.selectedVersionCode}
        isLoadingCode={versionHistory.isLoadingCode}
        onClose={handleToggleHistoryPanel}
        onSelectVersion={handleSelectVersion}
        onRestore={handleRestoreVersion}
        onRename={handleNameVersion}
      />
      {isVscode || !isMobileBreakpoint ? (
        <Workspace {...workspaceProps} />
      ) : (
        <MobileWorkspace {...mobileWorkspaceProps} />
      )}
    </div>
  );
}

export default AssessmentWorkspace;
