import { Icon } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { Link } from 'react-router';

type Props = {
  children: React.ReactNode;
  id: string | undefined;
  onAnchor: React.RefCallback<HTMLAnchorElement>;
  top: number;
};

function AnchorLink({ id, onAnchor, children, top }: Props) {
  return (
    <div className="sicp-anchor-link-container">
      {id && (
        <Link className="sicp-anchor-link" style={{ top }} ref={onAnchor} to={id}>
          <Icon icon={IconNames.LINK} />
        </Link>
      )}
      {children}
    </div>
  );
}

export default AnchorLink;
