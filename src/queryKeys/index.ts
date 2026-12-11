import { mergeQueryKeys } from '@lukemorales/query-key-factory';

import { contributors } from './contributors';
import { sicp } from './sicp';

// Merge all query keys into a single store
export const queries = mergeQueryKeys(
  // TODO(#4673): Add more query key stores as needed
  contributors,
  sicp,
);
