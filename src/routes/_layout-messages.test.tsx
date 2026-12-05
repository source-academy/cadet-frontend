import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { expect, test, vi } from 'vitest';

import { createStore } from '../commons/application/store';
import WorkspaceActions from '../commons/workspace/WorkspaceActions';
import Messages from '../features/vscode/messages';
import { Component as RootLayout } from './_layout';

vi.mock(
  '../commons/navigationBar/NavigationBar',
  () => import('src/commons/utils/__fixtures__/EmptyComponent'),
);

test('VS Code messages are handled once after Strict Mode refresh and stop after unmount', () => {
  const store = createStore();
  const dispatch = vi.spyOn(store, 'dispatch');
  const show = () =>
    render(
      <StrictMode>
        <Provider store={store}>
          <MemoryRouter>
            <RootLayout />
          </MemoryRouter>
        </Provider>
      </StrictMode>,
    );
  const send = () =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'vscode-webview://extension',
          data: Messages.EvalEditor('playground'),
        }),
      );
    });
  const evaluations = () =>
    dispatch.mock.calls.filter(([action]) => action.type === WorkspaceActions.evalEditor.type);
  const first = show();
  send();
  expect(evaluations()).toHaveLength(1);
  expect(evaluations()[0][0]).toEqual(WorkspaceActions.evalEditor('playground'));
  first.unmount();
  send();
  expect(evaluations()).toHaveLength(1);
  const second = show();
  send();
  expect(evaluations()).toHaveLength(2);
  second.unmount();
  send();
  expect(evaluations()).toHaveLength(2);
});

test('ignores malformed VS Code messages and nested token payloads before dispatching', () => {
  const store = createStore();
  const dispatch = vi.spyOn(store, 'dispatch');
  const { unmount } = render(
    <Provider store={store}>
      <MemoryRouter>
        <RootLayout />
      </MemoryRouter>
    </Provider>,
  );
  dispatch.mockClear();
  for (const data of [
    null,
    [],
    {},
    { type: 'EvalEditor', workspaceLocation: 'invalid' },
    { type: 'Text', workspaceLocation: 'playground', code: 1 },
    {
      type: 'McqAnswer',
      workspaceLocation: 'assessment',
      assessmentName: 'A',
      questionId: 1,
      choice: '0',
    },
    { type: 'ExtensionPong', token: 'not json' },
    { type: 'ExtensionPong', token: '{"accessToken":12}' },
  ]) {
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { origin: 'vscode-webview://extension', data }),
      );
    });
  }
  expect(dispatch).not.toHaveBeenCalled();
  unmount();
});
