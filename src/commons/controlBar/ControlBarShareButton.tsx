import {
  NonIdealState,
  Popover,
  Position,
  Spinner,
  SpinnerSize,
  Text,
  Tooltip,
} from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useRef } from 'react';
import CopyToClipboard from 'src/commons/utils/CopyToClipboard';
import type { ShareLinkState } from 'src/features/playground/PlaygroundTypes';

import ControlButton from '../ui/ControlButton';
import Constants from '../utils/Constants';

type Props = {
  handleGenerateLz?: () => void;
  handleShortenURL: (keyword: string) => void;
  handleResetShareLink: () => void;
  queryString?: string;
  shareLink: ShareLinkState;
  isSicp?: boolean;
};

function ControlBarShareButton({
  handleGenerateLz,
  handleShortenURL,
  handleResetShareLink,
  queryString,
  shareLink,
  isSicp,
}: Props) {
  const shareInputElem = useRef<HTMLInputElement>(null);
  const keywordInputElem = useRef<HTMLInputElement>(null);

  function toggleButton() {
    handleGenerateLz?.();
    handleResetShareLink();
    if (keywordInputElem.current) {
      keywordInputElem.current.value = '';
    }
  }

  function selectShareInputText() {
    shareInputElem.current?.focus();
    shareInputElem.current?.select();
  }

  const url = isSicp ? queryString : shareLink.status === 'ready' ? shareLink.url : undefined;
  let content: React.ReactNode;
  if (queryString === undefined) {
    content = (
      <Text>
        Share your programs! Type something into the editor (left), then click on this button again.
      </Text>
    );
  } else if (url !== undefined) {
    content = (
      <div key={url}>
        <input defaultValue={url} readOnly ref={shareInputElem} />
        <Tooltip content="Copy link to clipboard">
          <CopyToClipboard text={url}>
            <ControlButton icon={IconNames.DUPLICATE} onClick={selectShareInputText} />
          </CopyToClipboard>
        </Tooltip>
      </div>
    );
  } else if (shareLink.status === 'generating') {
    content = (
      <div>
        <NonIdealState
          description="Generating Shareable Link..."
          icon={<Spinner size={SpinnerSize.SMALL} />}
        />
      </div>
    );
  } else {
    content = (
      <div key={shareLink.status}>
        {Constants.urlShortenerBase}&nbsp;
        <input
          placeholder="custom string (optional)"
          defaultValue=""
          ref={keywordInputElem}
          style={{ width: 175 }}
        />
        <ControlButton
          label="Get Link"
          icon={IconNames.SHARE}
          onClick={() => handleShortenURL(keywordInputElem.current?.value ?? '')}
        />
      </div>
    );
  }

  return (
    <Popover popoverClassName="Popover-share" inheritDarkTheme={false} content={content}>
      <Tooltip content="Get shareable link" placement={Position.TOP}>
        <ControlButton label="Share" icon={IconNames.SHARE} onClick={toggleButton} />
      </Tooltip>
    </Popover>
  );
}

export default ControlBarShareButton;
