import { Button, CardList, Section, SectionCard, Tag } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import type { BlueprintIcons_16Id } from '@blueprintjs/icons/lib/esm/generated/16px/blueprint-icons-16';
import { useState } from 'react';
import { FeatureFlagsActions } from 'src/commons/featureFlags';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';

import type { FlagCardProps } from './FlagCardTypes';
type Props<T> = FlagCardProps<T> & { icon: BlueprintIcons_16Id };
function FeatureFlagSection<T>({ flag, modifiedFlag, children, icon }: Props<T>) {
  const dispatch = useAppDispatch();

  const [isOpen, setIsOpen] = useState(false);
  const toggleIsOpen = () => setIsOpen(v => !v);

  const isModified = modifiedFlag !== undefined;

  const onReset = (e: React.MouseEvent) => {
    dispatch(FeatureFlagsActions.resetFlag({ featureFlag: flag }));
    e.stopPropagation();
  };

  const collapseProps = {
    isOpen: isOpen,
    onToggle: toggleIsOpen,
  };

  const rightElement = flag.isLocked ? (
    <Tag minimal>set by deployment</Tag>
  ) : isModified ? (
    <Button icon={IconNames.RESET} onClick={onReset} />
  ) : undefined;

  return (
    <Section
      title={flag.flagName}
      subtitle={flag.flagDesc}
      collapsible
      collapseProps={collapseProps}
      rightElement={rightElement}
      icon={icon}
    >
      <SectionCard>
        <CardList>{children}</CardList>
      </SectionCard>
    </Section>
  );
}

export default FeatureFlagSection;
