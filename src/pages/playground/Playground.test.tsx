import type { Store } from '@reduxjs/toolkit';
import { plugins } from '@sourceacademy/language-directory';
import { render } from '@testing-library/react';
import { compressToEncodedURIComponent } from 'lz-string';
import qs from 'query-string';
import { act } from 'react';
import { Provider } from 'react-redux';
import { createMemoryRouter, type RouteObject, RouterProvider } from 'react-router';
import { defaultEditorValue, type OverallState } from 'src/commons/application/ApplicationTypes';
import { createStore } from 'src/commons/application/store';
import type { Router } from 'src/commons/application/types/CommonsTypes';
import MainSaga from 'src/commons/sagas/MainSaga';
import { visitSideContent } from 'src/commons/sideContent/SideContentActions';
import sideContentManager from 'src/commons/sideContent/SideContentManager';
import { SideContentType } from 'src/commons/sideContent/SideContentTypes';
import { recordLegacyUsage } from 'src/commons/utils/legacyUsage';
import WorkspaceActions from 'src/commons/workspace/WorkspaceActions';
import { EditorBinding, WorkspaceSettingsContext } from 'src/commons/WorkspaceSettingsContext';
import LanguageDirectoryActions from 'src/features/directory/LanguageDirectoryActions';
import PluginDirectoryActions from 'src/features/directory/PluginDirectoryActions';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import Playground from './Playground';

// The counting of legacy-link use goes to Sentry; here it is only checked that it happens.
vi.mock('src/commons/utils/legacyUsage', () => ({ recordLegacyUsage: vi.fn() }));

// Mock inspector
const InspectorMock = Object.assign(vi.fn(), {
  highlightClean: vi.fn(),
});
vi.stubGlobal('Inspector', InspectorMock);

// Mock BlueprintJS Slider due to a bug in initial state causing invalid CSS
// to be generated: `style="left: calc(-0px + (% * nan));"`
vi.mock('@blueprintjs/core', async importOriginal => ({
  ...(await importOriginal()),
  Slider: (props: React.PropsWithChildren) => <div data-testid="mock-slider">{props.children}</div>,
}));

// Using @testing-library/react to render snapshot instead of react-test-renderer
// as the useRefs require the notion of React DOM
const renderTree = async (router: Router) => {
  const app = render(<RouterProvider router={router} />);
  await act(() => app);
  return app.container;
};

describe('Playground tests', () => {
  let routes: RouteObject[];
  let mockStore: Store<OverallState>;

  const getEditorValueFromStore = (store: Store<OverallState>) =>
    store.getState().workspaces.playground.editorTabs[0].value;

  beforeEach(() => {
    mockStore = createStore(MainSaga);
    // The plugin directory is fetched at startup; the tabs of the tool evaluators come from it.
    mockStore.dispatch(PluginDirectoryActions.setPlugins(plugins));
    routes = [
      {
        path: '/playground',
        element: (
          <Provider store={mockStore}>
            <WorkspaceSettingsContext.Provider
              value={[{ editorBinding: EditorBinding.NONE }, vi.fn()]}
            >
              <Playground />
            </WorkspaceSettingsContext.Provider>
          </Provider>
        ),
      },
    ];
  });

  test('Playground renders correctly', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/playground'],
      initialIndex: 0,
    });

    const tree = await renderTree(router);
    expect(tree).toMatchSnapshot();

    // The bundled language directory's first language (Python §1) supplies its own
    // defaultProgram, which should replace the generic JS-flavoured defaultEditorValue.
    expect(getEditorValueFromStore(mockStore)).not.toBe(defaultEditorValue);
    expect(getEditorValueFromStore(mockStore)).toBe('# Type your program in here!\n\n');
  });

  test('Playground with a legacy share link (chap=2) still loads its program', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/playground#chap=2&prgrm=CYSwzgDgNghgngCgOQAsCmUoHsCESCUA3EA'],
      initialIndex: 0,
    });

    const tree = await renderTree(router);
    expect(tree).toMatchSnapshot();

    expect(getEditorValueFromStore(mockStore)).toBe("display('hello!');");
    // The chapter of a legacy link selects the directory's Source language of that name.
    expect(mockStore.getState().languageDirectory.selectedLanguageId).toBe('source2');
    // And the use of the compatibility path is counted.
    expect(recordLegacyUsage).toHaveBeenCalledExactlyOnceWith('share-link-chapter');
  });

  test('loading a share link overwrites a stale editor tab left over from a previous session, even if its filePath predates leading-slash normalization (#4268)', async () => {
    // Simulate a tab restored from a previous session's localStorage `storedState`, whose
    // filePath was persisted without a leading slash (as some share links have historically
    // encoded them).
    mockStore.dispatch(WorkspaceActions.removeEditorTabsForDirectory('playground', '/playground'));
    mockStore.dispatch(
      WorkspaceActions.addEditorTab(
        'playground',
        'playground/program.js',
        'stale content from a previous session',
      ),
    );

    const filePath = 'playground/program.js';
    const filesParam = compressToEncodedURIComponent(
      qs.stringify({ [filePath]: 'fresh content from the share link' }),
    );
    const tabsParam = compressToEncodedURIComponent(filePath);

    const router = createMemoryRouter(routes, {
      initialEntries: [`/playground#files=${filesParam}&tabs=${tabsParam}&tabIdx=0`],
      initialIndex: 0,
    });

    await renderTree(router);

    expect(getEditorValueFromStore(mockStore)).toBe('fresh content from the share link');
  });

  test('switching the Conductor-selected language resets the side content tab to Introduction (#4061)', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/playground'],
      initialIndex: 0,
    });
    await renderTree(router);

    await act(() => {
      mockStore.dispatch(
        LanguageDirectoryActions.setLanguages([
          { id: 'python1', name: 'Python §1', evaluators: [] },
          { id: 'python2', name: 'Python §2', evaluators: [] },
        ]),
      );
      mockStore.dispatch(LanguageDirectoryActions.setSelectedLanguage('python1'));
    });

    // Land on some other tab (e.g. the Stepper tab, as in the reported bug).
    await act(() => {
      mockStore.dispatch(visitSideContent('stepper', SideContentType.introduction, 'playground'));
    });
    expect(mockStore.getState().sideContent.playground.selectedTab).toBe('stepper');

    // Switch to Python §2. Previously this left the (now-defunct) Stepper tab active, which hung
    // forever since it belonged to the Python §1 evaluator instance.
    await act(() => {
      mockStore.dispatch(LanguageDirectoryActions.setSelectedLanguage('python2'));
    });

    expect(mockStore.getState().sideContent.playground.selectedTab).toBe(
      SideContentType.introduction,
    );
  });

  test('switching to a language without folder support turns folder mode off', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/playground'],
      initialIndex: 0,
    });
    await renderTree(router);

    await act(() => {
      mockStore.dispatch(
        LanguageDirectoryActions.setLanguages([
          { id: 'python1', name: 'Python §1', evaluators: [], foldersEnabled: false },
          { id: 'python2', name: 'Python §2', evaluators: [] },
        ]),
      );
      mockStore.dispatch(LanguageDirectoryActions.setSelectedLanguage('python2'));
      mockStore.dispatch(WorkspaceActions.setFolderMode('playground', true));
    });
    expect(mockStore.getState().workspaces.playground.isFolderModeEnabled).toBe(true);

    // Switch to Python §1, which doesn't support folder mode. Without a
    // safeguard, folder mode would stay on with no way to turn it off (the
    // toggle button disables itself along with foldersEnabled).
    await act(() => {
      mockStore.dispatch(LanguageDirectoryActions.setSelectedLanguage('python1'));
    });

    expect(mockStore.getState().workspaces.playground.isFolderModeEnabled).toBe(false);
  });

  test('a conductor tab registered before any Run is visible immediately on a SICP page (#4277 follow-up)', async () => {
    // sideContentManager is a single app-wide singleton keyed by one "current" workspace location
    // (see its own getTabs()/setWorkspaceLocation()), and previously only Run's own
    // getPreparedConductorSaga ever called setWorkspaceLocation() - so a conductor tab (e.g. the
    // Stepper's) registered by a mere preload, before any Run, forwarded into sideContentManager
    // correctly but stayed invisible: getTabs('sicp') still saw whichever location the singleton
    // was last left on (typically 'playground'). Reproduced here without the conductor machinery -
    // registerTab()/revealTab() stand in for what its web plugin does once loaded.
    const sicpRoutes: RouteObject[] = [
      {
        path: '/sicpy',
        element: (
          <Provider store={mockStore}>
            <WorkspaceSettingsContext.Provider
              value={[{ editorBinding: EditorBinding.NONE }, vi.fn()]}
            >
              <Playground isSicpEditor initialEditorValueHash="" />
            </WorkspaceSettingsContext.Provider>
          </Provider>
        ),
      },
    ];
    const router = createMemoryRouter(sicpRoutes, {
      initialEntries: ['/sicpy'],
      initialIndex: 0,
    });

    // Deterministic regardless of what a prior test in this file left the singleton on - otherwise
    // this test could pass for the wrong reason if something upstream already left it at 'sicp'.
    sideContentManager.setWorkspaceLocation('playground');
    try {
      await renderTree(router);

      sideContentManager.registerTab({
        id: 'stepper',
        label: 'Stepper',
        iconName: 'flow-review',
        body: null,
      });
      sideContentManager.revealTab('stepper');

      expect(sideContentManager.getTabs('sicp').map(t => t.id)).toContain('stepper');
    } finally {
      // Runs even if the assertion above fails, so a failure here can't leak singleton state into
      // other tests in this file.
      sideContentManager.unregisterTab('stepper');
      sideContentManager.setWorkspaceLocation('playground');
    }
  });
});
