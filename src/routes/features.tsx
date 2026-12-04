import { IconNames } from '@blueprintjs/icons';
import type { BlueprintIcons_16Id } from '@blueprintjs/icons/lib/esm/generated/16px/blueprint-icons-16';
import { FeatureFlag } from 'src/commons/featureFlags/FeatureFlag';
import { publicFlags } from 'src/commons/featureFlags/publicFlags';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import { PageCard, PageWrapper } from 'src/commons/ui/page';

import BooleanFlagCard from '../features/featureFlags/BooleanFlagCard';
import FeatureFlagSection from '../features/featureFlags/FeatureFlagSection';
import type { FlagCardProps } from '../features/featureFlags/FlagCardTypes';
import NumberFlagCard from '../features/featureFlags/NumberFlagCard';
import StringFlagCard from '../features/featureFlags/StringFlagCard';
import UnknownFlagCard from '../features/featureFlags/UnknownFlagCard';

function whichCard(flag: FeatureFlag<any>): [BlueprintIcons_16Id, React.FC<FlagCardProps<any>>] {
  switch (typeof flag.defaultValue) {
    case 'boolean':
      return [IconNames.SWITCH, BooleanFlagCard];
    case 'number':
      return [IconNames.NUMERICAL, NumberFlagCard];
    case 'string':
      return [IconNames.CITATION, StringFlagCard];
    default:
      return [IconNames.MANUALLY_ENTERED_DATA, UnknownFlagCard];
  }
}

function FeatureFlagsPage() {
  const flags = useAppSelector(store => store.featureFlags.modifiedFlags);

  const cards = publicFlags.map(flag => {
    const [icon, FlagCard] = whichCard(flag);

    const modifiedFlag = flags[flag.flagName];

    return (
      <FeatureFlagSection key={flag.flagName} flag={flag} modifiedFlag={modifiedFlag} icon={icon}>
        <FlagCard flag={flag} modifiedFlag={modifiedFlag} />
      </FeatureFlagSection>
    );
  });

  return (
    <PageWrapper>
      <PageCard style={{ textAlign: 'initial' }}>{cards}</PageCard>
    </PageWrapper>
  );
}

export const Component = FeatureFlagsPage;
