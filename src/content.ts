import { getPreference, onPreferenceChanged } from './preferences';
import type { PreferenceOption } from './types';

const CONSTANTS = {
  URL_PARAM_ID: 'id',
  STEAM_PROTOCOL_URL: 'steam://url/CommunityFilePage',
  BUTTON_CLASS: 'autoopen-steam-btn',
  BUTTON_CONTAINER_CLASS: 'autoopen-steam-container',
  BUTTON_FLOATING_CLASS: 'autoopen-steam-floating',
  BUTTON_TEXT: 'Open in Desktop App',
  SELECTOR_ITEM_HEADER: '.workshopItemDetailsHeader',
  SELECTOR_ITEM_TITLE: '.workshopItemTitle',
  ID_VALIDATION_REGEX: /^\d+$/,
  // The tabs of an item carry its ID in the path: /filedetails/changelog/123
  TAB_PATH_REGEX: /\/filedetails\/(?:discussions?|comments|changelog)\/(\d+)(?:\/|$)/,
} as const;

function getWorkshopId(): string | null {
  const { pathname, search } = window.location;
  const id =
    new URLSearchParams(search).get(CONSTANTS.URL_PARAM_ID) ??
    CONSTANTS.TAB_PATH_REGEX.exec(pathname)?.[1];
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

const button = createButton();
const container = document.createElement('div');
container.className = CONSTANTS.BUTTON_CONTAINER_CLASS;

function placeButton(): void {
  const isFloating = container.classList.contains(CONSTANTS.BUTTON_FLOATING_CLASS);
  if ((button.isConnected && !isFloating) || !getWorkshopId()) {
    return;
  }

  const header = document.querySelector(CONSTANTS.SELECTOR_ITEM_HEADER);
  const title = document.querySelector(CONSTANTS.SELECTOR_ITEM_TITLE);
  const hasPlaceOnPage = Boolean(header ?? title);
  if (button.isConnected && !hasPlaceOnPage) {
    return;
  }

  container.replaceChildren(button);
  container.classList.toggle(CONSTANTS.BUTTON_FLOATING_CLASS, !hasPlaceOnPage);
  if (header) {
    header.prepend(container);
  } else if (title) {
    title.before(container);
  } else {
    document.body.append(container);
  }
}

const observer = new MutationObserver(placeButton);

function showButton(): void {
  placeButton();
  observer.observe(document.body, { childList: true, subtree: true });
}

function hideButton(): void {
  observer.disconnect();
  container.remove();
}

// 'always' is left for the next page load, so changing it never launches Steam from open tabs.
function applyPreferenceChange(preference: PreferenceOption): void {
  if (preference === 'ask') {
    showButton();
  } else if (preference === 'disabled') {
    hideButton();
  }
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
    showButton();
  }
  onPreferenceChanged(applyPreferenceChange);
}

void init();
