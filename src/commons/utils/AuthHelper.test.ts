import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test.each(['helper-first', 'constants-first'])(
  'initializes configured OAuth providers in %s order',
  async order => {
    vi.resetModules();
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER1', 'default-provider');
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER1_NAME', 'Default login');
    vi.stubEnv(
      'REACT_APP_OAUTH2_PROVIDER1_ENDPOINT',
      'https://auth.example/authorize?client_id=browser-client',
    );
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER1_SHOW_FOR_SCREEN', 'default');
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER2', 'nus-provider');
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER2_NAME', 'NUS login');
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER2_ENDPOINT', 'https://auth.example/nus');
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER2_SHOW_FOR_SCREEN', 'nus');
    vi.stubEnv('REACT_APP_OAUTH2_PROVIDER3', undefined);

    if (order === 'helper-first') {
      await import('./AuthHelper');
    } else {
      await import('./Constants');
    }
    const auth = await import('./AuthHelper');
    const { default: constants } = await import('./Constants');

    expect(constants.authProviders.get('default-provider')?.type).toBe('OAUTH2');
    expect([...constants.defaultAuthProviders.keys()]).toEqual(['default-provider']);
    expect([...constants.nusAuthProviders.keys()]).toEqual(['nus-provider']);
    expect(auth.getDefaultProvider()?.[0]).toBe('default-provider');
    expect(auth.getClientId('default-provider')).toBe('browser-client');
    const endpoint = new URL(auth.computeEndpointUrl('default-provider')!);
    expect(endpoint.searchParams.get('redirect_uri')).toBe(
      auth.computeFrontendRedirectUri('default-provider'),
    );
  },
);
