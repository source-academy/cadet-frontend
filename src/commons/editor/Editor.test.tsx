import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { mockInitialStore } from 'src/commons/mocks/StoreMocks';
import { renderTree } from 'src/commons/utils/TestUtils';
import { expect, test } from 'vitest';

import Editor, { type EditorProps } from './Editor';

test('Editor renders correctly', async () => {
  const props: EditorProps = {
    editorTabIndex: 0,
    breakpoints: [],
    editorSessionId: '',
    sessionDetails: null,
    editorValue: '',
    highlightedLines: [],
    handleEditorEval: () => {},
    handleEditorValueChange: (editorTabIndex: number, newEditorValue: string) => {},
    handleEditorUpdateBreakpoints: (editorTabIndex: number, newBreakpoints: string[]) => {},
    handleSetSharedbConnected: () => {},
    handleUpdateHasUnsavedChanges: hasUnsavedChanges => {},
    handlePromptAutocomplete: (row: number, col: number, callback: () => void) => {},
  };
  function Element() {
    return (
      <Provider store={mockInitialStore()}>
        <MemoryRouter>
          <Editor {...props} />
        </MemoryRouter>
      </Provider>
    );
  }
  const tree = await renderTree(<Element />);
  expect(tree).toMatchSnapshot();
});
