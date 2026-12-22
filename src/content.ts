import { getPreference } from './preferences';

const CONSTANTS = {
  URL_PARAM_ID: 'id',
  STEAM_PROTOCOL_URL: 'steam://url/CommunityFilePage',
  BUTTON_CLASS: 'autoopen-steam-btn',
  BUTTON_CONTAINER_CLASS: 'autoopen-steam-container',
  BUTTON_TEXT: 'Open in Desktop App',
  SELECTOR_TARGET_CONTAINER: '.workshopItemDetailsHeader',
  ID_VALIDATION_REGEX: /^\d+$/,
} as const;

function getWorkshopId(): string | null {
  const id = new URLSearchParams(window.location.search).get(CONSTANTS.URL_PARAM_ID);
  return id && CONSTANTS.ID_VALIDATION_REGEX.test(id) ? id : null;
}

function openInSteamApp(): void {
  const workshopId = getWorkshopId();
  if (workshopId) {
    window.location.href = `${CONSTANTS.STEAM_PROTOCOL_URL}/${workshopId}`;
  }
}

function createButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.className = CONSTANTS.BUTTON_CLASS;
  button.textContent = CONSTANTS.BUTTON_TEXT;
  button.type = 'button';
  button.addEventListener('click', openInSteamApp);
  return button;
}

function keepButtonOnPage(): void {
  const button = createButton();
  const container = document.createElement('div');
  container.className = CONSTANTS.BUTTON_CONTAINER_CLASS;

  const insertIfMissing = (): void => {
    if (!button.isConnected && getWorkshopId()) {
      container.replaceChildren(button);
      document.querySelector(CONSTANTS.SELECTOR_TARGET_CONTAINER)?.prepend(container);
    }
  };

  insertIfMissing();
  new MutationObserver(insertIfMissing).observe(document.body, { childList: true, subtree: true });
}

async function init(): Promise<void> {
  if (window.__autoOpenSteamInitialized) {
    return;
  }
  window.__autoOpenSteamInitialized = true;

  if (!getWorkshopId()) {
    return;
  }

  const preference = await getPreference();
  if (preference === 'always') {
    openInSteamApp();
  } else if (preference === 'ask') {
    keepButtonOnPage();
  }
}

void init();
