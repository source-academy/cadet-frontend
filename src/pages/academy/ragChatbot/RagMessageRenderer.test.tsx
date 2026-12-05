import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import RagMessageRenderer from './RagMessageRenderer';

vi.mock(
  'src/pages/sicp/subcomponents/chatbot/ChatbotCodeSnippet',
  () => import('./__fixtures__/ChatbotCodeSnippet'),
);

function renderMessage(content: string) {
  return render(
    RagMessageRenderer(
      { id: 'message', role: 'assistant', content },
      { activeSnippetId: '', setActiveSnippetId: vi.fn() },
    ),
  );
}

test.each([
  ['```\ndisplay(1);\n```', 'javascript'],
  ['```javascript\ndisplay(1);\n```', 'javascript'],
  ['```python\nprint(1)\n```', 'python'],
  ['    display(1);', 'javascript'],
])('renders block code as an interactive snippet: %s', (content, language) => {
  renderMessage(content);
  expect(screen.getByTestId('code-snippet')).toHaveAttribute('data-language', language);
});

test('preserves code contents and leaves inline code as native code', () => {
  const { container } = renderMessage(
    'Use `display(1)` to print.\n\n```\nconst value = 1;\ndisplay(value);\n```',
  );
  expect(container.querySelector('p code')).toHaveTextContent('display(1)');
  expect(screen.getAllByTestId('code-snippet')).toHaveLength(1);
  expect(screen.getByTestId('code-snippet').textContent).toBe('const value = 1;\ndisplay(value);');
});

test('gives separate blocks distinct snippet identifiers', () => {
  renderMessage('```\ndisplay(1);\n```\n\n```\ndisplay(2);\n```');
  const snippets = screen.getAllByTestId('code-snippet');
  expect(snippets).toHaveLength(2);
  expect(new Set(snippets.map(snippet => snippet.dataset.snippetId)).size).toBe(2);
});
