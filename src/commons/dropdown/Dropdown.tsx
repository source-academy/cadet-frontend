import { Menu, MenuItem, Popover, Position } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useState } from 'react';
import { useAppDispatch } from 'src/commons/utils/Hooks';

import { logOut } from '../application/actions/CommonsActions';
import { Role } from '../application/ApplicationTypes';
import ControlButton from '../ControlButton';
import Profile from '../profile/Profile';
import { useSession } from '../utils/Hooks';
import DropdownAbout from './DropdownAbout';
import DropdownCourses from './DropdownCourses';
import DropdownCreateCourse from './DropdownCreateCourse';
import DropdownHelp from './DropdownHelp';
import DropdownSettings from './DropdownSettings';

function Dropdown() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMyCoursesOpen, setIsMyCoursesOpen] = useState(false);
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);

  const { isLoggedIn, name, courses, courseId, superAdmin } = useSession();
  const dispatch = useAppDispatch();
  const handleLogOut = () => dispatch(logOut());

  const toggleSettingsOpen = () => {
    setIsSettingsOpen(oldValue => !oldValue);
  };
  const toggleAboutOpen = () => {
    setIsAboutOpen(oldValue => !oldValue);
  };
  const toggleHelpOpen = () => setIsHelpOpen(oldValue => !oldValue);
  const toggleProfileOpen = () => setIsProfileOpen(oldValue => !oldValue);
  const toggleMyCoursesOpen = () => setIsMyCoursesOpen(oldValue => !oldValue);
  const toggleCreateCourseOpen = () => setIsCreateCourseOpen(oldValue => !oldValue);

  const profile =
    isLoggedIn && courseId != null ? (
      // Name is defined when user is logged in
      <MenuItem icon={IconNames.USER} onClick={toggleProfileOpen} text={titleCase(name!)} />
    ) : null;

  const myCourses = isLoggedIn ? (
    <MenuItem icon={IconNames.PROPERTIES} onClick={toggleMyCoursesOpen} text={'My Courses'} />
  ) : null;

  // Super admins and admins of at least one course can create courses; the backend enforces the
  // same rule (source-academy/backend#1411).
  const canCreateCourse =
    isLoggedIn && (superAdmin === true || courses.some(course => course.role === Role.Admin));

  const createCourse = canCreateCourse ? (
    <MenuItem icon={IconNames.ADD} onClick={toggleCreateCourseOpen} text={'Create Course'} />
  ) : null;

  const logout = isLoggedIn ? (
    <MenuItem icon={IconNames.LOG_OUT} text={'Logout'} onClick={handleLogOut} />
  ) : null;

  const menu = (
    <Menu>
      {profile}
      {myCourses}
      {createCourse}
      <MenuItem icon={IconNames.COG} onClick={toggleSettingsOpen} text={'Settings'} />
      <MenuItem icon={IconNames.HELP} onClick={toggleAboutOpen} text={'About'} />
      <MenuItem icon={IconNames.ERROR} onClick={toggleHelpOpen} text={'Help'} />
      {logout}
    </Menu>
  );

  return (
    <>
      <Popover content={menu} inheritDarkTheme={false} placement={Position.BOTTOM}>
        <ControlButton icon={IconNames.CARET_DOWN} />
      </Popover>
      <DropdownSettings isOpen={isSettingsOpen} onClose={toggleSettingsOpen} />
      <DropdownAbout isOpen={isAboutOpen} onClose={toggleAboutOpen} />
      <DropdownHelp isOpen={isHelpOpen} onClose={toggleHelpOpen} />
      {isLoggedIn ? (
        <>
          <DropdownCourses
            isOpen={isMyCoursesOpen}
            onClose={toggleMyCoursesOpen}
            courses={courses}
            courseId={courseId}
          />
          {canCreateCourse ? (
            <DropdownCreateCourse isOpen={isCreateCourseOpen} onClose={toggleCreateCourseOpen} />
          ) : null}
          <Profile isOpen={isProfileOpen} onClose={toggleProfileOpen} />
        </>
      ) : null}
    </>
  );
}

const titleCase = (str: string) =>
  str.replace(/\w\S*/g, wrd => wrd.charAt(0).toUpperCase() + wrd.slice(1).toLowerCase());

export default Dropdown;
