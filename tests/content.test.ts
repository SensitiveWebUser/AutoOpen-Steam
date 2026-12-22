import { describe, expect, test } from 'bun:test';
import manifest from '../src/manifest.json';
import { createChrome, flush, runContentScript } from './helpers';

const BASE = 'https://steamcommunity.com/sharedfiles/filedetails';
const ITEM_URL = `${BASE}/?id=123`;
const STEAM_URL = 'steam://url/CommunityFilePage';

const ITEM = `<div class="workshopItemDetailsHeader">
  <div class="workshopItemTitle">Item</div>
</div>`;
const COLLECTION = `${ITEM}<a href="#"><div class="workshopItemTitle">Child item</div></a>`;
const GUIDE = `<div class="guideTopContent"><div class="workshopItemTitle">Guide</div></div>`;
const UNKNOWN = '<div class="redesigned">Item</div>';

function matchesManifest(url: string): boolean {
  return manifest.content_scripts[0]!.matches.some((pattern) => {
    const [scheme, rest] = pattern.split('://') as [string, string];
    const source = rest.replaceAll(/[.?+^$()[\]{}|\\]/g, '\\$&').replaceAll('*', '.*');
    return new RegExp(`^${scheme.replace('*', 'https?')}://${source}$`).test(url);
  });
}

describe('pages the extension runs on', () => {
  test.each([
    ITEM_URL,
    `${BASE}?id=123`,
    `${BASE}/changelog/123`,
    'https://steamcommunity.com/workshop/filedetails/?id=123',
    'https://steamcommunity.com/workshop/filedetails?id=123',
  ])('runs on %s', (url) => {
    expect(matchesManifest(url)).toBe(true);
  });

  test.each([
    'https://steamcommunity.com/app/730/workshop/',
    'https://steamcommunity.com/workshop/browse/?appid=730',
    'https://example.com/sharedfiles/filedetails/?id=123',
  ])('does not run on %s', (url) => {
    expect(matchesManifest(url)).toBe(false);
  });
});

describe('item ID', () => {
  test.each([
    [`${BASE}/?id=123`],
    [`${BASE}?id=123`],
    [`${BASE}/?id=123&searchtext=mod`],
    [`${BASE}/discussions/123`],
    [`${BASE}/discussion/123/456`],
    [`${BASE}/comments/123`],
    [`${BASE}/changelog/123`],
  ])('is found in %s', async (url) => {
    const ask = await runContentScript(ITEM, url, createChrome({ stored: 'ask' }));
    ask.buttons()[0]!.click();
    expect(ask.opened).toEqual([`${STEAM_URL}/123`]);

    const always = await runContentScript(ITEM, url, createChrome({ stored: 'always' }));
    expect(always.opened).toEqual([`${STEAM_URL}/123`]);
  });

  test.each([
    `${BASE}/`,
    `${BASE}/?id=`,
    `${BASE}/?id=abc`,
    `${BASE}/?id=12x`,
    `${BASE}/?id=1/../2`,
    `${BASE}/changelog/abc`,
    `${BASE}/changelog/12x`,
  ])('is rejected in %s', async (url) => {
    const ask = await runContentScript(ITEM, url, createChrome({ stored: 'ask' }));
    expect(ask.buttons()).toHaveLength(0);

    const always = await runContentScript(ITEM, url, createChrome({ stored: 'always' }));
    expect(always.opened).toEqual([]);
  });

  test('is read at click time', async () => {
    const page = await runContentScript(ITEM, ITEM_URL, createChrome());
    page.history.pushState({}, '', '?id=777');
    page.buttons()[0]!.click();
    expect(page.opened).toEqual([`${STEAM_URL}/777`]);
  });
});

describe('button placement', () => {
  test.each([
    ['item', ITEM],
    ['collection', COLLECTION],
  ])('%s: first child of the header', async (_name, html) => {
    const page = await runContentScript(html, ITEM_URL, createChrome());
    expect(page.buttons()).toHaveLength(1);
    const header = page.document.querySelector('.workshopItemDetailsHeader')!;
    expect(header.firstElementChild).toBe(page.buttons()[0]!.parentElement);
  });

  test('guide: before the title', async () => {
    const page = await runContentScript(GUIDE, ITEM_URL, createChrome());
    expect(page.buttons()).toHaveLength(1);
    const title = page.document.querySelector('.workshopItemTitle')!;
    expect(title.previousElementSibling).toBe(page.buttons()[0]!.parentElement);
    expect(page.document.querySelector('.autoopen-steam-floating')).toBeNull();
  });

  test('unknown page: floats, then moves into a header that appears later', async () => {
    const page = await runContentScript(UNKNOWN, ITEM_URL, createChrome());
    const container = page.buttons()[0]!.parentElement!;
    expect(container.parentElement).toBe(page.document.body);
    expect(container.classList.contains('autoopen-steam-floating')).toBe(true);

    page.document.body.insertAdjacentHTML('beforeend', ITEM);
    await flush();
    expect(page.buttons()).toHaveLength(1);
    expect(container.parentElement!.className).toBe('workshopItemDetailsHeader');
    expect(container.classList.contains('autoopen-steam-floating')).toBe(false);
  });

  test('comes back when the button, its container or the header is replaced', async () => {
    const page = await runContentScript(ITEM, ITEM_URL, createChrome());
    page.buttons()[0]!.remove();
    await flush();
    expect(page.buttons()).toHaveLength(1);

    page.buttons()[0]!.parentElement!.remove();
    await flush();
    expect(page.buttons()).toHaveLength(1);

    page.document.body.innerHTML = ITEM;
    await flush();
    expect(page.buttons()).toHaveLength(1);
  });

  test('is not added twice when the script runs again', async () => {
    const chrome = createChrome();
    const page = await runContentScript(ITEM, ITEM_URL, chrome);
    await page.run();
    expect(page.buttons()).toHaveLength(1);
  });
});

describe('preference', () => {
  test('always opens Steam and shows no button', async () => {
    const page = await runContentScript(ITEM, ITEM_URL, createChrome({ stored: 'always' }));
    expect(page.opened).toEqual([`${STEAM_URL}/123`]);
    expect(page.buttons()).toHaveLength(0);
  });

  test('disabled does nothing', async () => {
    const page = await runContentScript(ITEM, ITEM_URL, createChrome({ stored: 'disabled' }));
    page.document.body.append('changed');
    await flush();
    expect(page.opened).toEqual([]);
    expect(page.buttons()).toHaveLength(0);
  });

  test.each([
    ['nothing stored', {}],
    ['an unknown value', { stored: 'toString' }],
    ['a failed read', { stored: 'always', getFails: true }],
  ])('falls back to ask on %s', async (_name, options) => {
    const page = await runContentScript(ITEM, ITEM_URL, createChrome(options));
    expect(page.buttons()).toHaveLength(1);
    expect(page.opened).toEqual([]);
  });

  test('changes apply to open tabs without launching Steam', async () => {
    const chrome = createChrome({ stored: 'ask' });
    const page = await runContentScript(ITEM, ITEM_URL, chrome);

    chrome.emitChange('disabled');
    page.document.body.append('changed');
    await flush();
    expect(page.buttons()).toHaveLength(0);

    chrome.emitChange('ask');
    expect(page.buttons()).toHaveLength(1);

    chrome.emitChange('always');
    chrome.emitChange('disabled', 'local');
    await flush();
    expect(page.buttons()).toHaveLength(1);
    expect(page.opened).toEqual([]);
  });
});
