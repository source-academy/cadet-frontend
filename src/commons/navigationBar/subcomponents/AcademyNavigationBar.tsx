import { Alignment, Navbar, NavbarGroup } from '@blueprintjs/core';
import { useMemo } from 'react';
import type { AssessmentType } from 'src/commons/assessment/AssessmentTypes';
import { useSession } from 'src/commons/hooks/useSession';

import type { NavbarEntryInfo } from '../NavigationBarTypes';
import {
  assessmentTypesToNavlinkInfo,
  getAcademyNavbarRightInfo,
} from './academyNavigationBarUtils';
import DesktopNavLink from './DesktopNavLink';

type Props = {
  assessmentTypes?: AssessmentType[];
};

function AcademyNavigationBar({ assessmentTypes }: Props) {
  const { role, courseId } = useSession();
  const isEnrolledInACourse = !!role;

  const leftEntries: NavbarEntryInfo[] = useMemo(
    () => assessmentTypesToNavlinkInfo({ assessmentTypes, courseId, isEnrolledInACourse }),
    [assessmentTypes, courseId, isEnrolledInACourse],
  );

  const rightEntries: NavbarEntryInfo[] = useMemo(
    () => getAcademyNavbarRightInfo({ isEnrolledInACourse, courseId, role }),
    [isEnrolledInACourse, courseId, role],
  );

  if (courseId === undefined || !isEnrolledInACourse) {
    return null;
  }

  return (
    <Navbar className="NavigationBar secondary-navbar">
      <NavbarGroup align={Alignment.START}>
        {leftEntries.map((entry, i) => (
          <DesktopNavLink key={i} {...entry} />
        ))}
      </NavbarGroup>
      <NavbarGroup align={Alignment.END}>
        {rightEntries.map((entry, i) => (
          <DesktopNavLink key={i} {...entry} />
        ))}
      </NavbarGroup>
    </Navbar>
  );
}

export default AcademyNavigationBar;
