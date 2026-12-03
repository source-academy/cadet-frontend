import { act, render, waitFor } from '@testing-library/react';
import type { Ace } from 'ace-builds';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { createStore } from 'src/commons/application/store';
import { describe, expect, test, vi } from 'vitest';

import Editor, { type EditorProps } from './Editor';

async function renderEditor(overrides: Partial<EditorProps> = {}) {
  const store = createStore();
  let editor!: Ace.Editor;
  const props: EditorProps = {
    editorTabIndex: 0,
    breakpoints: [],
    editorSessionId: '',
    sessionDetails: null,
    editorValue: 'alpha',
    highlightedLines: [],
    handleEditorEval: vi.fn(),
    handleEditorValueChange: vi.fn(),
    handleEditorUpdateBreakpoints: vi.fn(),
    handleSetSharedbConnected: vi.fn(),
    handleUpdateHasUnsavedChanges: vi.fn(),
    handlePromptAutocomplete: vi.fn(),
    onChange: vi.fn(),
    onLoad: instance => {
      editor = instance;
    },
    ...overrides,
  };
  const viewOf = (next: Partial<EditorProps>) => (
    <Provider store={store}>
      <MemoryRouter>
        <Editor {...props} {...next} />
      </MemoryRouter>
    </Provider>
  );
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(viewOf({}));
  });
  return {
    editor,
    props,
    async rerender(next: Partial<EditorProps>) {
      await act(async () => {
        view.rerender(viewOf(next));
      });
    },
  };
}

describe('editor sessions', () => {
  test('switching files preserves their buffers, selection and undo history', async () => {
    const view = await renderEditor({ filePath: '/alpha.py' });
    const firstSession = view.editor.getSession();
    await act(async () => {
      view.editor.moveCursorTo(0, 5);
      view.editor.insert('!');
    });
    await waitFor(() => expect(firstSession.getUndoManager().hasUndo()).toBe(true));
    await view.rerender({ filePath: '/alpha.py', editorValue: 'alpha!' });
    const firstCursor = view.editor.getCursorPosition();

    await view.rerender({ filePath: '/beta.py', editorTabIndex: 1, editorValue: 'beta' });
    const secondSession = view.editor.getSession();
    expect(firstSession.getValue()).toBe('alpha!');
    expect(secondSession).not.toBe(firstSession);
    expect(view.editor.getValue()).toBe('beta');

    await view.rerender({ filePath: '/alpha.py', editorValue: 'alpha!' });
    expect(view.editor.getSession()).toBe(firstSession);
    expect(view.editor.getValue()).toBe('alpha!');
    expect(secondSession.getValue()).toBe('beta');
    expect(view.editor.getCursorPosition()).toEqual(firstCursor);
    expect(firstSession.getUndoManager().hasUndo()).toBe(true);

    await act(async () => view.editor.undo());
    expect(view.editor.getValue()).toBe('alpha');
  });

  test('typing without a file path retains the session, cursor and undo history', async () => {
    const view = await renderEditor();
    const session = view.editor.getSession();
    await act(async () => {
      view.editor.moveCursorTo(0, 5);
      view.editor.insert('!');
    });
    await waitFor(() => expect(session.getUndoManager().hasUndo()).toBe(true));
    expect(view.props.handleEditorValueChange).toHaveBeenCalledWith(0, 'alpha!');

    await view.rerender({ editorValue: 'alpha!' });
    expect(view.editor.getSession()).toBe(session);
    expect(view.editor.getValue()).toBe('alpha!');
    expect(view.editor.getCursorPosition()).toEqual({ row: 0, column: 6 });
    expect(session.getUndoManager().hasUndo()).toBe(true);

    await act(async () => view.editor.undo());
    expect(view.editor.getValue()).toBe('alpha');
  });

  test('external value updates do not fire edit callbacks', async () => {
    const view = await renderEditor({ filePath: '/alpha.py' });
    const session = view.editor.getSession();
    await view.rerender({ filePath: '/alpha.py', editorValue: 'external update' });

    expect(view.editor.getSession()).toBe(session);
    expect(view.editor.getValue()).toBe('external update');
    expect(view.props.handleEditorValueChange).not.toHaveBeenCalled();
    expect(view.props.handleUpdateHasUnsavedChanges).not.toHaveBeenCalled();
    expect(view.props.onChange).not.toHaveBeenCalled();
  });

  test('file highlights are applied to the selected session', async () => {
    const view = await renderEditor({ filePath: '/alpha.py', highlightedLines: [[0, 0]] });
    const firstSession = view.editor.getSession();
    const highlights = (session: Ace.EditSession) =>
      Object.values(session.getMarkers(false)).filter(marker => marker.clazz === 'myMarker');
    expect(highlights(firstSession)).toHaveLength(1);

    await view.rerender({
      filePath: '/beta.py',
      editorTabIndex: 1,
      editorValue: 'beta',
      highlightedLines: [],
    });
    expect(highlights(firstSession)).toHaveLength(1);
    expect(highlights(view.editor.getSession())).toHaveLength(0);

    await view.rerender({ filePath: '/alpha.py', highlightedLines: [[0, 0]] });
    expect(view.editor.getSession()).toBe(firstSession);
    expect(highlights(firstSession)).toHaveLength(1);
  });
});
