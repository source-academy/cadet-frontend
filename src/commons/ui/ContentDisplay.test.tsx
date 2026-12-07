import { expect, test } from 'vitest';

import { renderTreeJson } from '../utils/TestUtils';
import ContentDisplay, { type ContentDisplayProps } from './ContentDisplay';

const mockProps: ContentDisplayProps = {
  display: <div> Test Content </div>,
};

test('ContentDisplay page renders correctly', async () => {
  const app = <ContentDisplay {...mockProps} />;
  const tree = await renderTreeJson(app);
  expect(tree).toMatchSnapshot();
});
