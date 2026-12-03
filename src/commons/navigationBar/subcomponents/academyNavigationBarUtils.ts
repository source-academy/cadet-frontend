import { type IconName, IconNames } from '@blueprintjs/icons';
import { assessmentTypeLink } from 'src/commons/utils/ParamParseHelper';

import { Role } from '../../application/ApplicationTypes';
import type { NavbarEntryInfo } from '../NavigationBarTypes';

const icons: IconName[] = [
  IconNames.FLAME,
  IconNames.LIGHTBULB,
  IconNames.PREDICTIVE_ANALYSIS,
  IconNames.COMPARISON,
  IconNames.MANUAL,
  IconNames.GRAPH,
  IconNames.FORM,
  IconNames.LAB_TEST,
  IconNames.CALCULATOR,
];

export const assessmentTypesToNavlinkInfo = ({
  assessmentTypes = [],
  courseId,
  isEnrolledInACourse,
}: {
  assessmentTypes?: string[];
  courseId?: number;
  isEnrolledInACourse: boolean;
}): NavbarEntryInfo[] =>
  assessmentTypes.map((assessmentType, idx) => ({
    to: `/courses/${courseId}/${assessmentTypeLink(assessmentType)}`,
    icon: icons[idx],
    text: assessmentType,
    disabled: !isEnrolledInACourse,
    hasNotifications: true,
    hiddenInBreakpoints: ['xs', 'sm'],
  }));

const getStaffNavlinkInfo = ({
  courseId,
  role,
}: {
  courseId?: number;
  role?: Role;
}): NavbarEntryInfo[] => {
  const isStaffOrAdmin = role === Role.Admin || role === Role.Staff;
  const isAdmin = role === Role.Admin;

  return [
    {
      to: `/courses/${courseId}/groundcontrol`,
      icon: IconNames.SATELLITE,
      text: 'Ground Control',
      disabled: !isAdmin,
      hiddenInBreakpoints: ['xs', 'sm'],
    },
    {
      to: `/courses/${courseId}/dashboard`,
      icon: IconNames.GLOBE,
      text: 'Dashboard',
      disabled: !isStaffOrAdmin,
      hiddenInBreakpoints: ['xs', 'sm'],
    },
    {
      to: `/courses/${courseId}/teamformation`,
      icon: IconNames.FORM,
      text: 'Team Formation',
      disabled: !isStaffOrAdmin,
      hiddenInBreakpoints: ['xs', 'sm', 'md'],
    },
    {
      to: `/courses/${courseId}/grading`,
      icon: IconNames.ENDORSED,
      text: 'Grading',
      disabled: !isStaffOrAdmin,
      hasNotifications: true,
      hiddenInBreakpoints: ['xs', 'sm', 'md'],
    },
    {
      to: `/courses/${courseId}/gamesimulator`,
      icon: IconNames.CROWN,
      text: 'Game Simulator',
      disabled: !isStaffOrAdmin,
      hiddenInBreakpoints: ['xs', 'sm', 'md'],
    },
    {
      to: `/courses/${courseId}/adminpanel`,
      icon: IconNames.SETTINGS,
      text: 'Admin Panel',
      disabled: !isAdmin,
      hiddenInBreakpoints: ['xs', 'sm', 'md', 'lg'],
    },
  ];
};

export const getAcademyNavbarRightInfo = ({
  isEnrolledInACourse,
  courseId,
  role,
}: {
  isEnrolledInACourse: boolean;
  courseId?: number;
  role?: Role;
}): NavbarEntryInfo[] => [...getStaffNavlinkInfo({ courseId, role })];
