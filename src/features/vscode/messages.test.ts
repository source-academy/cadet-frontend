import { expect, test, vi } from 'vitest';

import Messages, { sendToFrontend, sendToWebview } from './messages';

test.each([
  [
    Messages.ExtensionPing('https://sourceacademy.org'),
    { type: 'ExtensionPing', frontendOrigin: 'https://sourceacademy.org' },
  ],
  [Messages.ExtensionPong('token'), { type: 'ExtensionPong', token: 'token' }],
  [Messages.ExtensionPong(null), { type: 'ExtensionPong', token: null }],
  [
    Messages.Text('playground', 'display(1);'),
    { type: 'Text', workspaceLocation: 'playground', code: 'display(1);' },
  ],
  [Messages.EvalEditor('assessment'), { type: 'EvalEditor', workspaceLocation: 'assessment' }],
  [Messages.Navigate('/playground'), { type: 'Navigate', route: '/playground' }],
  [Messages.LoginWithBrowser('/login'), { type: 'LoginWithBrowser', route: '/login' }],
  [Messages.IsVsc(), { type: 'IsVsc' }],
])('keeps fields at the top level of $type messages', (message, expected) => {
  expect(message).toEqual(expected);
});

test('preserves the complete editor initialization message', () => {
  expect(Messages.NewEditor('playground', 'Assessment', 2, 1, 'prepend', 'code', ['3'])).toEqual({
    type: 'NewEditor',
    workspaceLocation: 'playground',
    assessmentName: 'Assessment',
    questionId: 2,
    chapter: 1,
    prepend: 'prepend',
    initialCode: 'code',
    breakpoints: ['3'],
  });
});

test('sends the flat message unchanged through both transports', () => {
  const message = Messages.Text('playground', 'display(1);');
  const postMessage = vi.spyOn(window.parent, 'postMessage').mockImplementation(() => {});
  const panel = { webview: { postMessage: vi.fn() } };
  try {
    sendToWebview(message);
    expect(postMessage).toHaveBeenCalledExactlyOnceWith(message, '*');
    sendToFrontend(panel, message);
    expect(panel.webview.postMessage).toHaveBeenCalledExactlyOnceWith(message);
  } finally {
    postMessage.mockRestore();
  }
});
