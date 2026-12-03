import { createContext, useContext } from 'react';

type CodeSnippetContextState = {
  active: string;
  setActive: (x: string) => void;
};

/**
 * Context to determine which code snippet is active
 */
export const CodeSnippetContext = createContext<CodeSnippetContextState | null>(null);

export function useCodeSnippetContext() {
  const ctx = useContext(CodeSnippetContext);
  if (!ctx) {
    throw new Error('useCodeSnippetContext must be used within a CodeSnippetProvider');
  }
  return ctx;
}
