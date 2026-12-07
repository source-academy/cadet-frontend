import {
  OverlayToaster,
  type OverlayToasterProps,
  Position,
  type Toaster,
} from '@blueprintjs/core';

/**
 * React Testing Library (@testing-library/react) does not support refs and accessing component
 * instances based on their [Guiding Principles](https://testing-library.com/docs/guiding-principles)
 * and [FAQ](https://testing-library.com/docs/dom-testing-library/faq/).
 * - Thus we have to mock `notification` in our tests from this file (see `src/setupTests.ts`)
 * - This also means we can't test UI changes related to notification toasters since we are mocking
 *   the toaster (e.g. checking that the toast appears in our test UI)
 */
export let notification: Toaster;

const createToaster = async (props?: OverlayToasterProps) => {
  // Workaround no top-level await
  notification = await OverlayToaster.create(props);
};

createToaster({
  position: Position.TOP,
});
