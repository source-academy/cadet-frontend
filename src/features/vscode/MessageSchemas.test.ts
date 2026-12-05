import { expect, test } from 'vitest';

import Messages from './messages';
import { VscodeMessageSchema } from './MessageSchemas';

test.each([
  Messages.ExtensionPing('https://sourceacademy.org'),
  Messages.ExtensionPong(JSON.stringify({ accessToken: 'access', refreshToken: 'refresh' })),
  Messages.ExtensionPong(null),
  Messages.IsVsc(),
  Messages.NewEditor('assessment', 'Mission', 1, 2, '', 'display(1);', []),
  Messages.Text('playground', '1 + 1;'),
  Messages.EvalEditor('playground'),
  Messages.NotifyAssessmentsOverview(
    [{ id: 1, title: 'Mission', type: 'Mission', closeAt: '2026-01-01T00:00:00Z' }],
    1,
  ),
  Messages.Navigate('/playground'),
  Messages.McqQuestion('assessment', 'Mission', 1, 2, ['A', 'B']),
  Messages.McqAnswer('assessment', 'Mission', 1, 0),
  Messages.ResetEditor('playground', ''),
  Messages.AssessmentAnswer(1, '1 + 1;'),
  Messages.LoginWithBrowser('/login'),
  Messages.SetEditorBreakpoints('assessment', ['1']),
])('accepts the existing flat $type wire format', message => {
  expect(VscodeMessageSchema.parse(JSON.parse(JSON.stringify(message)))).toEqual(message);
});
