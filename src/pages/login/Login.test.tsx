import type { Store } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import SessionActions from 'src/commons/application/actions/SessionActions';
import type { OverallState } from 'src/commons/application/ApplicationTypes';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { beforeEach, describe, expect, type Mock, test, vi } from 'vitest';

import { mockInitialStore } from '../../commons/mocks/StoreMocks';
import { Component as LoginCallback } from '../../routes/login/callback';
import { Component as LoginPage } from '../../routes/login/index';
import Login from './Login';

vi.mock('src/commons/hooks/useAppDispatch', async importActual => ({
  ...(await importActual()),
  useAppDispatch: vi.fn(),
}));
const useDispatchMock = useAppDispatch as Mock;
const dispatchMock = vi.fn();

vi.mock('../../commons/utils/Constants', () => {
  return {
    __esModule: true,
    default: {
      defaultAuthProviders: new Map([['luminus', { name: 'LumiNUS' }]]),
    },
  };
});

// https://stackoverflow.com/a/74525026
const navigateSpy = vi.fn();
vi.mock('react-router', async importActual => ({
  ...(await importActual()),
  useNavigate: () => navigateSpy,
}));

const createTestComponent = (mockStore: Store<OverallState>, location: string) => {
  const router = createMemoryRouter(
    [
      {
        path: 'login',
        element: <Login />,
        children: [
          { path: '', element: <LoginPage /> },
          { path: 'callback', element: <LoginCallback /> },
        ],
      },
    ],
    { initialEntries: [location] },
  );
  return (
    <Provider store={mockStore}>
      <RouterProvider router={router} />
    </Provider>
  );
};

describe('Login', () => {
  beforeEach(() => {
    useDispatchMock.mockReturnValue(dispatchMock);
    dispatchMock.mockClear();
  });

  test('Login renders correctly', async () => {
    const store = mockInitialStore();
    const app = createTestComponent(store, '/login');
    const tree = render(app);
    expect(await tree.findByText('Log in with LumiNUS')).toBeTruthy();
  });

  test('Loading login renders correctly', async () => {
    const store = mockInitialStore();
    const app = createTestComponent(store, '/login/callback?code=abcde');
    const tree = render(app);
    expect(await tree.findByText('Logging In...')).toBeTruthy();
  });

  test('Dispatches fetchAuth when auth provider code is present and NOT logged in', () => {
    const providerId = 'luminus';
    const code = 'abcde';
    const store = mockInitialStore();
    const app = createTestComponent(store, `/login/callback?code=${code}&provider=${providerId}`);
    render(app);

    expect(dispatchMock).toHaveBeenCalledWith(SessionActions.fetchAuth(code, providerId));
  });

  describe('When isLoggedIn and no course', () => {
    test('/login redirects to /welcome', () => {
      const store = mockInitialStore({
        session: {
          name: 'Bob',
        },
      });
      const app = createTestComponent(store, '/login');
      render(app);

      expect(navigateSpy).toHaveBeenCalledWith('/welcome');
    });

    test('/login/callback redirects to /welcome', () => {
      const store = mockInitialStore({
        session: {
          name: 'Bob',
        },
      });
      const app = createTestComponent(store, '/login/callback?code=abc');
      render(app);

      expect(navigateSpy).toHaveBeenCalledWith('/welcome');
    });
  });

  describe('When isLoggedIn and has course', () => {
    test('/login redirects to /courses/<courseId>', () => {
      const courseId = 2;
      const store = mockInitialStore({
        session: {
          name: 'Bob',
          courseId,
        },
      });
      const app = createTestComponent(store, '/login');
      render(app);

      expect(navigateSpy).toHaveBeenCalledWith(`/courses/${courseId}`);
    });

    test('/login/callback redirects to /courses/<courseId>', () => {
      const courseId = 2;
      const store = mockInitialStore({
        session: {
          name: 'Bob',
          courseId,
        },
      });
      const app = createTestComponent(store, '/login/callback');
      render(app);

      expect(navigateSpy).toHaveBeenCalledWith(`/courses/${courseId}`);
    });
  });

  test('/login/callback redirects to /login when not isLoggedIn, nor code', () => {
    const store = mockInitialStore();
    const app = createTestComponent(store, '/login/callback');
    render(app);

    expect(navigateSpy).toHaveBeenCalledWith('/login');
  });
});
