import type { PreferenceOption, StorageSchema } from './types';

const CONSTANTS = {
  STORAGE_KEY_PREFERENCE: 'defaultPreference',
  DEFAULT_PREFERENCE: 'ask',
  PREFERENCE_OPTIONS: ['always', 'disabled', 'ask'],
  ERROR_READ_FAILED: 'AutoOpen Steam: could not read the preference, using the default',
} as const;

export async function getPreference(): Promise<PreferenceOption> {
  try {
    const stored: Partial<StorageSchema> = await chrome.storage.sync.get(
      CONSTANTS.STORAGE_KEY_PREFERENCE
    );
    const preference = stored[CONSTANTS.STORAGE_KEY_PREFERENCE];
    return (
      CONSTANTS.PREFERENCE_OPTIONS.find((option) => option === preference) ??
      CONSTANTS.DEFAULT_PREFERENCE
    );
  } catch (error) {
    console.error(CONSTANTS.ERROR_READ_FAILED, error);
    return CONSTANTS.DEFAULT_PREFERENCE;
  }
}

export async function setPreference(preference: PreferenceOption): Promise<void> {
  await chrome.storage.sync.set<StorageSchema>({
    [CONSTANTS.STORAGE_KEY_PREFERENCE]: preference,
  });
}
