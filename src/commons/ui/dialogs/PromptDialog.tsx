import { InputGroup, Intent } from '@blueprintjs/core';
import { useEffect, useRef, useState } from 'react';

import ConfirmDialog, { type ConfirmDialogProps } from './ConfirmDialog';

export type PromptDialogProps<T> = Omit<ConfirmDialogProps<T>, 'onResponse' | 'choices'> & {
  defaultValue?: string;
  enterResponse?: T;
  onResponse: (buttonResponse: T, value: string) => void;
  validationFunction?: (value: string) => boolean;
  choices: Array<ConfirmDialogProps<T>['choices'][0] & { disableOnInvalid?: boolean }>;
};

function PromptDialog<T>({
  enterResponse,
  validationFunction,
  defaultValue,
  escapeResponse,
  onResponse,
  contents,
  choices: initialChoices,
  ...dialogProps
}: PromptDialogProps<T>): React.ReactElement<PromptDialogProps<T>> {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isValid, setIsValid] = useState(
    !validationFunction || validationFunction(defaultValue || ''),
  );
  useEffect(() => {
    if (!inputRef.current) {
      return;
    }

    setIsValid(!validationFunction || validationFunction(inputRef.current.value));
  }, [validationFunction]);

  const returnResponse = (buttonResponse: T) => {
    if (
      buttonResponse === escapeResponse ||
      !validationFunction ||
      validationFunction(inputRef.current!.value)
    ) {
      onResponse(buttonResponse, inputRef.current?.value || '');
    }
  };

  const choices: PromptDialogProps<T>['choices'] = initialChoices.map(choice => ({
    ...choice,
    props: {
      ...choice.props,
      disabled: choice.disableOnInvalid && !isValid,
    },
  }));
  const handleEnter = enterResponse
    ? (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.keyCode === 13) {
          returnResponse(enterResponse);
        }
      }
    : undefined;
  const handleValidate = validationFunction
    ? (e: React.ChangeEvent<HTMLInputElement>) => {
        if (validationFunction(e.target.value) !== isValid) {
          setIsValid(!isValid);
        }
      }
    : undefined;
  return (
    <ConfirmDialog
      {...dialogProps}
      escapeResponse={escapeResponse}
      onResponse={returnResponse}
      choices={choices}
      contents={
        <>
          {contents}
          <InputGroup
            autoFocus
            defaultValue={defaultValue}
            inputRef={inputRef}
            onKeyDown={handleEnter}
            onChange={handleValidate}
            intent={isValid ? Intent.NONE : Intent.DANGER}
          />
        </>
      }
    />
  );
}

export default PromptDialog;
