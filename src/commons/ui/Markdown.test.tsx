import { expect, test } from 'vitest';

import { renderTreeJson } from '../utils/TestUtils';
import Markdown from './Markdown';

const content = 'Welcome to the **Source Academy** [playground](https://sourceacademy.org).';

test('Markdown page renders correctly', async () => {
  const tree = await renderTreeJson(<Markdown content={content} openLinksInNewWindow />);
  expect(tree).toMatchSnapshot();
});
