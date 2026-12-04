import { useAppSelector } from './useAppSelector';

/**
 * Returns session related information.
 */
export const useSession = () => {
  const session = useAppSelector(state => state.session);
  const isLoggedIn = typeof session.name === 'string';
  const isEnrolledInACourse = !!session.role;

  return {
    ...session,
    isEnrolledInACourse,
    isLoggedIn,
  };
};
