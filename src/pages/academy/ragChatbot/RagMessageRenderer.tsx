import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { RenderMessageContext } from 'src/commons/chatbot/ChatBox';
import type { ChatMessage } from 'src/commons/chatbot/types';
import ChatbotCodeSnippet from 'src/pages/sicp/subcomponents/chatbot/ChatbotCodeSnippet';

function RagMessageRenderer(message: ChatMessage, ctx: RenderMessageContext) {
  const { activeSnippetId, setActiveSnippetId } = ctx;
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        pre({ node, children, ...props }) {
          const codeNode = node?.children.find(
            child => child.type === 'element' && child.tagName === 'code',
          );
          if (codeNode?.type !== 'element') {
            return <pre {...props}>{children}</pre>;
          }
          const match = /language-(\w+)/.exec(String(codeNode.properties.className ?? ''));
          const lang = match ? match[1] : 'javascript';
          const code = codeNode.children
            .map(child => (child.type === 'text' ? child.value : ''))
            .join('')
            .replace(/\n$/, '');
          const snippetId = `${message.id}-code-${node?.position?.start.offset ?? 0}`;

          return (
            <ChatbotCodeSnippet
              key={snippetId}
              id={snippetId}
              code={code}
              activeSnippetId={activeSnippetId}
              setActiveSnippet={setActiveSnippetId}
              language={lang}
            />
          );
        },
      }}
    >
      {message.content}
    </ReactMarkdown>
  );
}

export default RagMessageRenderer;
