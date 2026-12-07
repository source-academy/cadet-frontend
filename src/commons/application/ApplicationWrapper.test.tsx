import { act, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, type RouteObject, RouterProvider } from 'react-router';
import { createStore } from 'src/commons/application/store';
import { getFullAcademyRouterConfig, playgroundOnlyRouterConfig } from 'src/routes/router-config';
import { beforeEach, describe, expect, test } from 'vitest';

const ROUTE_INITIALIZATION_TIMEOUT_MS = 10_000;

async function expectUnknownRoute(
  routerConfig: RouteObject[],
  store: ReturnType<typeof createStore>,
) {
  const router = createMemoryRouter(routerConfig, { initialEntries: ['/unknown'] });
  let view: ReturnType<typeof render> | undefined;
  try {
    // Route modules load asynchronously. Finish initialization before rendering the route under test.
    await waitFor(() => expect(router.state.initialized).toBe(true), {
      timeout: ROUTE_INITIALIZATION_TIMEOUT_MS,
    });
    await act(async () => {
      view = render(
        <Provider store={store}>
          <RouterProvider router={router} />
        </Provider>,
      );
    });
    expect(
      await screen.findByTestId(
        'NotFound-Component',
        {},
        { timeout: ROUTE_INITIALIZATION_TIMEOUT_MS },
      ),
    ).toBeInTheDocument();
    expect(router.state.navigation.state).toBe('idle');
  } finally {
    // Own the router's lifetime and flush React cleanup before Vitest closes the worker RPC.
    await act(async () => {
      view?.unmount();
      router.dispose();
    });
  }
}

describe('ApplicationWrapper', () => {
  let store: ReturnType<typeof createStore>;
  beforeEach(() => {
    store = createStore();
  });

  test(
    'ApplicationWrapper renders NotFound on unknown routes (Full Academy)',
    async () => {
      await expectUnknownRoute(
        getFullAcademyRouterConfig({ name: 'Bob', isLoggedIn: true, courseId: 1 }),
        store,
      );
    },
    ROUTE_INITIALIZATION_TIMEOUT_MS * 2,
  );

  test(
    'ApplicationWrapper renders NotFound on unknown routes (Playground Only)',
    async () => {
      await expectUnknownRoute(playgroundOnlyRouterConfig, store);
    },
    ROUTE_INITIALIZATION_TIMEOUT_MS * 2,
  );
});
