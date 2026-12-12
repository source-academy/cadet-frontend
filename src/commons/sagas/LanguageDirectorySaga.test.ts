import type { ILanguageDefinition } from '@sourceacademy/language-directory/dist/types';
import { expectSaga } from 'redux-saga-test-plan';
import { describe, test } from 'vitest';

import LanguageDirectoryActions from '../../features/directory/LanguageDirectoryActions';
import SessionActions from '../application/actions/SessionActions';
import { defaultEditorValue, defaultLanguageDirectory } from '../application/ApplicationTypes';
import WorkspaceActions from '../workspace/WorkspaceActions';
import { languageDirectoryHandlers } from './LanguageDirectorySaga';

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

const languages = [
  makeMockLanguageDefinition('python1', ['python1Py2js']),
  makeMockLanguageDefinition('python2', ['python2Py2js']),
  makeMockLanguageDefinition('python3', ['python3Py2js']),
];

describe('setLanguages', () => {
  test('selects the course-configured default language, derived from sourceChapter', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState({
        session: { sourceChapter: 2 },
        // A dispatched action's reducer runs before the saga middleware sees it, so by the time
        // this handler's `select` executes, `state.languageDirectory.languages` already reflects
        // the action being dispatched below - mirror that here rather than leaving it empty.
        languageDirectory: { ...defaultLanguageDirectory, languages },
      })
      .put(LanguageDirectoryActions.setSelectedLanguage('python2', 'python2Py2js', true))
      .dispatch(LanguageDirectoryActions.setLanguages(languages))
      .silentRun();
  });

  test('falls back to the first directory entry when there is no course', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState({
        session: {},
        languageDirectory: { ...defaultLanguageDirectory, languages },
      })
      .put(LanguageDirectoryActions.setSelectedLanguage('python1', undefined, true))
      .dispatch(LanguageDirectoryActions.setLanguages(languages))
      .silentRun();
  });

  test('re-resolves a pending deliberate selection (e.g. a share link) instead of applying the course default', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState({
        session: { sourceChapter: 2 },
        languageDirectory: {
          ...defaultLanguageDirectory,
          languages,
          selectedLanguageId: 'python3',
          isDefaultSelection: false,
        },
      })
      .put(LanguageDirectoryActions.setSelectedLanguage('python3', undefined))
      .dispatch(LanguageDirectoryActions.setLanguages(languages))
      .silentRun();
  });
});

describe('setCourseConfiguration', () => {
  test('applies the newly-loaded course default when the directory is already loaded and the current selection is still a default', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState({
        // The session reducer runs before the saga sees this dispatch, so sourceChapter already
        // reflects the setCourseConfiguration payload below by the time this handler's `select` runs.
        session: { sourceChapter: 2 },
        languageDirectory: {
          ...defaultLanguageDirectory,
          languages,
          selectedLanguageId: 'python1',
          isDefaultSelection: true,
        },
      })
      .put(LanguageDirectoryActions.setSelectedLanguage('python2', 'python2Py2js', true))
      .dispatch(SessionActions.setCourseConfiguration({ sourceChapter: 2 } as any))
      .silentRun();
  });

  test('falls back to the first directory entry when the newly-loaded course has no valid configured language', () => {
    // Regression: previously this bailed out and left python2 (the prior course's language)
    // selected, even though the selection was still marked as a default rather than something
    // the user picked for this course.
    return expectSaga(languageDirectoryHandlers)
      .withState({
        session: { sourceChapter: 99 },
        languageDirectory: {
          ...defaultLanguageDirectory,
          languages,
          selectedLanguageId: 'python2',
          isDefaultSelection: true,
        },
      })
      .put(LanguageDirectoryActions.setSelectedLanguage('python1', undefined, true))
      .dispatch(SessionActions.setCourseConfiguration({ sourceChapter: 99 } as any))
      .silentRun();
  });

  test('does not clobber a deliberate selection the user already made', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState({
        session: {},
        languageDirectory: {
          ...defaultLanguageDirectory,
          languages,
          selectedLanguageId: 'python3',
          isDefaultSelection: false,
        },
      })
      .not.put.actionType(LanguageDirectoryActions.setSelectedLanguage.type)
      .dispatch(SessionActions.setCourseConfiguration({ sourceChapter: 2 } as any))
      .silentRun();
  });

  test('does nothing when the directory has not loaded yet (setLanguages will apply the default itself)', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState({
        session: {},
        languageDirectory: defaultLanguageDirectory,
      })
      .not.put.actionType(LanguageDirectoryActions.setSelectedLanguage.type)
      .dispatch(SessionActions.setCourseConfiguration({ sourceChapter: 2 } as any))
      .silentRun();
  });
});

describe('setSelectedEvaluator: the default program', () => {
  const withDefaults: ILanguageDefinition[] = [
    { ...makeMockLanguageDefinition('python1', ['python1Py2js']), defaultProgram: '# python\n' },
    { ...makeMockLanguageDefinition('source1', ['source1Default']), defaultProgram: '// source\n' },
  ];

  const stateSelecting = (selectedLanguageId: string, editorValue: string) => ({
    session: { sourceChapter: 1 },
    languageDirectory: {
      ...defaultLanguageDirectory,
      languages: withDefaults,
      languageMap: Object.fromEntries(withDefaults.map(l => [l.id, l])),
      selectedLanguageId,
      selectedEvaluatorId: withDefaults.find(l => l.id === selectedLanguageId)!.evaluators[0].id,
    },
    workspaces: { playground: { activeEditorTabIndex: 0, editorTabs: [{ value: editorValue }] } },
  });

  test("replaces another language's default, not just the pristine one", () => {
    // The guard used to compare only against `defaultEditorValue`, so once any language's own
    // default was in the editor the swap stopped matching — switching Python -> Source left a
    // `#` comment sitting in a JavaScript editor.
    return expectSaga(languageDirectoryHandlers)
      .withState(stateSelecting('source1', '# python\n'))
      .put(WorkspaceActions.updateEditorValue('playground', 0, '// source\n'))
      .dispatch(LanguageDirectoryActions.setSelectedEvaluator('source1Default'))
      .silentRun();
  });

  test('still replaces the pristine default', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState(stateSelecting('source1', defaultEditorValue))
      .put(WorkspaceActions.updateEditorValue('playground', 0, '// source\n'))
      .dispatch(LanguageDirectoryActions.setSelectedEvaluator('source1Default'))
      .silentRun();
  });

  test('never clobbers code the student has written', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState(stateSelecting('source1', 'const x = 1;'))
      .not.put(WorkspaceActions.updateEditorValue('playground', 0, '// source\n'))
      .dispatch(LanguageDirectoryActions.setSelectedEvaluator('source1Default'))
      .silentRun();
  });
});

describe('setSelectedLanguage: a language that was renamed', () => {
  const renamed = [
    {
      ...makeMockLanguageDefinition('javascript4', ['javascript4Default', 'javascript4Stepper']),
      legacyIds: ['source4'],
    } as ILanguageDefinition,
  ];

  const state = {
    session: { sourceChapter: 1 },
    languageDirectory: {
      ...defaultLanguageDirectory,
      languages: renamed,
      languageMap: Object.fromEntries(renamed.map(l => [l.id, l])),
      selectedLanguageId: 'javascript4',
    },
    workspaces: { playground: { activeEditorTabIndex: 0, editorTabs: [{ value: '' }] } },
  };

  test('keeps the evaluator that the legacy id names, when it is not the first one', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState(state)
      .put(LanguageDirectoryActions.setSelectedEvaluator('javascript4Stepper'))
      .dispatch(LanguageDirectoryActions.setSelectedLanguage('source4', 'source4Stepper'))
      .silentRun();
  });

  test('falls back on the first evaluator when the legacy id names none of them', () => {
    return expectSaga(languageDirectoryHandlers)
      .withState(state)
      .put(LanguageDirectoryActions.setSelectedEvaluator('javascript4Default'))
      .dispatch(LanguageDirectoryActions.setSelectedLanguage('source4', 'source4Gone'))
      .silentRun();
  });
});
