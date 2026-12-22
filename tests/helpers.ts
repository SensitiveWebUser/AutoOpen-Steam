import esbuild from 'esbuild';
import { JSDOM } from 'jsdom';
import path from 'node:path';

const SRC_DIR = path.join(import.meta.dirname, '..', 'src');

interface ChromeOptions {
  stored?: unknown;
  getFails?: boolean;
  setFails?: boolean;
}

type ChangeListener = (changes: Record<string, { newValue?: unknown }>, areaName: string) => void;

export function createChrome(options: ChromeOptions = {}) {
  const store: Record<string, unknown> =
    options.stored === undefined ? {} : { defaultPreference: options.stored };
  const listeners: ChangeListener[] = [];

  return {
    options,
    store,
    emitChange(newValue: unknown, areaName = 'sync'): void {
      listeners.forEach((listener) => listener({ defaultPreference: { newValue } }, areaName));
    },
    runtime: { getManifest: () => ({ version: '9.9.9' }) },
    storage: {
      onChanged: { addListener: (listener: ChangeListener) => listeners.push(listener) },
      sync: {
        async get(): Promise<Record<string, unknown>> {
          if (options.getFails) {
            throw new Error('read failed');
          }
          return { ...store };
        },
        async set(values: Record<string, unknown>): Promise<void> {
          if (options.setFails) {
            throw new Error('write failed');
          }
          Object.assign(store, values);
        },
      },
    },
  };
}

export type FakeChrome = ReturnType<typeof createChrome>;

export function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

// Bundles the real source, so the tests run the same code the browser gets.
async function bundle(entry: string): Promise<string> {
  const result = await esbuild.build({
    entryPoints: [path.join(SRC_DIR, entry)],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'chrome120',
  });
  return result.outputFiles[0]!.text;
}

const contentScript = await bundle('content.ts');
const popupScript = await bundle('popup.ts');
const popupHtml = await Bun.file(path.join(SRC_DIR, 'popup.html')).text();
const silentConsole = { error() {} };

export async function runContentScript(html: string, url: string, chrome: FakeChrome) {
  const dom = new JSDOM(html, { url });
  const { document, MutationObserver } = dom.window;
  const opened: string[] = [];
  // jsdom cannot navigate to steam://, so record it instead.
  const fakeWindow = {
    location: {
      get pathname() {
        return dom.window.location.pathname;
      },
      get search() {
        return dom.window.location.search;
      },
      set href(value: string) {
        opened.push(value);
      },
    },
  };
  const run = async (): Promise<void> => {
    new Function('window', 'document', 'chrome', 'MutationObserver', 'console', contentScript)(
      fakeWindow,
      document,
      chrome,
      MutationObserver,
      silentConsole
    );
    await flush();
  };
  await run();

  return {
    document,
    opened,
    run,
    history: dom.window.history,
    buttons: () => document.querySelectorAll<HTMLButtonElement>('.autoopen-steam-btn'),
  };
}

export async function openPopup(chrome: FakeChrome) {
  const dom = new JSDOM(popupHtml);
  const { document, Event } = dom.window;

  // A manual clock, so the tests do not wait for the real status timeout.
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const fakeWindow = {
    setTimeout(callback: () => void, delay: number): number {
      timers.set(nextId, { at: now + delay, callback });
      return nextId++;
    },
    clearTimeout: (id: number) => timers.delete(id),
  };

  new Function('window', 'document', 'chrome', 'console', popupScript)(
    fakeWindow,
    document,
    chrome,
    silentConsole
  );
  await flush();

  const select = document.querySelector<HTMLSelectElement>('#preference')!;
  return {
    select,
    status: document.querySelector<HTMLElement>('#status-message')!,
    version: document.querySelector<HTMLElement>('#version-number')!,
    async choose(value: string): Promise<void> {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await flush();
    },
    advance(milliseconds: number): void {
      now += milliseconds;
      for (const [id, timer] of timers) {
        if (timer.at <= now) {
          timers.delete(id);
          timer.callback();
        }
      }
    },
  };
}
