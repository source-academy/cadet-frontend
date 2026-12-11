import type { Ace } from 'ace-builds';

export type Position = {
  row: number;
  column: number;
};

export type AceMouseEvent = Ace.MouseEvent;

export type HighlightedLines = [number, number]; // Start line, end line.
