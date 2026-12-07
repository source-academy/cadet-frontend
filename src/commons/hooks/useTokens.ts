import type { Tokens } from '../application/types/SessionTypes';
import { useAppSelector } from './useAppSelector';

// Overload for useTokens
type UseTokens = {
  (): Tokens;
  (options: { throwWhenEmpty: true }): Tokens;
  (options: { throwWhenEmpty: false }): Partial<Tokens>;
};

/**
 * Returns the access token and refresh token from the session.
 * @param throwWhenEmpty (optional) If true, throws an error if no tokens are found.
 */
export const useTokens: UseTokens = ({ throwWhenEmpty = true } = {}) => {
  const accessToken = useAppSelector(state => state.session.accessToken);
  const refreshToken = useAppSelector(state => state.session.refreshToken);
  if (throwWhenEmpty && (!accessToken || !refreshToken)) {
    throw new Error('No access token or refresh token found');
  }
  return { accessToken, refreshToken } as Tokens;
};
