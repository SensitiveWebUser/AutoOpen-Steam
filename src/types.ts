export type PreferenceOption = 'always' | 'disabled' | 'ask';

export interface StorageSchema {
  defaultPreference: PreferenceOption;
}
