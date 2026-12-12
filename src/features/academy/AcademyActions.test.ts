import { Role } from 'src/commons/application/ApplicationTypes';
import type { UpdateCourseConfiguration } from 'src/commons/application/types/SessionTypes';
import type { UsernameRoleGroup } from 'src/features/adminPanel/subcomponents/AddUserPanel';
import { expect, test } from 'vitest';

import AcademyActions from './AcademyActions';

test('addNewUsersToCourse generates correct action object', () => {
  const users: UsernameRoleGroup[] = [
    { username: 'student1', role: Role.Student },
    { username: 'staff1', role: Role.Staff },
  ];
  const provider: string = 'test';

  const action = AcademyActions.addNewUsersToCourse(users, provider);
  expect(action).toEqual({
    type: AcademyActions.addNewUsersToCourse.type,
    payload: {
      users,
      provider,
    },
  });
});

test('createCourse generates correct action object', () => {
  const courseConfig: UpdateCourseConfiguration = {
    courseName: 'CS1101S Programming Methodology (AY20/21 Sem 1)',
    courseShortName: 'CS1101S',
    viewable: true,
    enableGame: true,
    enableAchievements: true,
    enableOverallLeaderboard: true,
    enableContestLeaderboard: true,
    sourceChapter: 1,
    moduleHelpText: 'Help Text',
  };

  const action = AcademyActions.createCourse(courseConfig);
  expect(action).toEqual({
    type: AcademyActions.createCourse.type,
    payload: courseConfig,
  });
});
