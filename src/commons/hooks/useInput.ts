import { useState } from 'react';

/**
 * This hook creates an input prop that can
 * be attached as props for text fields.
 * When attached as prop, any change in the text field
 * will cause the value of the hook to change
 *
 * @param defaultValue default value of input field
 */
export function useInput(defaultValue: string) {
  const [value, setValue] = useState(defaultValue);

  return {
    value,
    setValue,
    inputProps: {
      value,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setValue(event.currentTarget.value);
      },
    },
  };
}
