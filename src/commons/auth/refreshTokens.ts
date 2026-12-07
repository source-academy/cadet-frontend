import type { Tokens } from '../application/types/SessionTypes';

type RefreshRequest = (
  path: string,
  method: 'POST',
  options: { body: { refresh_token: string } },
) => Promise<Response | null>;

export async function refreshTokens(
  refreshToken: string,
  sendRequest: RefreshRequest,
): Promise<Tokens | null> {
  const response = await sendRequest('auth/refresh', 'POST', {
    body: { refresh_token: refreshToken },
  });
  if (!response) {
    return null;
  }
  const tokens = await response.json();
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
  };
}
