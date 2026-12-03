import type { ILanguageDefinition } from '@sourceacademy/language-directory/dist/types';
import { Chapter } from 'js-slang/dist/langs';
import { createMemoryRouter } from 'react-router';
import { call } from 'redux-saga/effects';
import { expectSaga } from 'redux-saga-test-plan';
import { mockTeamFormationOverviews } from 'src/commons/mocks/TeamFormationMocks';
import AcademyActions from 'src/features/academy/AcademyActions';
import type { UsernameRoleGroup } from 'src/features/adminPanel/subcomponents/AddUserPanel';
import { describe, expect, test, vi } from 'vitest';

import DashboardActions from '../../features/dashboard/DashboardActions';
import LanguageDirectoryActions from '../../features/directory/LanguageDirectoryActions';
import SessionActions from '../application/actions/SessionActions';
import {
  defaultLanguageDirectory,
  type GameState,
  Role,
  type Story,
} from '../application/ApplicationTypes';
import type {
  AdminPanelCourseRegistration,
  CourseConfiguration,
  CourseRegistration,
  UpdateCourseConfiguration,
  User,
} from '../application/types/SessionTypes';
import {
  type Assessment,
  type AssessmentConfiguration,
  AssessmentStatuses,
  type Question,
} from '../assessment/AssessmentTypes';
import { AuthProviderType } from '../auth/authTypes';
import {
  mockAssessmentOverviews,
  mockAssessmentQuestions,
  mockAssessments,
} from '../mocks/AssessmentMocks';
import { mockGradingSummary } from '../mocks/GradingMocks';
import { mockNotifications, mockStudents } from '../mocks/UserMocks';
import type { Notification } from '../ui/notificationBadge/NotificationBadgeTypes';
import { computeFrontendRedirectUri } from '../utils/AuthHelper';
import Constants from '../utils/Constants';
import { showSuccessMessage, showWarningMessage } from '../utils/notifications/NotificationsHelper';
import WorkspaceActions from '../workspace/WorkspaceActions';
import type { WorkspaceLocation } from '../workspace/WorkspaceTypes';
import BackendSaga from './BackendSaga';
import {
  getAssessment,
  getAssessmentConfigs,
  getAssessmentOverviews,
  getCourseConfig,
  getGradingSummary,
  getLatestCourseRegistrationAndConfiguration,
  getNotifications,
  getStudents,
  getTeamFormationOverviews,
  getUser,
  getUserCourseRegistrations,
  postAcknowledgeNotifications,
  postAnswer,
  postAssessment,
  postAuth,
  postCreateCourse,
  postReautogradeAnswer,
  postReautogradeSubmission,
  putAssessmentConfigs,
  putCourseConfig,
  putCourseResearchAgreement,
  putLatestViewedCourse,
  putNewUsers,
  putUserRole,
  removeUserCourseRegistration,
} from './RequestsSaga';

// ----------------------------------------
// Constants to use for testing

const mockAssessment: Assessment = mockAssessments[0];

function makeMockLanguageDefinition(id: string, evaluatorIds: string[]): ILanguageDefinition {
  return {
    id,
    name: id,
    evaluators: evaluatorIds.map(evaluatorId => ({
      id: evaluatorId,
      name: evaluatorId,
      path: `https://example.com/${evaluatorId}.js`,
      capabilities: [],
    })),
  };
}

const mockMapAssessments = Object.fromEntries(mockAssessments.map(a => [a.id, a]));

const mockAssessmentQuestion = mockAssessmentQuestions[0];

const mockTeamFormationOverview = mockTeamFormationOverviews[0];

const mockTokens = { accessToken: 'access', refreshToken: 'refresherOrb' };

const mockUser: User = {
  userId: 123,
  name: 'user',
  username: 'user',
  courses: [
    {
      courseId: 1,
      courseName: `CS1101 Programming Methodology (AY20/21 Sem 1)`,
      courseShortName: `CS1101S`,
      role: Role.Admin,
      viewable: true,
    },
    {
      courseId: 2,
      courseName: `CS2030S Programming Methodology II (AY20/21 Sem 2)`,
      courseShortName: `CS2030S`,
      role: Role.Staff,
      viewable: true,
    },
  ],
};

const mockCourseRegistration1: CourseRegistration = {
  courseRegId: 1,
  role: Role.Student,
  group: '42D',
  gameState: {
    collectibles: {},
    completed_quests: [],
  } as GameState,
  courseId: 1,
  xp: 1,
  story: {
    story: '',
    playStory: false,
  } as Story,
  agreedToResearch: null,
};

const mockCourseConfiguration1: CourseConfiguration = {
  courseName: `CS1101 Programming Methodology (AY20/21 Sem 1)`,
  courseShortName: `CS1101S`,
  viewable: true,
  enableGame: true,
  enableAchievements: true,
  enableOverallLeaderboard: true,
  enableContestLeaderboard: true,
  topLeaderboardDisplay: 100,
  topContestLeaderboardDisplay: 10,
  sourceChapter: Chapter.SOURCE_1,
  moduleHelpText: 'Help text',
  assetsPrefix: '',
};

const mockCourseRegistration2: CourseRegistration = {
  courseRegId: 2,
  role: Role.Student,
  group: '4D',
  gameState: {
    collectibles: {},
    completed_quests: [],
  } as GameState,
  courseId: 2,
  xp: 1,
  story: {
    story: '',
    playStory: false,
  } as Story,
  agreedToResearch: true,
};

const mockCourseConfiguration2: CourseConfiguration = {
  courseName: `CS2030S Programming Methodology II (AY20/21 Sem 2)`,
  courseShortName: `CS2030S`,
  viewable: true,
  enableGame: true,
  enableAchievements: true,
  enableOverallLeaderboard: true,
  enableContestLeaderboard: true,
  topLeaderboardDisplay: 100,
  topContestLeaderboardDisplay: 10,
  sourceChapter: Chapter.SOURCE_4,
  moduleHelpText: 'Help text',
  assetsPrefix: '',
};

const mockAssessmentConfigurations: AssessmentConfiguration[] = [
  {
    assessmentConfigId: 1,
    type: 'Missions',
    isManuallyGraded: true,
    isGradingAutoPublished: false,
    displayInDashboard: true,
    isMinigame: false,
    hoursBeforeEarlyXpDecay: 48,
    hasTokenCounter: false,
    hasVotingFeatures: false,
    earlySubmissionXp: 200,
    isAutosaveEnabled: true,
  },
  {
    assessmentConfigId: 2,
    type: 'Quests',
    isManuallyGraded: true,
    isGradingAutoPublished: false,
    displayInDashboard: true,
    isMinigame: false,
    hoursBeforeEarlyXpDecay: 48,
    hasTokenCounter: false,
    hasVotingFeatures: false,
    earlySubmissionXp: 200,
    isAutosaveEnabled: true,
  },
  {
    assessmentConfigId: 3,
    type: 'Paths',
    isManuallyGraded: false,
    isGradingAutoPublished: true,
    displayInDashboard: false,
    isMinigame: false,
    hoursBeforeEarlyXpDecay: 48,
    hasTokenCounter: false,
    hasVotingFeatures: false,
    earlySubmissionXp: 200,
    isAutosaveEnabled: true,
  },
  {
    assessmentConfigId: 4,
    type: 'Contests',
    isManuallyGraded: false,
    isGradingAutoPublished: false,
    displayInDashboard: false,
    isMinigame: false,
    hoursBeforeEarlyXpDecay: 48,
    hasTokenCounter: false,
    hasVotingFeatures: true,
    earlySubmissionXp: 200,
    isAutosaveEnabled: true,
  },
  {
    assessmentConfigId: 5,
    type: 'Others',
    isManuallyGraded: true,
    isGradingAutoPublished: false,
    displayInDashboard: false,
    isMinigame: false,
    hoursBeforeEarlyXpDecay: 48,
    hasTokenCounter: false,
    hasVotingFeatures: false,
    earlySubmissionXp: 200,
    isAutosaveEnabled: true,
  },
];

const mockRouter = createMemoryRouter([
  {
    path: '/',
    element: null,
  },
]);

const mockVscodeSlice = {
  vscode: {
    isVscode: false,
  },
};

const mockStates = {
  router: mockRouter,
  session: {
    assessmentOverviews: mockAssessmentOverviews,
    assessments: mockMapAssessments,
    teamFormationOverviews: mockTeamFormationOverviews,
    teamFormationOverview: mockTeamFormationOverview,
    notifications: mockNotifications,
    ...mockTokens,
    ...mockUser,
    ...mockCourseRegistration1,
    ...mockCourseConfiguration1,
  },
  workspaces: {
    assessment: { currentAssessment: mockAssessment.id },
  },
  ...mockVscodeSlice,
};

const okResp = { ok: true };
const errorResp = { ok: false, text: () => 'Some Error' };
// ----------------------------------------

describe('Test FETCH_AUTH action', () => {
  const code = 'luminusCode';
  const providerId = 'provider';
  const clientId = 'clientId';
  Constants.authProviders.set(providerId, {
    name: providerId,
    endpoint: `https://test/?client_id=${clientId}`,
    isDefault: true,
    type: AuthProviderType.OAUTH2,
    screen: 'default',
  });
  const redirectUrl = computeFrontendRedirectUri(providerId);

  const user = mockUser;
  const courseConfiguration = mockCourseConfiguration1;
  const courseRegistration = mockCourseRegistration1;
  const assessmentConfigurations = mockAssessmentConfigurations;

  // API call is made when dispatching subsequent action, causing console warning
  vi.spyOn(global, 'fetch').mockReturnValue(Promise.resolve({} as Response));

  test('when tokens, user, course registration and course configuration are obtained', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(postAuth, code, providerId, clientId, redirectUrl)
      .put(SessionActions.setTokens(mockTokens))
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(user))
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .put(SessionActions.setCourseRegistration(courseRegistration))
      .put(SessionActions.setCourseConfiguration(courseConfiguration))
      .put(SessionActions.setAssessmentConfigurations(assessmentConfigurations))
      .provide([
        [call(postAuth, code, providerId, clientId, redirectUrl), mockTokens],
        [
          call(getUser, mockTokens),
          { user, courseRegistration, courseConfiguration, assessmentConfigurations },
        ],
      ])
      .dispatch({ type: SessionActions.fetchAuth.type, payload: { code, providerId } })
      .silentRun();
  });

  test('when tokens is null', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(postAuth, code, providerId, clientId, redirectUrl), null]])
      .call(postAuth, code, providerId, clientId, redirectUrl)
      .not.put.actionType(SessionActions.setTokens.type)
      .not.call.fn(getUser)
      .not.put.actionType(SessionActions.setUser.type)
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchAuth.type, payload: { code, providerId } })
      .silentRun();
  });

  test('when user is obtained (user has no courses), but course registration, course configuration and assessmentConfigurations are null', () => {
    const userWithNoCourse = { ...user, courses: [] };
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([
        [call(postAuth, code, providerId, clientId, redirectUrl), mockTokens],
        [
          call(getUser, mockTokens),
          {
            user: userWithNoCourse,
            courseRegistration: null,
            courseConfiguration: null,
            assessmentConfigurations: null,
          },
        ],
      ])
      .call(postAuth, code, providerId, clientId, redirectUrl)
      .put(SessionActions.setTokens(mockTokens))
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(userWithNoCourse))
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchAuth.type, payload: { code, providerId } })
      .silentRun();
  });

  test('when user is obtained (user has courses), but course registration, course configuration and assessmentConfigurations are null', () => {
    return expectSaga(BackendSaga)
      .provide([
        [call(postAuth, code, providerId, clientId, redirectUrl), mockTokens],
        [
          call(getUser, mockTokens),
          {
            user,
            courseRegistration: null,
            courseConfiguration: null,
            assessmentConfigurations: null,
          },
        ],
      ])
      .withState({ session: mockTokens, ...mockVscodeSlice }) // need to mock tokens for updateLatestViewedCourse call
      .call(postAuth, code, providerId, clientId, redirectUrl)
      .put(SessionActions.setTokens(mockTokens))
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(user))
      .put(SessionActions.updateLatestViewedCourse(user.courses[0].courseId))
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchAuth.type, payload: { code, providerId } })
      .silentRun();
  });

  test('when user is null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens, ...mockVscodeSlice }) // need to mock tokens for the selectTokens() call
      .provide([
        [call(postAuth, code, providerId, clientId, redirectUrl), mockTokens],
        [
          call(getUser, mockTokens),
          {
            user: null,
            courseRegistration: null,
            courseConfiguration: null,
            assessmentConfigurations: null,
          },
        ],
      ])
      .call(postAuth, code, providerId, clientId, redirectUrl)
      .put(SessionActions.setTokens(mockTokens))
      .call(getUser, mockTokens)
      .not.put.actionType(SessionActions.setUser.type)
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchAuth.type, payload: { code, providerId } })
      .silentRun();
  });
});

describe('Test FETCH_USER_AND_COURSE action', () => {
  const user = mockUser;
  const courseConfiguration = mockCourseConfiguration1;
  const courseRegistration = mockCourseRegistration1;
  const assessmentConfigurations = mockAssessmentConfigurations;

  test('when user, course registration and course configuration are obtained', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(user))
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .put(SessionActions.setCourseRegistration(courseRegistration))
      .put(SessionActions.setCourseConfiguration(courseConfiguration))
      .put(SessionActions.setAssessmentConfigurations(assessmentConfigurations))
      .provide([
        [
          call(getUser, mockTokens),
          { user, courseRegistration, courseConfiguration, assessmentConfigurations },
        ],
      ])
      .dispatch({ type: SessionActions.fetchUserAndCourse.type, payload: true })
      .silentRun();
  });

  test('when user (with courses) is obtained, but course registration, course configuration and assessment configurations are null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([
        [
          call(getUser, mockTokens),
          {
            user,
            courseRegistration: null,
            courseConfiguration: null,
            assessmentConfigurations: null,
          },
        ],
      ])
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(user))
      .put(SessionActions.updateLatestViewedCourse(user.courses[0].courseId))
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchUserAndCourse.type, payload: true })
      .silentRun();
  });

  test('when user (without courses) is obtained, but course registration, course configuration and assessment configurations are null', () => {
    const userWithNoCourse = { ...user, courses: [] };
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([
        [
          call(getUser, mockTokens),
          {
            user: userWithNoCourse,
            courseRegistration: null,
            courseConfiguration: null,
            assessmentConfigurations: null,
          },
        ],
      ])
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(userWithNoCourse))
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchUserAndCourse.type, payload: true })
      .silentRun();
  });

  test('when user is null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([
        [
          call(getUser, mockTokens),
          {
            user: null,
            courseRegistration: null,
            courseConfiguration: null,
            assessmentConfigurations: null,
          },
        ],
      ])
      .call(getUser, mockTokens)
      .not.put.actionType(SessionActions.setUser.type)
      .not.put.actionType(SessionActions.updateLatestViewedCourse.type)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchUserAndCourse.type, payload: true })
      .silentRun();
  });
});

describe('Test FETCH_COURSE_CONFIG action', () => {
  test('when course config is obtained', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(getCourseConfig, mockTokens), { config: mockCourseConfiguration1 }]])
      .put(SessionActions.setCourseConfiguration(mockCourseConfiguration1))
      .dispatch({ type: SessionActions.fetchCourseConfig.type })
      .silentRun();
  });

  test('when course config is null', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(getCourseConfig, mockTokens), { config: null }]])
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .dispatch({ type: SessionActions.fetchCourseConfig.type })
      .silentRun();
  });
});

describe('Test FETCH_ASSESSMENT_OVERVIEWS action', () => {
  test('when assesments is obtained', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getAssessmentOverviews, mockTokens), mockAssessmentOverviews]])
      .put(SessionActions.updateAssessmentOverviews(mockAssessmentOverviews))
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchAssessmentOverviews.type })
      .silentRun();
  });

  test('when assessments overviews is null', () => {
    const ret = null;
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getAssessmentOverviews, mockTokens), ret]])
      .call(getAssessmentOverviews, mockTokens)
      .not.put.actionType(SessionActions.updateAssessmentOverviews.type)
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchAssessmentOverviews.type })
      .silentRun();
  });
});

describe('Test FETCH_TEAM_FORMATION_OVERVIEWS action', () => {
  test('when team formation overviews are obtained', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getTeamFormationOverviews, mockTokens), mockTeamFormationOverviews]])
      .put(SessionActions.updateTeamFormationOverviews(mockTeamFormationOverviews))
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchTeamFormationOverviews.type })
      .silentRun();
  });

  test('when team formation overviews is null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getTeamFormationOverviews, mockTokens), null]])
      .call(getTeamFormationOverviews, mockTokens)
      .not.put.actionType(SessionActions.updateTeamFormationOverviews.type)
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchTeamFormationOverviews.type })
      .silentRun();
  });
});

describe('Test FETCH_STUDENTS action', () => {
  test('when students are obtained', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getStudents, mockTokens), mockStudents]])
      .put(SessionActions.updateStudents(mockStudents))
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchStudents.type })
      .silentRun();
  });

  test('when students is null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getStudents, mockTokens), null]])
      .call(getStudents, mockTokens)
      .not.put.actionType(SessionActions.updateStudents.type)
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchStudents.type })
      .silentRun();
  });
});

describe('Test FETCH_ASSESSMENT action', () => {
  test('when assessment is obtained', () => {
    const mockId = mockAssessment.id;
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getAssessment, mockId, mockTokens, undefined, undefined), mockAssessment]])
      .put(SessionActions.updateAssessment(mockAssessment))
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
      .silentRun();
  });

  test('when assessment is null', () => {
    const mockId = mockAssessment.id;
    return expectSaga(BackendSaga)
      .withState({ session: mockTokens })
      .provide([[call(getAssessment, mockId, mockTokens, undefined, undefined), null]])
      .call(getAssessment, mockId, mockTokens, undefined, undefined)
      .not.put.actionType(SessionActions.updateAssessment.type)
      .hasFinalState({ session: mockTokens })
      .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
      .silentRun();
  });

  test('selects the Conductor language derived from the first question chapter', () => {
    const mockId = mockAssessment.id;
    // mockAssessment's first question has library.chapter === Chapter.SOURCE_1 (1), which under
    // the language directory index scheme (see chapterLanguage.ts) is python1.
    const languages = [
      makeMockLanguageDefinition('python1', ['python1Py2js', 'python1Pvml']),
      makeMockLanguageDefinition('python2', ['python2Py2js']),
    ];

    return expectSaga(BackendSaga)
      .withState({
        session: mockTokens,
        languageDirectory: { ...defaultLanguageDirectory, languages },
      })
      .provide([[call(getAssessment, mockId, mockTokens, undefined, undefined), mockAssessment]])
      .put(LanguageDirectoryActions.setSelectedLanguage('python1'))
      .put(LanguageDirectoryActions.setSelectedEvaluator('python1Py2js'))
      .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
      .silentRun();
  });

  test('selects the language and evaluator that the first question names, not a position', () => {
    const mockId = mockAssessment.id;
    const named = {
      ...mockAssessment,
      questions: mockAssessment.questions.map(q => ({
        ...q,
        library: { ...q.library, chapter: 1, language: 'ocaml', evaluator: 'ocamlJsOfOCaml' },
      })),
    } as Assessment;
    const languages = [
      makeMockLanguageDefinition('python1', ['python1Py2js']),
      makeMockLanguageDefinition('ocaml', ['ocamlJsOfOCaml']),
    ];

    return expectSaga(BackendSaga)
      .withState({
        session: mockTokens,
        languageDirectory: { ...defaultLanguageDirectory, languages },
      })
      .provide([[call(getAssessment, mockId, mockTokens, undefined, undefined), named]])
      .put(LanguageDirectoryActions.setSelectedLanguage('ocaml'))
      .put(LanguageDirectoryActions.setSelectedEvaluator('ocamlJsOfOCaml'))
      .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
      .silentRun();
  });

  describe('before the language directory has loaded', () => {
    const mockId = mockAssessment.id;
    const withLibrary = (library: object) =>
      ({
        ...mockAssessment,
        questions: mockAssessment.questions.map(q => ({
          ...q,
          library: { ...q.library, ...library },
        })),
      }) as Assessment;
    // the directory arrives with a setLanguages action
    const reducer = (state: any, action: any) =>
      action.type === LanguageDirectoryActions.setLanguages.type
        ? {
            ...state,
            languageDirectory: { ...state.languageDirectory, languages: action.payload.languages },
          }
        : state;
    const empty = { session: mockTokens, languageDirectory: { ...defaultLanguageDirectory } };
    const languages = [
      makeMockLanguageDefinition('python1', ['python1Py2js']),
      makeMockLanguageDefinition('ocaml', ['ocamlJsOfOCaml']),
    ];

    test('the language that a question names is selected when the directory arrives', () => {
      return expectSaga(BackendSaga)
        .withReducer(reducer, empty as any)
        .provide([
          [
            call(getAssessment, mockId, mockTokens, undefined, undefined),
            withLibrary({ language: 'ocaml', evaluator: 'ocamlJsOfOCaml' }),
          ],
        ])
        .not.put(LanguageDirectoryActions.clearSelectedLanguage())
        .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
        .dispatch(LanguageDirectoryActions.setLanguages(languages))
        .put(LanguageDirectoryActions.setSelectedLanguage('ocaml'))
        .put(LanguageDirectoryActions.setSelectedEvaluator('ocamlJsOfOCaml'))
        .silentRun();
    });

    test('an evaluator that the directory lacks is not replaced by another one', () => {
      return expectSaga(BackendSaga)
        .withReducer(reducer, empty as any)
        .provide([
          [
            call(getAssessment, mockId, mockTokens, undefined, undefined),
            withLibrary({ language: 'ocaml', evaluator: 'ocamlNope' }),
          ],
        ])
        .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
        .dispatch(LanguageDirectoryActions.setLanguages(languages))
        .put(LanguageDirectoryActions.clearSelectedLanguage())
        .not.put(LanguageDirectoryActions.setSelectedLanguage('ocaml'))
        .silentRun();
    });

    test('a chapter, which is a position, waits for the directory instead of clearing', () => {
      return expectSaga(BackendSaga)
        .withReducer(reducer, empty as any)
        .provide([[call(getAssessment, mockId, mockTokens, undefined, undefined), mockAssessment]])
        .not.put(LanguageDirectoryActions.clearSelectedLanguage())
        .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
        .dispatch(LanguageDirectoryActions.setLanguages(languages))
        .put(LanguageDirectoryActions.setSelectedLanguage('python1'))
        .silentRun();
    });
  });

  test('clears the selected language when the chapter is out of range', () => {
    const mockId = mockAssessment.id;
    const assessmentWithNoQuestions = { ...mockAssessment, questions: [] };

    return expectSaga(BackendSaga)
      .withState({
        session: mockTokens,
        languageDirectory: {
          ...defaultLanguageDirectory,
          languages: [makeMockLanguageDefinition('python1', ['python1Py2js'])],
          selectedLanguageId: 'python1',
        },
      })
      .provide([
        [call(getAssessment, mockId, mockTokens, undefined, undefined), assessmentWithNoQuestions],
      ])
      .put(LanguageDirectoryActions.clearSelectedLanguage())
      .dispatch({ type: SessionActions.fetchAssessment.type, payload: { assessmentId: mockId } })
      .silentRun();
  });
});

describe('Test SUBMIT_ANSWER action', () => {
  test('when response is ok', async () => {
    const mockAnsweredAssessmentQuestion: Question =
      mockAssessmentQuestion.type === 'mcq'
        ? { ...mockAssessmentQuestion, answer: 42 }
        : { ...mockAssessmentQuestion, answer: '42' };
    const mockNewQuestions: Question[] = mockAssessment.questions.map(
      (question: Question): Question => {
        if (question.id === mockAnsweredAssessmentQuestion.id) {
          return { ...question, answer: mockAnsweredAssessmentQuestion.answer } as Question;
        }
        return question;
      },
    );
    const mockNewAssessment = {
      ...mockAssessment,
      questions: mockNewQuestions,
    };
    await expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([
        [
          call(
            postAnswer,
            mockAnsweredAssessmentQuestion.id,
            mockAnsweredAssessmentQuestion.answer || '',
            mockTokens,
          ),
          okResp,
        ],
      ])
      .not.call.fn(showWarningMessage)
      .not.call.fn(showSuccessMessage)
      .put(SessionActions.updateAssessment(mockNewAssessment))
      .put(WorkspaceActions.updateHasUnsavedChanges('assessment' as WorkspaceLocation, false))
      .dispatch({ type: SessionActions.submitAnswer.type, payload: mockAnsweredAssessmentQuestion })
      .silentRun();
    // To make sure no changes in state
    return expect(mockStates.session.assessments[mockNewAssessment.id].questions[0].answer).toEqual(
      null,
    );
  });

  test('when role is not student', async () => {
    const mockAnsweredAssessmentQuestion: Question =
      mockAssessmentQuestion.type === 'mcq'
        ? { ...mockAssessmentQuestion, answer: 42 }
        : { ...mockAssessmentQuestion, answer: '42' };
    const mockNewQuestions: Question[] = mockAssessment.questions.map(
      (question: Question): Question => {
        if (question.id === mockAnsweredAssessmentQuestion.id) {
          return { ...question, answer: mockAnsweredAssessmentQuestion.answer } as Question;
        }
        return question;
      },
    );
    const mockNewAssessment = {
      ...mockAssessment,
      questions: mockNewQuestions,
    };
    await expectSaga(BackendSaga)
      .withState({ ...mockStates, session: { ...mockStates.session, role: Role.Staff } })
      .provide([
        [
          call(
            postAnswer,
            mockAnsweredAssessmentQuestion.id,
            mockAnsweredAssessmentQuestion.answer || '',
            mockTokens,
          ),
          okResp,
        ],
      ])
      .not.call.fn(showWarningMessage)
      .not.call.fn(showSuccessMessage)
      .put(SessionActions.updateAssessment(mockNewAssessment))
      .put(WorkspaceActions.updateHasUnsavedChanges('assessment' as WorkspaceLocation, false))
      .dispatch({ type: SessionActions.submitAnswer.type, payload: mockAnsweredAssessmentQuestion })
      .silentRun();
    // To make sure no changes in state
    return expect(mockStates.session.assessments[mockNewAssessment.id].questions[0].answer).toEqual(
      null,
    );
  });

  test('when response is null', () => {
    const mockAnsweredAssessmentQuestion = { ...mockAssessmentQuestion, answer: '42' };
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Student } })
      .provide([
        [
          call(
            postAnswer,
            mockAnsweredAssessmentQuestion.id,
            mockAnsweredAssessmentQuestion.answer,
            mockTokens,
          ),
          null,
        ],
      ])
      .call(
        postAnswer,
        mockAnsweredAssessmentQuestion.id,
        mockAnsweredAssessmentQuestion.answer,
        mockTokens,
      )
      .call(showWarningMessage, "Couldn't reach our servers. Are you online?")
      .not.call.fn(showSuccessMessage)
      .not.put.actionType(SessionActions.updateAssessment.type)
      .not.put.actionType(WorkspaceActions.updateHasUnsavedChanges.type)
      .hasFinalState({ session: { ...mockTokens, role: Role.Student } })
      .dispatch({ type: SessionActions.submitAnswer.type, payload: mockAnsweredAssessmentQuestion })
      .silentRun();
  });
});

describe('Test SUBMIT_ASSESSMENT action', () => {
  test('when response is ok', async () => {
    const mockAssessmentId = mockAssessment.id;
    const mockNewOverviews = mockAssessmentOverviews.map(overview => {
      if (overview.id === mockAssessmentId) {
        return { ...overview, status: AssessmentStatuses.submitted };
      }
      return overview;
    });
    await expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(postAssessment, mockAssessmentId, mockTokens), okResp]])
      .not.call(showWarningMessage)
      .call(showSuccessMessage, 'Submitted!', 2000)
      .put(SessionActions.updateAssessmentOverviews(mockNewOverviews))
      .dispatch({ type: SessionActions.submitAssessment.type, payload: mockAssessmentId })
      .silentRun();
    expect(mockStates.session.assessmentOverviews[0].id).toEqual(mockAssessmentId);
    return expect(mockStates.session.assessmentOverviews[0].status).not.toEqual(
      AssessmentStatuses.submitted,
    );
  });

  test('when response is null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Student } })
      .provide([[call(postAssessment, 0, mockTokens), null]])
      .call(postAssessment, 0, mockTokens)
      .call(showWarningMessage, "Couldn't reach our servers. Are you online?")
      .not.put.actionType(SessionActions.updateAssessmentOverviews.type)
      .hasFinalState({ session: { ...mockTokens, role: Role.Student } })
      .dispatch({ type: SessionActions.submitAssessment.type, payload: 0 })
      .silentRun();
  });

  test('when role is not a student', async () => {
    const mockAssessmentId = mockAssessment.id;
    const mockNewOverviews = mockAssessmentOverviews.map(overview => {
      if (overview.id === mockAssessmentId) {
        return { ...overview, status: AssessmentStatuses.submitted };
      }
      return overview;
    });
    await expectSaga(BackendSaga)
      .withState({ ...mockStates, session: { ...mockStates.session, role: Role.Staff } })
      .provide([[call(postAssessment, mockAssessmentId, mockTokens), okResp]])
      .not.call(showWarningMessage)
      .call(showSuccessMessage, 'Submitted!', 2000)
      .put(SessionActions.updateAssessmentOverviews(mockNewOverviews))
      .dispatch({ type: SessionActions.submitAssessment.type, payload: mockAssessmentId })
      .silentRun();
    expect(mockStates.session.assessmentOverviews[0].id).toEqual(mockAssessmentId);
    return expect(mockStates.session.assessmentOverviews[0].status).not.toEqual(
      AssessmentStatuses.submitted,
    );
  });
});

describe('Test FETCH_NOTIFICATIONS action', () => {
  test('when notifications obtained', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(getNotifications, mockTokens), mockNotifications]])
      .put(SessionActions.updateNotifications(mockNotifications))
      .dispatch({ type: SessionActions.fetchNotifications.type })
      .silentRun();
  });
});

describe('Test ACKNOWLEDGE_NOTIFICATIONS action', () => {
  test('when response is ok', () => {
    const ids = [1, 2, 3];
    const mockNewNotifications = mockNotifications.filter(n => !ids.includes(n.id));
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(postAcknowledgeNotifications, mockTokens, ids), okResp]])
      .not.call(showWarningMessage)
      .put(SessionActions.updateNotifications(mockNewNotifications))
      .dispatch({
        type: SessionActions.acknowledgeNotifications.type,
        payload: {
          withFilter: (notifications: Notification[]) =>
            notifications.filter(notification => ids.includes(notification.id)),
        },
      })
      .silentRun();
  });
});

describe('Test CHANGE_DEFAULT_LANGUAGE action', () => {
  test('when the default language is changed', () => {
    const sourceChapter = 3;

    return expectSaga(BackendSaga)
      .withState({ session: { role: Role.Staff, ...mockTokens } })
      .call(putCourseConfig, mockTokens, { sourceChapter })
      .put(SessionActions.setCourseConfiguration({ sourceChapter }))
      .provide([[call(putCourseConfig, mockTokens, { sourceChapter }), { ok: true }]])
      .dispatch({ type: WorkspaceActions.changeDefaultLanguage.type, payload: { sourceChapter } })
      .silentRun();
  });
});

describe('Test UPDATE_LATEST_VIEWED_COURSE action', () => {
  const courseId = 2;

  test('when latest viewed course is changed', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putLatestViewedCourse, mockTokens, courseId)
      .call(getLatestCourseRegistrationAndConfiguration, mockTokens)
      .put(SessionActions.setCourseRegistration(mockCourseRegistration2))
      .put(SessionActions.setCourseConfiguration(mockCourseConfiguration2))
      .put(SessionActions.setAssessmentConfigurations(mockAssessmentConfigurations))
      .provide([
        [call(putLatestViewedCourse, mockTokens, courseId), okResp],
        [
          call(getLatestCourseRegistrationAndConfiguration, mockTokens),
          {
            courseRegistration: mockCourseRegistration2,
            courseConfiguration: mockCourseConfiguration2,
            assessmentConfigurations: mockAssessmentConfigurations,
          },
        ],
      ])
      .dispatch({ type: SessionActions.updateLatestViewedCourse.type, payload: { courseId } })
      .silentRun();
  });

  test('when latest viewed course update returns error', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(putLatestViewedCourse, mockTokens, courseId), errorResp]])
      .call(putLatestViewedCourse, mockTokens, courseId)
      .not.call.fn(getLatestCourseRegistrationAndConfiguration)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .dispatch({ type: SessionActions.updateLatestViewedCourse.type, payload: { courseId } })
      .silentRun();
  });

  test('when fail to load course after update', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([
        [call(putLatestViewedCourse, mockTokens, courseId), okResp],
        [
          call(getLatestCourseRegistrationAndConfiguration, mockTokens),
          { courseRegistration: null, courseConfiguration: null },
        ],
      ])
      .call(putLatestViewedCourse, mockTokens, courseId)
      .call(getLatestCourseRegistrationAndConfiguration, mockTokens)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .dispatch({ type: SessionActions.updateLatestViewedCourse.type, payload: { courseId } })
      .silentRun();
  });
});

describe('Test UPDATE_COURSE_CONFIG action', () => {
  const courseConfiguration: CourseConfiguration = {
    courseName: `CS2040S Data Structures and Algorithms (AY20/21 Semester 2)`,
    courseShortName: `CS2040S`,
    viewable: true,
    enableGame: false,
    enableAchievements: false,
    enableOverallLeaderboard: true,
    enableContestLeaderboard: true,
    topLeaderboardDisplay: 100,
    topContestLeaderboardDisplay: 10,
    sourceChapter: Chapter.SOURCE_4,
    moduleHelpText: 'Help',
    assetsPrefix: '',
  };

  test('when course config is changed', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putCourseConfig, mockTokens, courseConfiguration)
      .put(SessionActions.setCourseConfiguration(courseConfiguration))
      .call.fn(showSuccessMessage)
      .provide([[call(putCourseConfig, mockTokens, courseConfiguration), okResp]])
      .dispatch({ type: SessionActions.updateCourseConfig.type, payload: courseConfiguration })
      .silentRun();
  });

  test('when course config update fails', () => {
    return expectSaga(BackendSaga)
      .provide([[call(putCourseConfig, mockTokens, courseConfiguration), errorResp]])
      .withState(mockStates)
      .call(putCourseConfig, mockTokens, courseConfiguration)
      .not.put.actionType(SessionActions.setCourseConfiguration.type)
      .not.call.fn(showSuccessMessage)
      .dispatch({ type: SessionActions.updateCourseConfig.type, payload: courseConfiguration })
      .silentRun();
  });
});

describe('Test FETCH_ASSESSMENT_CONFIG action', () => {
  test('when assessment configurations are obtained', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(getAssessmentConfigs, mockTokens)
      .put(SessionActions.setAssessmentConfigurations(mockAssessmentConfigurations))
      .provide([[call(getAssessmentConfigs, mockTokens), mockAssessmentConfigurations]])
      .dispatch({ type: SessionActions.fetchAssessmentConfigs.type })
      .silentRun();
  });

  test('when assessment configurations is null', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(getAssessmentConfigs, mockTokens), null]])
      .call(getAssessmentConfigs, mockTokens)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .dispatch({ type: SessionActions.fetchAssessmentConfigs.type })
      .silentRun();
  });
});

describe('Test FETCH_ADMIN_PANEL_COURSE_REGISTRATIONS action', () => {
  const userCourseRegistrations: AdminPanelCourseRegistration[] = [
    {
      courseRegId: 1,
      courseId: 1,
      name: 'Bob',
      username: 'E0000001',
      role: Role.Student,
    },
    {
      courseRegId: 2,
      courseId: 1,
      name: 'Avenger',
      username: 'E0000002',
      role: Role.Staff,
    },
  ];
  test('when course registrations are obtained', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(getUserCourseRegistrations, mockTokens)
      .put(SessionActions.setAdminPanelCourseRegistrations(userCourseRegistrations))
      .provide([[call(getUserCourseRegistrations, mockTokens), userCourseRegistrations]])
      .dispatch({ type: SessionActions.fetchAdminPanelCourseRegistrations.type })
      .silentRun();
  });

  test('when course registrations is null', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .provide([[call(getUserCourseRegistrations, mockTokens), null]])
      .call(getUserCourseRegistrations, mockTokens)
      .not.put.actionType(SessionActions.setAdminPanelCourseRegistrations.type)
      .dispatch({ type: SessionActions.fetchAdminPanelCourseRegistrations.type })
      .silentRun();
  });
});

describe('Test CREATE_COURSE action', () => {
  const courseConfig: UpdateCourseConfiguration = {
    courseName: 'CS1101S Programming Methodology (AY20/21 Sem 1)',
    courseShortName: 'CS1101S',
    viewable: true,
    enableGame: true,
    enableAchievements: true,
    enableOverallLeaderboard: true,
    enableContestLeaderboard: true,
    sourceChapter: Chapter.SOURCE_1,
    moduleHelpText: 'Help Text',
  };
  const user = mockUser;
  const courseConfiguration = mockCourseConfiguration1;
  const courseRegistration = mockCourseRegistration1;
  const placeholderAssessmentConfig: AssessmentConfiguration[] = [
    {
      type: 'Missions',
      assessmentConfigId: -1,
      isManuallyGraded: true,
      isGradingAutoPublished: false,
      displayInDashboard: true,
      isMinigame: false,
      hoursBeforeEarlyXpDecay: 0,
      hasTokenCounter: false,
      hasVotingFeatures: false,
      earlySubmissionXp: 0,
      isAutosaveEnabled: true,
    },
  ];

  test('created successfully', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(postCreateCourse, mockTokens, courseConfig)
      .call(getUser, mockTokens)
      .put(SessionActions.setUser(mockUser))
      .put(SessionActions.setCourseRegistration({ role: Role.Student }))
      .call(
        putAssessmentConfigs,
        mockTokens,
        placeholderAssessmentConfig,
        courseRegistration.courseId,
      )
      .call.fn(showSuccessMessage)
      .provide([
        [call(postCreateCourse, mockTokens, courseConfig), okResp],
        [call(getUser, mockTokens), { user, courseRegistration, courseConfiguration }],
        [
          call(
            putAssessmentConfigs,
            mockTokens,
            placeholderAssessmentConfig,
            courseRegistration.courseId,
          ),
          okResp,
        ],
      ])
      .dispatch({ type: AcademyActions.createCourse.type, payload: courseConfig })
      .silentRun();
  });

  test('unsuccessful', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(postCreateCourse, mockTokens, courseConfig)
      .not.call.fn(getUser)
      .not.put.actionType(SessionActions.setUser.type)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.call.fn(putAssessmentConfigs)
      .not.call.fn(showSuccessMessage)
      .provide([[call(postCreateCourse, mockTokens, courseConfig), errorResp]])
      .dispatch({ type: AcademyActions.createCourse.type, payload: courseConfig })
      .silentRun();
  });
});

describe('Test ADD_NEW_USERS_TO_COURSE action', () => {
  const users: UsernameRoleGroup[] = [
    { username: 'student1', role: Role.Student },
    { username: 'staff1', role: Role.Staff },
  ];
  const provider: string = 'test';

  const userCourseRegistrations: AdminPanelCourseRegistration[] = [
    {
      courseRegId: 1,
      courseId: 1,
      name: 'student1',
      username: 'student1',
      role: Role.Student,
    },
    {
      courseRegId: 2,
      courseId: 1,
      name: 'staff1',
      username: 'staff1',
      role: Role.Staff,
    },
  ];

  test('added successfully', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putNewUsers, mockTokens, users, provider)
      .put(SessionActions.fetchAdminPanelCourseRegistrations())
      .call.fn(showSuccessMessage)
      .provide([
        [call(putNewUsers, mockTokens, users, provider), okResp],
        [call(getUserCourseRegistrations, mockTokens), userCourseRegistrations],
      ])
      .dispatch({ type: AcademyActions.addNewUsersToCourse.type, payload: { users, provider } })
      .silentRun();
  });

  test('adding unsuccessful', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putNewUsers, mockTokens, users, provider)
      .not.put.actionType(SessionActions.fetchAdminPanelCourseRegistrations.type)
      .not.call.fn(showSuccessMessage)
      .provide([[call(putNewUsers, mockTokens, users, provider), errorResp]])
      .dispatch({ type: AcademyActions.addNewUsersToCourse.type, payload: { users, provider } })
      .silentRun();
  });
});

describe('Test UPDATE_USER_ROLE action', () => {
  const courseRegId = 2;
  const role = Role.Staff;

  const userCourseRegistrations: AdminPanelCourseRegistration[] = [
    {
      courseRegId: 1,
      courseId: 1,
      name: 'Bob',
      username: 'E0000001',
      role: Role.Student,
    },
    {
      courseRegId: 2,
      courseId: 1,
      name: 'Avenger',
      username: 'E0000002',
      role: Role.Staff,
    },
  ];

  test('updated successfully', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putUserRole, mockTokens, courseRegId, role)
      .put(SessionActions.fetchAdminPanelCourseRegistrations())
      .call.fn(showSuccessMessage)
      .provide([
        [call(putUserRole, mockTokens, courseRegId, role), okResp],
        [call(getUserCourseRegistrations, mockTokens), userCourseRegistrations],
      ])
      .dispatch({ type: SessionActions.updateUserRole.type, payload: { courseRegId, role } })
      .silentRun();
  });

  test('update unsuccessful', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putUserRole, mockTokens, courseRegId, role)
      .not.put.actionType(SessionActions.fetchAdminPanelCourseRegistrations.type)
      .not.call.fn(showSuccessMessage)
      .provide([[call(putUserRole, mockTokens, courseRegId, role), errorResp]])
      .dispatch({ type: SessionActions.updateUserRole.type, payload: { courseRegId, role } })
      .silentRun();
  });
});

describe('Test UPDATE_COURSE_RESEARCH_AGREEMENT', () => {
  const agreedToResearch = true;

  test('updated successfully', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putCourseResearchAgreement, mockTokens, agreedToResearch)
      .put(SessionActions.setCourseRegistration({ agreedToResearch }))
      .call.fn(showSuccessMessage)
      .provide([[call(putCourseResearchAgreement, mockTokens, agreedToResearch), okResp]])
      .dispatch({
        type: SessionActions.updateCourseResearchAgreement.type,
        payload: { agreedToResearch },
      })
      .silentRun();
  });

  test('update unsuccessful', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putCourseResearchAgreement, mockTokens, agreedToResearch)
      .not.put.actionType(SessionActions.setCourseRegistration.type)
      .not.call.fn(showSuccessMessage)
      .provide([[call(putCourseResearchAgreement, mockTokens, agreedToResearch), errorResp]])
      .dispatch({
        type: SessionActions.updateCourseResearchAgreement.type,
        payload: { agreedToResearch },
      })
      .silentRun();
  });
});

describe('Test DELETE_USER_COURSE_REGISTRATION action', () => {
  const courseRegId = 1;

  const userCourseRegistrations: AdminPanelCourseRegistration[] = [
    {
      courseRegId: 2,
      courseId: 1,
      name: 'Avenger',
      username: 'E0000002',
      role: Role.Staff,
    },
  ];

  test('deleted successfully', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(removeUserCourseRegistration, mockTokens, courseRegId)
      .put(SessionActions.fetchAdminPanelCourseRegistrations())
      .call.fn(showSuccessMessage)
      .provide([
        [call(removeUserCourseRegistration, mockTokens, courseRegId), okResp],
        [call(getUserCourseRegistrations, mockTokens), userCourseRegistrations],
      ])
      .dispatch({
        type: SessionActions.deleteUserCourseRegistration.type,
        payload: { courseRegId },
      })
      .silentRun();
  });

  test('delete unsucessful', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(removeUserCourseRegistration, mockTokens, courseRegId)
      .not.put.actionType(SessionActions.fetchAdminPanelCourseRegistrations.type)
      .not.call.fn(showSuccessMessage)
      .provide([[call(removeUserCourseRegistration, mockTokens, courseRegId), errorResp]])
      .dispatch({
        type: SessionActions.deleteUserCourseRegistration.type,
        payload: { courseRegId },
      })
      .silentRun();
  });
});

describe('Test UPDATE_ASSESSMENT_CONFIGS action', () => {
  test('when assessment configs is changed', () => {
    return expectSaga(BackendSaga)
      .withState(mockStates)
      .call(putAssessmentConfigs, mockTokens, mockAssessmentConfigurations)
      .call(getAssessmentConfigs, mockTokens)
      .put(SessionActions.setAssessmentConfigurations(mockAssessmentConfigurations))
      .call.fn(showSuccessMessage)
      .provide([
        [call(putAssessmentConfigs, mockTokens, mockAssessmentConfigurations), okResp],
        [call(getAssessmentConfigs, mockTokens), mockAssessmentConfigurations],
      ])
      .dispatch({
        type: SessionActions.updateAssessmentConfigs.type,
        payload: mockAssessmentConfigurations,
      })
      .silentRun();
  });

  test('when assessment configs update fails', () => {
    return expectSaga(BackendSaga)
      .provide([[call(putAssessmentConfigs, mockTokens, mockAssessmentConfigurations), errorResp]])
      .withState(mockStates)
      .call(putAssessmentConfigs, mockTokens, mockAssessmentConfigurations)
      .not.call(getAssessmentConfigs)
      .not.put.actionType(SessionActions.setAssessmentConfigurations.type)
      .not.call.fn(showSuccessMessage)
      .dispatch({
        type: SessionActions.updateAssessmentConfigs.type,
        payload: mockAssessmentConfigurations,
      })
      .silentRun();
  });
});

describe('Test FETCH_GROUP_GRADING_SUMMARY action', () => {
  test('when grading summary is obtained', () => {
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Staff } })
      .provide([[call(getGradingSummary, mockTokens), mockGradingSummary]])
      .put(DashboardActions.updateGroupGradingSummary(mockGradingSummary))
      .hasFinalState({ session: { ...mockTokens, role: Role.Staff } })
      .dispatch({ type: DashboardActions.fetchGroupGradingSummary.type })
      .silentRun();
  });

  test('when response is null', () => {
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Staff } })
      .provide([[call(getGradingSummary, mockTokens), null]])
      .call(getGradingSummary, mockTokens)
      .not.put.actionType(DashboardActions.updateGroupGradingSummary.type)
      .hasFinalState({ session: { ...mockTokens, role: Role.Staff } })
      .dispatch({ type: DashboardActions.fetchGroupGradingSummary.type })
      .silentRun();
  });
});

describe('Test REAUTOGRADE_SUBMISSION Action', () => {
  const submissionId = 123;
  test('when successful', () => {
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Staff } })
      .provide([[call(postReautogradeSubmission, submissionId, mockTokens), okResp]])
      .call(postReautogradeSubmission, submissionId, mockTokens)
      .call.fn(showSuccessMessage)
      .not.call.fn(showWarningMessage)
      .dispatch({ type: SessionActions.reautogradeSubmission.type, payload: submissionId })
      .silentRun();
  });

  test('when unsuccessful', () => {
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Staff } })
      .provide([[call(postReautogradeSubmission, submissionId, mockTokens), errorResp]])
      .call(postReautogradeSubmission, submissionId, mockTokens)
      .not.call.fn(showSuccessMessage)
      .call.fn(showWarningMessage)
      .dispatch({ type: SessionActions.reautogradeSubmission.type, payload: submissionId })
      .silentRun();
  });
});

describe('Test REAUTOGRADE_ANSWER Action', () => {
  const submissionId = 123;
  const questionId = 456;

  test('when successful', () => {
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Staff } })
      .provide([[call(postReautogradeAnswer, submissionId, questionId, mockTokens), okResp]])
      .call(postReautogradeAnswer, submissionId, questionId, mockTokens)
      .call.fn(showSuccessMessage)
      .not.call.fn(showWarningMessage)
      .dispatch({
        type: SessionActions.reautogradeAnswer.type,
        payload: { submissionId, questionId },
      })
      .silentRun();
  });

  test('when unsuccessful', () => {
    const submissionId = 123;
    return expectSaga(BackendSaga)
      .withState({ session: { ...mockTokens, role: Role.Staff } })
      .provide([[call(postReautogradeAnswer, submissionId, questionId, mockTokens), errorResp]])
      .call(postReautogradeAnswer, submissionId, questionId, mockTokens)
      .not.call.fn(showSuccessMessage)
      .call.fn(showWarningMessage)
      .dispatch({
        type: SessionActions.reautogradeAnswer.type,
        payload: { submissionId, questionId },
      })
      .silentRun();
  });
});
