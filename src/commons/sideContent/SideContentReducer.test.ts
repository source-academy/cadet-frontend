import { describe, expect, test } from 'vitest';

import { defaultSideContentManager } from '../application/ApplicationTypes';
import { alertSideContent, visitSideContent } from './SideContentActions';
import { SideContentReducer } from './SideContentReducer';
import { SideContentType } from './SideContentTypes';

describe('alertSideContent', () => {
  test('alerts a tab that is not open', () => {
    const state = SideContentReducer(
      defaultSideContentManager,
      alertSideContent(SideContentType.testcases, 'playground'),
    );
    expect(state.playground.alerts).toEqual([SideContentType.testcases]);
  });

  test('does not alert the tab that is open', () => {
    const open = SideContentReducer(
      defaultSideContentManager,
      visitSideContent(SideContentType.testcases, undefined, 'playground'),
    );
    const state = SideContentReducer(
      open,
      alertSideContent(SideContentType.testcases, 'playground'),
    );
    expect(state.playground.alerts).toEqual([]);
  });

  test('alerts a tab only once', () => {
    const once = SideContentReducer(
      defaultSideContentManager,
      alertSideContent(SideContentType.testcases, 'playground'),
    );
    const twice = SideContentReducer(
      once,
      alertSideContent(SideContentType.testcases, 'playground'),
    );
    expect(twice.playground.alerts).toEqual([SideContentType.testcases]);
  });

  test('visiting a tab clears its alert', () => {
    const alerted = SideContentReducer(
      defaultSideContentManager,
      alertSideContent(SideContentType.testcases, 'playground'),
    );
    const state = SideContentReducer(
      alerted,
      visitSideContent(SideContentType.testcases, undefined, 'playground'),
    );
    expect(state.playground.alerts).toEqual([]);
  });
});
