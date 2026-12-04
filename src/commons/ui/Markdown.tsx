import { Classes } from '@blueprintjs/core';
import classNames from 'classnames';
import DOMPurify from 'dompurify';
import { Converter } from 'showdown';

type Props = {
  className?: string;
  content: string;
  openLinksInNewWindow?: boolean;
  simplifiedAutoLink?: boolean;
  strikethrough?: boolean;
  tasklists?: boolean;
};

function Markdown({
  className,
  content,
  openLinksInNewWindow,
  simplifiedAutoLink,
  strikethrough,
  tasklists,
}: Props) {
  const converter = new Converter({
    tables: true,
    simplifiedAutoLink: simplifiedAutoLink,
    strikethrough: strikethrough,
    tasklists: tasklists,
    openLinksInNewWindow: openLinksInNewWindow,
  });

  return (
    <div
      className={classNames(className ? className : 'md', Classes.RUNNING_TEXT)}
      dangerouslySetInnerHTML={{
        __html: DOMPurify.sanitize(converter.makeHtml(content), {
          USE_PROFILES: { html: true },
          ADD_ATTR: ['target'],
        }),
      }}
    />
  );
}

export default Markdown;
