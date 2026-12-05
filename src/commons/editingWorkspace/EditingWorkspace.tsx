import {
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
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';

import SessionActions from '../application/actions/SessionActions';
import type {
  Assessment,
  AssessmentOverview,
  IMCQQuestion,
  IProgrammingQuestion,
  Question,
  Testcase,
} from '../assessment/AssessmentTypes';
import { QuestionTypes } from '../assessment/AssessmentTypes';
import type { ControlBarProps } from '../controlBar/ControlBar';
import ControlBarClearButton from '../controlBar/ControlBarClearButton';
import ControlBarEvalButton from '../controlBar/ControlBarEvalButton';
import ControlBarNextButton from '../controlBar/ControlBarNextButton';
import ControlBarPreviousButton from '../controlBar/ControlBarPreviousButton';
import ControlBarQuestionViewButton from '../controlBar/ControlBarQuestionViewButton';
import ControlBarResetButton from '../controlBar/ControlBarResetButton';
import ControlBarRunButton from '../controlBar/ControlBarRunButton';
import ControlBarSaveButton from '../controlBar/ControlBarSaveButton';
import ControlBarToggleEditModeButton from '../controlBar/ControlBarToggleEditModeButton';
import { AutograderTab } from '../editingWorkspaceSideContent/EditingWorkspaceSideContentAutograderTab';
import DeploymentTab from '../editingWorkspaceSideContent/EditingWorkspaceSideContentDeploymentTab';
import GradingTab from '../editingWorkspaceSideContent/EditingWorkspaceSideContentGradingTab';
import ManageQuestionTab from '../editingWorkspaceSideContent/EditingWorkspaceSideContentManageQuestionTab';
import MCQQuestionTemplateTab from '../editingWorkspaceSideContent/EditingWorkspaceSideContentMcqQuestionTemplateTab';
import ProgrammingQuestionTemplateTab from '../editingWorkspaceSideContent/EditingWorkspaceSideContentProgrammingQuestionTemplateTab';
import { TextAreaContent } from '../editingWorkspaceSideContent/EditingWorkspaceSideContentTextAreaContent';
import { convertEditorTabStateToProps } from '../editor/editorTabs';
import type { SideContentProps } from '../sideContent/SideContent';
import { changeSideContentHeight, resetSideContent } from '../sideContent/SideContentActions';
import { useSideContent } from '../sideContent/SideContentHelper';
import type { SideContentTab } from '../sideContent/SideContentTypes';
import { SideContentType } from '../sideContent/SideContentTypes';
import ControlButton from '../ui/ControlButton';
import Markdown from '../ui/Markdown';
import Workspace, { type WorkspaceProps } from '../workspace/Workspace';
import WorkspaceActions from '../workspace/WorkspaceActions';
import type { WorkspaceLocation, WorkspaceState } from '../workspace/WorkspaceTypes';
import {
  retrieveLocalAssessment,
  storeLocalAssessment,
  storeLocalAssessmentOverview,
} from '../XMLParser/XMLParserHelper';

export type EditingWorkspaceProps = {
  assessmentId: number;
  questionId: number;
  assessmentOverview: AssessmentOverview;
  updateAssessmentOverview: (overview: AssessmentOverview) => void;
  notAttempted: boolean;
  closeDate: string;
};

const workspaceLocation = 'assessment' satisfies WorkspaceLocation;

function EditingWorkspace(props: EditingWorkspaceProps) {
  const [assessment, setAssessment] = useState(retrieveLocalAssessment);
  const [editingMode, setEditingMode] = useState('question');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showResetTemplateOverlay, setShowResetTemplateOverlay] = useState(false);
  const [originalMaxXp, setOriginalMaxXp] = useState(
    () => assessment?.questions.reduce((total, question) => total + question.maxXp, 0) ?? 0,
  );
  const navigate = useNavigate();

  const {
    isFolderModeEnabled,
    activeEditorTabIndex,
    editorTabs,
    isRunning,
    output,
    replValue,
    currentAssessment: storedAssessmentId,
    currentQuestion: storedQuestionId,
  } = useAppSelector(store => store.workspaces[workspaceLocation]);

  const { selectedTab } = useSideContent(workspaceLocation);

  const dispatch = useAppDispatch();
  const {
    handleBrowseHistoryDown,
    handleBrowseHistoryUp,
    handleEditorEval,
    handleEditorValueChange,
    handleEditorUpdateBreakpoints,
    handleReplEval,
    handleReplOutputClear,
    handleReplValueChange,
    handleResetWorkspace,
    handleUpdateWorkspace,
    handleSubmitAnswer,
    handleSideContentHeightChange,
    handleUpdateHasUnsavedChanges,
    handleUpdateCurrentAssessmentId,
    handlePromptAutocomplete,
    setActiveEditorTabIndex,
    removeEditorTabByIndex,
  } = useMemo(() => {
    return {
      handleBrowseHistoryDown: () =>
        dispatch(WorkspaceActions.browseReplHistoryDown(workspaceLocation)),
      handleBrowseHistoryUp: () =>
        dispatch(WorkspaceActions.browseReplHistoryUp(workspaceLocation)),
      handleEditorEval: () => dispatch(WorkspaceActions.evalEditor(workspaceLocation)),
      handleEditorValueChange: (editorTabIndex: number, newEditorValue: string) =>
        dispatch(
          WorkspaceActions.updateEditorValue(workspaceLocation, editorTabIndex, newEditorValue),
        ),
      handleEditorUpdateBreakpoints: (editorTabIndex: number, newBreakpoints: string[]) =>
        dispatch(
          WorkspaceActions.setEditorBreakpoint(workspaceLocation, editorTabIndex, newBreakpoints),
        ),
      handleReplEval: () => dispatch(WorkspaceActions.evalRepl(workspaceLocation)),
      handleReplOutputClear: () => dispatch(WorkspaceActions.clearReplOutput(workspaceLocation)),
      handleReplValueChange: (newValue: string) =>
        dispatch(WorkspaceActions.updateReplValue(newValue, workspaceLocation)),
      handleResetWorkspace: (options: Partial<WorkspaceState>) =>
        dispatch(WorkspaceActions.resetWorkspace(workspaceLocation, options)),
      handleUpdateWorkspace: (options: Partial<WorkspaceState>) =>
        dispatch(WorkspaceActions.updateWorkspace(workspaceLocation, options)),
      handleSubmitAnswer: (id: number, answer: string | number) =>
        dispatch(SessionActions.submitAnswer(id, answer)),
      handleSideContentHeightChange: (heightChange: number) =>
        dispatch(changeSideContentHeight(heightChange, workspaceLocation)),
      handleUpdateHasUnsavedChanges: (hasUnsavedChanges: boolean) =>
        dispatch(WorkspaceActions.updateHasUnsavedChanges(workspaceLocation, hasUnsavedChanges)),
      handleUpdateCurrentAssessmentId: (assessmentId: number, questionId: number) =>
        dispatch(WorkspaceActions.updateCurrentAssessmentId(assessmentId, questionId)),
      handlePromptAutocomplete: (
        row: number,
        col: number,
        callback: (error?: Error | null, completions?: Ace.Completion[]) => void,
      ) => dispatch(WorkspaceActions.promptAutocomplete(workspaceLocation, row, col, callback)),
      setActiveEditorTabIndex: (activeEditorTabIndex: number | null) =>
        dispatch(
          WorkspaceActions.updateActiveEditorTabIndex(workspaceLocation, activeEditorTabIndex),
        ),
      removeEditorTabByIndex: (editorTabIndex: number) =>
        dispatch(WorkspaceActions.removeEditorTab(workspaceLocation, editorTabIndex)),
    };
  }, [dispatch]);

  // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
  const handleFirstEditorValueChange = useCallback(
    (newEditorValue: string) => handleEditorValueChange(0, newEditorValue),
    [handleEditorValueChange],
  );

  /* If questionId is out of bounds, set it within range. */
  const formatedQuestionId = () => {
    let questionId = props.questionId;
    if (questionId < 0) {
      questionId = 0;
    } else if (questionId >= assessment!.questions.length) {
      questionId = assessment!.questions.length - 1;
    }
    return questionId;
  };

  // Clear out any module tabs left over from the previous question.
  const clearSideContent = () => dispatch(resetSideContent(workspaceLocation));

  const resetWorkspaceValues = () => {
    const question: Question = assessment!.questions[formatedQuestionId()];
    let editorValue: string;
    let programPrependValue = '';
    let programPostpendValue = '';
    if (question.type === QuestionTypes.programming) {
      if (question.editorValue) {
        editorValue = question.editorValue;
      } else {
        editorValue = (question as IProgrammingQuestion).solutionTemplate as string;
      }
      programPrependValue = (question as IProgrammingQuestion).prepend;
      programPostpendValue = (question as IProgrammingQuestion).postpend;
    } else {
      editorValue = '//If you see this, this is a bug. Please report bug.';
    }

    handleResetWorkspace({
      // TODO: Hardcoded to make use of the first editor tab. Rewrite after editor tabs are added.
      editorTabs: [
        {
          value: editorValue,
          highlightedLines: [],
          breakpoints: [],
        },
      ],
      programPrependValue,
      programPostpendValue,
    });
    // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
    handleEditorValueChange(0, editorValue);
  };

  const getMaxXp = () => {
    let xp = 0;
    const questions = assessment!.questions;
    for (const question of questions) {
      xp += question.maxXp;
    }
    return xp as number;
  };

  /**
   * Checks if there is a need to reset the workspace, then executes
   * a dispatch (in the props) if needed.
   */
  function checkWorkspaceReset() {
    /* Don't reset workspace if assessment not fetched yet. */
    if (!assessment || assessment.questions.length === 0) {
      return;
    }

    /* Reset assessment if it has changed.*/
    const assessmentId = -1;
    const questionId = formatedQuestionId();

    if (storedAssessmentId !== assessmentId || storedQuestionId !== questionId) {
      resetWorkspaceValues();
      handleUpdateCurrentAssessmentId(assessmentId, questionId);
      handleUpdateHasUnsavedChanges(false);
      clearSideContent();
    }
  }

  if (
    assessment &&
    assessment.questions.length > 0 &&
    hasUnsavedChanges &&
    (storedAssessmentId !== -1 || storedQuestionId !== formatedQuestionId())
  ) {
    setAssessment(retrieveLocalAssessment());
    setHasUnsavedChanges(false);
  }

  /**
   * After mounting (either an older copy of the assessment
   * or a loading screen), try to fetch a newer assessment,
   * and show the briefing.
   */
  useEffect(() => {
    if (assessment) {
      resetWorkspaceValues();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Once there is an update (due to the assessment being fetched), check
   * if a workspace reset is needed.
   */
  useEffect(() => checkWorkspaceReset());

  if (assessment === null || assessment!.questions.length === 0) {
    return (
      <NonIdealState
        className={classNames('WorkspaceParent', Classes.DARK)}
        description="Getting mission ready..."
        icon={<Spinner size={SpinnerSize.LARGE} />}
      />
    );
  }

  /**
   * Resets to last save.
   */
  const resetTemplateOverlay = () => (
    <Dialog
      className="assessment-reset"
      icon={IconNames.ERROR}
      isCloseButtonShown
      isOpen={showResetTemplateOverlay}
      title="Confirmation: Reset editor?"
    >
      <DialogBody>
        <Markdown content="Are you sure you want to reset to your last save?" />
      </DialogBody>
      <DialogFooter
        actions={
          <>
            <ControlButton
              label="Cancel"
              onClick={() => setShowResetTemplateOverlay(false)}
              options={{ variant: 'default' }}
            />
            <ControlButton
              label="Confirm"
              onClick={() => {
                const assessment = retrieveLocalAssessment()!;
                setAssessment(assessment);
                setHasUnsavedChanges(false);
                setShowResetTemplateOverlay(false);
                setOriginalMaxXp(getMaxXp());
                clearSideContent();
                resetWorkspaceValues();
              }}
              options={{ variant: 'default', intent: Intent.DANGER }}
            />
          </>
        }
      />
    </Dialog>
  );

  const handleTestcaseEval = (testcase: Testcase) => {
    const editorTestcases = [testcase];
    handleUpdateWorkspace({ editorTestcases });
    dispatch(WorkspaceActions.evalTestcase(workspaceLocation, 0));
  };

  const handleRunAllTestcases = () => {
    const question = assessment!.questions[formatedQuestionId()] as IProgrammingQuestion;
    const editorTestcases = question.testcases.concat(question.testcasesPrivate ?? []);
    handleUpdateWorkspace({ editorTestcases });
    dispatch(WorkspaceActions.runAllTestcases(workspaceLocation));
  };

  // Run all testcases (instead of just evaluating the editor) when the Run button/shift-enter
  // is used while the Autograder tab is active - matches AssessmentWorkspace/GradingWorkspace.
  const handleEval = () => {
    if (selectedTab === SideContentType.editorAutograder) {
      handleRunAllTestcases();
    } else {
      handleEditorEval();
    }
  };

  const handleSave = () => {
    // TODO: Hardcoded to make use of the first editor tab. Rewrite after editor tabs are added.
    const questionId = formatedQuestionId();
    const updatedAssessment = {
      ...assessment!,
      questions: assessment!.questions.map((question, index) =>
        index === questionId ? { ...question, editorValue: editorTabs[0].value } : question,
      ),
    };
    setAssessment(updatedAssessment);
    setHasUnsavedChanges(false);
    storeLocalAssessment(updatedAssessment);
    handleSaveXp();
  };

  const handleSaveXp = () => {
    const curXp = getMaxXp();
    const changeXp = curXp - originalMaxXp;
    if (changeXp !== 0) {
      const overview = { ...props.assessmentOverview, maxXp: curXp };
      setOriginalMaxXp(curXp);
      props.updateAssessmentOverview(overview);
      storeLocalAssessmentOverview(overview);
    }
  };
  const updateEditAssessmentState = (assessmentVal: Assessment) => {
    setAssessment(assessmentVal);
    setHasUnsavedChanges(true);
  };

  const updateAndSaveAssessment = (assessmentVal: Assessment) => {
    setAssessment(assessmentVal);
    clearSideContent();
    handleSave();
    resetWorkspaceValues();
  };

  const toggleEditingMode = () => {
    const toggle = editingMode === 'question' ? 'global' : 'question';
    setEditingMode(toggle);
  };

  /** Pre-condition: IAssessment has been loaded */
  const sideContentProps: (p: EditingWorkspaceProps, q: number) => SideContentProps = (
    props: EditingWorkspaceProps,
    questionId: number,
  ) => {
    const currentAssessment = assessment!;
    let tabs: SideContentTab[];
    if (editingMode === 'question') {
      const qnType = currentAssessment!.questions[props.questionId].type;
      const questionTemplateTab =
        qnType === 'mcq' ? (
          <MCQQuestionTemplateTab
            assessment={currentAssessment}
            questionId={questionId}
            updateAssessment={updateEditAssessmentState}
          />
        ) : (
          <ProgrammingQuestionTemplateTab
            assessment={currentAssessment}
            questionId={questionId}
            updateAssessment={updateEditAssessmentState}
            // TODO: Hardcoded to make use of the first editor tab. Refactoring is needed for this workspace to enable Folder mode.
            editorValue={editorTabs[0].value}
            handleEditorValueChange={handleFirstEditorValueChange}
            handleUpdateWorkspace={handleUpdateWorkspace}
          />
        );

      tabs = [
        {
          label: `Question ${questionId + 1}`,
          iconName: IconNames.NINJA,
          body: (
            <TextAreaContent
              assessment={currentAssessment}
              path={['questions', questionId, 'content']}
              updateAssessment={updateEditAssessmentState}
            />
          ),
          id: SideContentType.editorQuestionOverview,
        },
        {
          label: `Question Template`,
          iconName: IconNames.DOCUMENT,
          body: questionTemplateTab,
          id: SideContentType.editorQuestionTemplate,
        },
        {
          label: `Manage Local Deployment`,
          iconName: IconNames.HOME,
          body: (
            <DeploymentTab
              assessment={currentAssessment}
              label={'Question Specific'}
              pathToLibrary={['questions', questionId, 'library']}
              updateAssessment={updateEditAssessmentState}
              isOptionalDeployment
            />
          ),
          id: SideContentType.editorLocalDeployment,
        },
        {
          label: `Manage Local Grader Deployment`,
          iconName: IconNames.CONFIRM,
          body: (
            <DeploymentTab
              assessment={currentAssessment}
              label={'Question Specific Grader'}
              pathToLibrary={['questions', questionId, 'graderLibrary']}
              pathToCopy={['questions', questionId, 'library']}
              updateAssessment={updateEditAssessmentState}
              isOptionalDeployment
            />
          ),
          id: SideContentType.editorLocalGraderDeployment,
        },
        {
          label: `Grading`,
          iconName: IconNames.TICK,
          body: (
            <GradingTab
              assessment={currentAssessment}
              path={['questions', questionId]}
              updateAssessment={updateEditAssessmentState}
            />
          ),
          id: SideContentType.editorGrading,
        },
      ];
      if (qnType === 'programming') {
        tabs.push({
          label: `Autograder`,
          iconName: IconNames.AIRPLANE,
          body: (
            <AutograderTab
              assessment={currentAssessment}
              questionId={questionId}
              handleTestcaseEval={handleTestcaseEval}
              updateAssessment={updateEditAssessmentState}
            />
          ),
          id: SideContentType.editorAutograder,
        });
      }
    } else {
      tabs = [
        {
          label: `${currentAssessment!.type} Briefing`,
          iconName: IconNames.BRIEFCASE,
          body: (
            <TextAreaContent
              assessment={currentAssessment}
              path={['longSummary']}
              updateAssessment={updateEditAssessmentState}
            />
          ),
          id: SideContentType.editorBriefing,
        },
        {
          label: `Manage Question`,
          iconName: IconNames.WRENCH,
          body: (
            <ManageQuestionTab
              assessment={currentAssessment}
              hasUnsavedChanges={hasUnsavedChanges}
              questionId={questionId}
              updateAssessment={updateAndSaveAssessment}
            />
          ),
          id: SideContentType.editorManageQuestion,
        },
        {
          label: `Manage Global Deployment`,
          iconName: IconNames.GLOBE,
          body: (
            <DeploymentTab
              assessment={currentAssessment}
              label={'Global'}
              pathToLibrary={['globalDeployment']}
              updateAssessment={updateEditAssessmentState}
              isOptionalDeployment={false}
            />
          ),
          id: SideContentType.editorGlobalDeployment,
        },
        {
          label: `Manage Global Grader Deployment`,
          iconName: IconNames.CONFIRM,
          body: (
            <DeploymentTab
              assessment={currentAssessment}
              label={'Global Grader'}
              pathToLibrary={['graderDeployment']}
              updateAssessment={updateEditAssessmentState}
              isOptionalDeployment
            />
          ),
          id: SideContentType.editorGlobalGraderDeployment,
        },
      ];
    }

    return {
      tabs: { leadingTabs: tabs, trailingTabs: [] },
      workspaceLocation,
    };
  };

  /** Pre-condition: IAssessment has been loaded */
  const controlBarProps: (q: number) => ControlBarProps = (questionId: number) => {
    const listingPath = '/mission-control';
    const assessmentWorkspacePath = listingPath + `/${assessment!.id.toString()}`;
    const questionProgress: [number, number] = [questionId + 1, assessment!.questions.length];

    const onClickPrevious = () =>
      navigate(assessmentWorkspacePath + `/${(questionId - 1).toString()}`);
    const onClickNext = () => navigate(assessmentWorkspacePath + `/${(questionId + 1).toString()}`);
    const onClickReturn = () => navigate(listingPath);

    const onClickResetTemplate = () => {
      setShowResetTemplateOverlay(() => hasUnsavedChanges);
    };

    const nextButton = (
      <ControlBarNextButton
        onClickNext={onClickNext}
        onClickReturn={onClickReturn}
        questionProgress={questionProgress}
        key="next_question"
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

    const resetButton = (
      <ControlBarResetButton onClick={onClickResetTemplate} key="reset_template" />
    );

    const runButton = (
      <ControlBarRunButton
        isEntrypointFileDefined={activeEditorTabIndex !== null}
        handleEditorEval={handleEval}
        key="run"
      />
    );

    const saveButton = (
      <ControlBarSaveButton
        hasUnsavedChanges={hasUnsavedChanges}
        onClickSave={handleSave}
        key="save"
      />
    );

    const toggleEditModeButton = (
      <ControlBarToggleEditModeButton
        editingMode={editingMode}
        toggleEditMode={toggleEditingMode}
        key="toggle_edit_mode"
      />
    );

    return {
      editorButtons: [runButton, saveButton, resetButton],
      flowButtons: [previousButton, questionView, nextButton],
      editingWorkspaceButtons: [toggleEditModeButton],
    };
  };

  function replButtons() {
    const clearButton = (
      <ControlBarClearButton handleReplOutputClear={handleReplOutputClear} key="clear_repl" />
    );

    const evalButton = (
      <ControlBarEvalButton handleReplEval={handleReplEval} isRunning={isRunning} key="eval_repl" />
    );

    return [evalButton, clearButton];
  }

  const questionId = formatedQuestionId();
  const question: Question = assessment.questions[questionId];

  const workspaceProps: WorkspaceProps = {
    controlBarProps: controlBarProps(questionId),
    editorContainerProps:
      question.type === QuestionTypes.programming
        ? {
            editorVariant: 'normal',
            isFolderModeEnabled,
            activeEditorTabIndex,
            setActiveEditorTabIndex,
            removeEditorTabByIndex,
            editorTabs: editorTabs
              .map(convertEditorTabStateToProps)
              .map((editorTabStateProps, index) => {
                // TODO: Hardcoded to make use of the first editor tab. Rewrite after editor tabs are added.
                //       Specifically, need to update questions such that they can span multiple files.
                if (index !== 0) {
                  return editorTabStateProps;
                }
                return {
                  ...editorTabStateProps,
                  editorValue:
                    editorTabStateProps.editorValue ||
                    question.editorValue ||
                    (question as IProgrammingQuestion).solutionTemplate,
                };
              }),
            editorSessionId: '',
            sessionDetails: null,
            handleEditorEval: handleEval,
            handleEditorValueChange: handleEditorValueChange,
            handleEditorUpdateBreakpoints: handleEditorUpdateBreakpoints,
            handleUpdateHasUnsavedChanges: handleUpdateHasUnsavedChanges,
            handlePromptAutocomplete: handlePromptAutocomplete,
          }
        : undefined,
    handleSideContentHeightChange: handleSideContentHeightChange,
    hasUnsavedChanges: hasUnsavedChanges,
    mcqProps: {
      mcq: question as IMCQQuestion,
      handleMCQSubmit: (option: number) =>
        handleSubmitAnswer(assessment!.questions[questionId].id, option),
    },
    sideBarProps: {
      tabs: [],
    },
    sideContentProps: sideContentProps(props, questionId),
    replProps: {
      handleBrowseHistoryDown: handleBrowseHistoryDown,
      handleBrowseHistoryUp: handleBrowseHistoryUp,
      handleReplEval: handleReplEval,
      handleReplValueChange: handleReplValueChange,
      output: output,
      replValue: replValue,
      replButtons: replButtons(),
    },
  };
  return (
    <div className={classNames('WorkspaceParent', Classes.DARK)}>
      {resetTemplateOverlay()}
      <Workspace {...workspaceProps} />
    </div>
  );
}

export default EditingWorkspace;
