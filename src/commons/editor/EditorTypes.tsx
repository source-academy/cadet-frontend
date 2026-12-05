import type { Ace } from 'ace-builds';

export type Position = {
  row: number;
  column: number;
};

export type AceMouseEvent = Ace.MouseEvent;

// This interface is actually unused but ace poorly documents this feature so
// we leave this here for reference.
export interface IAutocompletionResult {
  caption: string;
  value: string;
  meta?: string;
  docHTML?: string;
  score?: number;
}

export type HighlightedLines = [number, number]; // Start line, end line.
