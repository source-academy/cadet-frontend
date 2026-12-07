import { expect, test, vi } from 'vitest';

import { refreshTokens } from './refreshTokens';

test('exchanges a refresh token using the supplied transport and maps the API response', async () => {
  const sendRequest = vi
    .fn()
    .mockResolvedValue(
      new Response(JSON.stringify({ access_token: 'new-access', refresh_token: 'new-refresh' })),
    );

  await expect(refreshTokens('old-refresh', sendRequest)).resolves.toEqual({
    accessToken: 'new-access',
    refreshToken: 'new-refresh',
  });
  expect(sendRequest).toHaveBeenCalledWith('auth/refresh', 'POST', {
    body: { refresh_token: 'old-refresh' },
  });
});

test('returns null when the transport rejects the token exchange', async () => {
  const sendRequest = vi.fn().mockResolvedValue(null);

  await expect(refreshTokens('expired-refresh', sendRequest)).resolves.toBeNull();
});
