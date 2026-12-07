import type { FeatureFlag } from 'src/commons/featureFlags/FeatureFlag';
export type FlagCardProps<T> = React.PropsWithChildren<{
  flag: FeatureFlag<T>;
  modifiedFlag: T | undefined;
}>;
