import type { PreferenceOption, StorageSchema } from './types';

const CONSTANTS = {
  STORAGE_AREA: 'sync',
  STORAGE_KEY_PREFERENCE: 'defaultPreference',
  DEFAULT_PREFERENCE: 'ask',
  PREFERENCE_OPTIONS: ['always', 'disabled', 'ask'],
  ERROR_READ_FAILED: 'Auto Open Steam: could not read the preference, using the default',
} as const;

function toPreference(value: unknown): PreferenceOption {
  return (
    CONSTANTS.PREFERENCE_OPTIONS.find((option) => option === value) ?? CONSTANTS.DEFAULT_PREFERENCE
  );
}

export async function getPreference(): Promise<PreferenceOption> {
  try {
    const stored: Partial<StorageSchema> = await chrome.storage.sync.get(
      CONSTANTS.STORAGE_KEY_PREFERENCE
    );
    return toPreference(stored[CONSTANTS.STORAGE_KEY_PREFERENCE]);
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

export function onPreferenceChanged(callback: (preference: PreferenceOption) => void): void {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    const change = changes[CONSTANTS.STORAGE_KEY_PREFERENCE];
    if (areaName === CONSTANTS.STORAGE_AREA && change) {
      callback(toPreference(change.newValue));
    }
  });
}
