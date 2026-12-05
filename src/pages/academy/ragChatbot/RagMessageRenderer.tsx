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
        code({ node, className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || '');
          const inline = !match && String(children).includes('\n');
          const lang = match ? match[1] : 'javascript';
          const code = String(children).replace(/\n$/, '');
          const snippetId = `${message.id}-code-${node?.position?.start.offset ?? 0}`;

          return !inline ? (
            <ChatbotCodeSnippet
              key={snippetId}
              id={snippetId}
              code={code}
              activeSnippetId={activeSnippetId}
              setActiveSnippet={setActiveSnippetId}
              language={lang}
            />
          ) : (
            <code className={className} {...props}>
              {children}
            </code>
          );
        },
      }}
    >
      {message.content}
    </ReactMarkdown>
  );
}

export default RagMessageRenderer;
