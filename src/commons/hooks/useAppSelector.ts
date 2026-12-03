// eslint-disable-next-line no-restricted-imports
import { type TypedUseSelectorHook, useSelector } from 'react-redux';

import type { OverallState } from '../application/ApplicationTypes';

/** Typed version of useSelector. Use this instead of the useSelector hook. */
export const useAppSelector: TypedUseSelectorHook<OverallState> = useSelector;
