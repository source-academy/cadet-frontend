// eslint-disable-next-line no-restricted-imports
import { useDispatch } from 'react-redux';

import type { SourceActionType } from '../utils/ActionsHelper';

export const useAppDispatch: () => React.Dispatch<SourceActionType> = useDispatch;
