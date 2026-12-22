import { getPreference, setPreference } from './preferences';
import type { PreferenceOption } from './types';

const CONSTANTS = {
  ELEMENT_ID_PREFERENCE_SELECT: 'preference',
  ELEMENT_ID_STATUS_MESSAGE: 'status-message',
  ELEMENT_ID_VERSION_NUMBER: 'version-number',
  STATUS_SAVED_TEXT: 'Settings saved!',
  STATUS_SAVE_FAILED_TEXT: 'Could not save settings. Please try again.',
  STATUS_MESSAGE_DURATION_MS: 2000,
  CSS_CLASS_SHOW: 'show',
  CSS_CLASS_ERROR: 'error',
  VERSION_PREFIX: 'v',
} as const;

let statusTimeoutId: number | undefined;

function clearStatus(statusElement: HTMLElement): void {
  window.clearTimeout(statusTimeoutId);
  statusElement.classList.remove(CONSTANTS.CSS_CLASS_SHOW, CONSTANTS.CSS_CLASS_ERROR);
  statusElement.textContent = '';
}

function showSaved(statusElement: HTMLElement): void {
  clearStatus(statusElement);
  // Reading layout here lets the fade animation restart when the class is added back.
  statusElement.getBoundingClientRect();
  statusElement.textContent = CONSTANTS.STATUS_SAVED_TEXT;
  statusElement.classList.add(CONSTANTS.CSS_CLASS_SHOW);
  statusTimeoutId = window.setTimeout(
    () => clearStatus(statusElement),
    CONSTANTS.STATUS_MESSAGE_DURATION_MS
  );
}

function showSaveFailed(statusElement: HTMLElement): void {
  clearStatus(statusElement);
  statusElement.textContent = CONSTANTS.STATUS_SAVE_FAILED_TEXT;
  statusElement.classList.add(CONSTANTS.CSS_CLASS_ERROR);
}

async function savePreference(
  preference: PreferenceOption,
  statusElement: HTMLElement
): Promise<void> {
  try {
    await setPreference(preference);
    showSaved(statusElement);
  } catch (error) {
    console.error(CONSTANTS.STATUS_SAVE_FAILED_TEXT, error);
    showSaveFailed(statusElement);
  }
}

async function init(): Promise<void> {
  const selectElement = document.getElementById(
    CONSTANTS.ELEMENT_ID_PREFERENCE_SELECT
  ) as HTMLSelectElement;
  const statusElement = document.getElementById(CONSTANTS.ELEMENT_ID_STATUS_MESSAGE) as HTMLElement;
  const versionElement = document.getElementById(
    CONSTANTS.ELEMENT_ID_VERSION_NUMBER
  ) as HTMLElement;

  versionElement.textContent = `${CONSTANTS.VERSION_PREFIX}${chrome.runtime.getManifest().version}`;
  selectElement.value = await getPreference();
  selectElement.addEventListener('change', () => {
    void savePreference(selectElement.value as PreferenceOption, statusElement);
  });
}

void init();
