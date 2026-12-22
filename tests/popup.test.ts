import { expect, test } from 'bun:test';
import { createChrome, openPopup } from './helpers';

const SAVED = 'Settings saved!';

test('shows the stored preference and the version', async () => {
  const popup = await openPopup(createChrome({ stored: 'always' }));
  expect(popup.select.value).toBe('always');
  expect(popup.version.textContent).toBe('v9.9.9');
});

test.each([
  ['nothing stored', {}],
  ['an unknown value', { stored: 'nope' }],
  ['a failed read', { stored: 'always', getFails: true }],
])('shows ask on %s', async (_name, options) => {
  const popup = await openPopup(createChrome(options));
  expect(popup.select.value).toBe('ask');
});

test('saves a change and clears the message after two seconds', async () => {
  const chrome = createChrome();
  const popup = await openPopup(chrome);
  await popup.choose('disabled');
  expect(chrome.store).toEqual({ defaultPreference: 'disabled' });
  expect(popup.status.textContent).toBe(SAVED);
  popup.advance(2000);
  expect(popup.status.textContent).toBe('');
});

test('a second change keeps its message for the full time', async () => {
  const popup = await openPopup(createChrome());
  await popup.choose('always');
  popup.advance(1200);
  await popup.choose('disabled');
  popup.advance(1200);
  expect(popup.status.textContent).toBe(SAVED);
  popup.advance(800);
  expect(popup.status.textContent).toBe('');
});

test('a failed save shows an error until a save works', async () => {
  const chrome = createChrome({ setFails: true });
  const popup = await openPopup(chrome);
  await popup.choose('always');
  popup.advance(5000);
  expect(popup.status.textContent).toContain('Could not save');
  expect(popup.status.classList.contains('error')).toBe(true);

  chrome.options.setFails = false;
  await popup.choose('always');
  expect(popup.status.textContent).toBe(SAVED);
  expect(popup.status.classList.contains('error')).toBe(false);
});
