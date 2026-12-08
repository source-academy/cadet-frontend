import { RuleTester } from 'eslint';
import rule from './todo-needs-issue.mjs';

const tester = new RuleTester();
tester.run('todo-needs-issue', rule, {
  valid: [
    '// TODO(#123): tracked',
    '/* FIXME(#42): tracked */',
    '// see the TODO above',
    'const text = "TODO: not a comment";',
    '/*\n * TODO(#123): tracked\n */',
  ],
  invalid: [
    { code: '// TODO: untracked', errors: [{ messageId: 'missingIssue' }] },
    { code: '// FIXME missing issue', errors: [{ messageId: 'missingIssue' }] },
    { code: 'const value = 1; // TODO: fix', errors: [{ messageId: 'missingIssue' }] },
    { code: '/*\n * TODO\n */', errors: [{ messageId: 'missingIssue' }] },
    { code: '// TODO(#abc): invalid', errors: [{ messageId: 'missingIssue' }] },
  ],
});
