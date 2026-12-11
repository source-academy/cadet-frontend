type Props = {
  id: string;
  code: string;
  language?: string;
};

function ChatbotCodeSnippet({ id, code, language }: Props) {
  return (
    <div data-testid="code-snippet" data-snippet-id={id} data-language={language}>
      {code}
    </div>
  );
}

export default ChatbotCodeSnippet;
