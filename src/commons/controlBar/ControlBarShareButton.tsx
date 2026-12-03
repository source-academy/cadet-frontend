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
import { useRef, useState } from 'react';
import CopyToClipboard from 'src/commons/utils/CopyToClipboard';

import ControlButton from '../ui/ControlButton';
import Constants from '../utils/Constants';

type Props = {
  handleGenerateLz?: () => void;
  handleShortenURL: (s: string) => void;
  handleUpdateShortURL: (s: string) => void;
  queryString?: string;
  shortURL?: string;
  isSicp?: boolean;
};

function ControlBarShareButton({
  handleGenerateLz,
  handleShortenURL,
  handleUpdateShortURL,
  queryString,
  shortURL,
  isSicp,
}: Props) {
  const shareInputElem = useRef<HTMLInputElement>(null);
  const [keyword, setKeyword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [previousShortURL, setPreviousShortURL] = useState(shortURL);

  if (previousShortURL !== shortURL) {
    setPreviousShortURL(shortURL);
    setKeyword('');
    setIsLoading(false);
  }

  function toggleButton() {
    handleGenerateLz?.();
    handleUpdateShortURL('');
    setKeyword('');
    setIsLoading(false);
  }

  function selectShareInputText() {
    shareInputElem.current?.focus();
    shareInputElem.current?.select();
  }

  const shareButtonPopoverContent =
    queryString === undefined ? (
      <Text>
        Share your programs! Type something into the editor (left), then click on this button again.
      </Text>
    ) : isSicp ? (
      <div>
        <input defaultValue={queryString} readOnly ref={shareInputElem} />
        <Tooltip content="Copy link to clipboard">
          <CopyToClipboard text={queryString}>
            <ControlButton icon={IconNames.DUPLICATE} onClick={selectShareInputText} />
          </CopyToClipboard>
        </Tooltip>
      </div>
    ) : (
      <>
        {!shortURL || shortURL === 'ERROR' ? (
          !isLoading || shortURL === 'ERROR' ? (
            <div>
              {Constants.urlShortenerBase}&nbsp;
              <input
                placeholder="custom string (optional)"
                value={keyword}
                onChange={event => setKeyword(event.currentTarget.value)}
                style={{ width: 175 }}
              />
              <ControlButton
                label="Get Link"
                icon={IconNames.SHARE}
                onClick={() => {
                  handleShortenURL(keyword);
                  setIsLoading(true);
                }}
              />
            </div>
          ) : (
            <div>
              <NonIdealState
                description="Generating Shareable Link..."
                icon={<Spinner size={SpinnerSize.SMALL} />}
              />
            </div>
          )
        ) : (
          <div key={shortURL}>
            <input defaultValue={shortURL} readOnly ref={shareInputElem} />
            <Tooltip content="Copy link to clipboard">
              <CopyToClipboard text={shortURL}>
                <ControlButton icon={IconNames.DUPLICATE} onClick={selectShareInputText} />
              </CopyToClipboard>
            </Tooltip>
          </div>
        )}
      </>
    );

  return (
    <Popover
      popoverClassName="Popover-share"
      inheritDarkTheme={false}
      content={shareButtonPopoverContent}
    >
      <Tooltip content="Get shareable link" placement={Position.TOP}>
        <ControlButton label="Share" icon={IconNames.SHARE} onClick={toggleButton} />
      </Tooltip>
    </Popover>
  );
}

export default ControlBarShareButton;
