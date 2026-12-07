import { useCallback, useState } from 'react';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import WorkspaceActions from 'src/commons/workspace/WorkspaceActions';

import { CodeSnippetContext } from './useCodeSnippetContext';

export function CodeSnippetProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState('0');

  const dispatch = useAppDispatch();
  const handleSnippetEditorOpen = useCallback(
    (s: string) => {
      setActive(s);
      dispatch(WorkspaceActions.resetWorkspace('sicp'));
    },
    [dispatch],
  );

  return (
    <CodeSnippetContext.Provider value={{ active, setActive: handleSnippetEditorOpen }}>
      {children}
    </CodeSnippetContext.Provider>
  );
}
