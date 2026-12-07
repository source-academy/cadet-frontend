import { Alignment, Button, Classes, Drawer, NavbarGroup, NavbarHeading } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useState } from 'react';
import { NavLink } from 'react-router';
import { useSession } from 'src/commons/hooks/useSession';

import Constants from '../utils/Constants';
import MobileNavLink from './MobileNavLink';
import type { NavbarEntryInfo } from './NavigationBarTypes';
type Props = { navlinks: NavbarEntryInfo[] };

function MobileHamburger({ navlinks }: Props) {
  // Don't render drawer when there are 0 navlinks in it
  const [mobileSideMenuOpen, setMobileSideMenuOpen] = useState(false);
  const shownNavlinks = navlinks.filter(e => !e.disabled);
  const renderDrawer = shownNavlinks.length > 0;

  const { courseShortName, courseId } = useSession();

  return (
    <NavbarGroup align={Alignment.START}>
      {renderDrawer && (
        <Button
          onClick={() => setMobileSideMenuOpen(!mobileSideMenuOpen)}
          icon={IconNames.MENU}
          size="large"
          variant="minimal"
        />
      )}
      <NavLink
        className="NavigationBar__link"
        to={Constants.playgroundOnly ? '/' : courseId == null ? '/welcome' : `/courses/${courseId}`}
      >
        <NavbarHeading>
          <Button className="app-title" variant="minimal" icon={IconNames.SYMBOL_DIAMOND}>
            {courseShortName || Constants.sourceAcademyDeploymentName}
          </Button>
        </NavbarHeading>
      </NavLink>
      {renderDrawer && (
        <Drawer
          isOpen={mobileSideMenuOpen}
          position="left"
          onClose={() => setMobileSideMenuOpen(false)}
          title=""
          className={Classes.DARK}
          style={{ overflowY: 'auto' }}
        >
          {shownNavlinks.map((entry, i) => (
            <MobileNavLink key={i} {...entry} handleClick={() => setMobileSideMenuOpen(false)} />
          ))}
        </Drawer>
      )}
    </NavbarGroup>
  );
}

export default MobileHamburger;
