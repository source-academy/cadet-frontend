import type { IPluginDefinition } from '@sourceacademy/language-directory/dist/types';

export type PluginDirectoryState = {
  readonly plugins: IPluginDefinition[];
  readonly pluginMap: Record<string, IPluginDefinition>;
};
