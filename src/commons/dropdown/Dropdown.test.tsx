import type { Store } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { type OverallState, Role } from 'src/commons/application/ApplicationTypes';
import type { UserCourse } from 'src/commons/application/types/SessionTypes';
import { mockInitialStore } from 'src/commons/mocks/StoreMocks';
import { renderTreeJson } from 'src/commons/utils/TestUtils';
import { EditorBinding, WorkspaceSettingsContext } from 'src/commons/WorkspaceSettingsContext';
import { expect, test, vi } from 'vitest';

import Dropdown from './Dropdown';

const getMockedStore = ({
  name,
  courses,
  courseId,
  superAdmin,
}: {
  name?: string;
  courses: UserCourse[];
  courseId: number;
  superAdmin?: boolean;
}) =>
  mockInitialStore({
    session: {
      name,
      courses,
      courseId,
      superAdmin,
    },
  });

const getElement = (mockStore: Store<OverallState>) => (
  <Provider store={mockStore}>
    <WorkspaceSettingsContext.Provider value={[{ editorBinding: EditorBinding.NONE }, vi.fn()]}>
      <MemoryRouter>
        <Dropdown />
      </MemoryRouter>
    </WorkspaceSettingsContext.Provider>
  </Provider>
);

test('Dropdown does not mount Profile, DropdownCourses and DropdownCreateCourses components when a user is not logged in', async () => {
  const mockStore = getMockedStore({
    courses: [],
    courseId: 1,
  });
  const app = getElement(mockStore);
  const tree = await renderTreeJson(app);
  expect(tree).toMatchSnapshot();

  // TODO: Expect the Profile component to NOT be mounted
});

test('Dropdown correctly mounts Profile and DropdownCourses components when a user is logged in', async () => {
  const mockStore = getMockedStore({
    name: 'Some user',
    courses: [],
    courseId: 1,
  });
  const app = getElement(mockStore);
  const tree = await renderTreeJson(app);
  expect(tree).toMatchSnapshot();

  // TODO: Expect the Profile component to be mounted
});

const course = (courseId: number, role: Role): UserCourse => ({
  courseId,
  courseName: `Course ${courseId}`,
  courseShortName: `C${courseId}`,
  role,
  viewable: true,
});

const openMenu = (courses: UserCourse[], superAdmin?: boolean) => {
  render(getElement(getMockedStore({ name: 'Some user', courses, courseId: 1, superAdmin })));
  fireEvent.click(screen.getByRole('button'));
};

test('Create Course is shown to a user who is admin of a course', async () => {
  openMenu([course(1, Role.Student), course(2, Role.Admin)]);
  expect(await screen.findByText('Create Course')).toBeTruthy();
});

test('Create Course is not shown to students or staff', async () => {
  openMenu([course(1, Role.Student), course(2, Role.Staff)]);
  expect(await screen.findByText('My Courses')).toBeTruthy();
  expect(screen.queryByText('Create Course')).toBeNull();
});

test('Create Course is shown to a super admin who is not admin of any course', async () => {
  openMenu([course(1, Role.Student)], true);
  expect(await screen.findByText('Create Course')).toBeTruthy();
});

test('Create Course is not shown to a logged-in user with no courses', async () => {
  openMenu([]);
  expect(await screen.findByText('My Courses')).toBeTruthy();
  expect(screen.queryByText('Create Course')).toBeNull();
});
