import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { open, openDeck, openText } from './utils/page';

// Reduced motion, so that no text is measured halfway through its entrance.
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const path of ['/en', '/pl', '/en/projects', '/en/projects/fable-viva', '/en/cv', '/en/nope']) {
  test(`${path} has no issues that axe can find`, async ({ page }) => {
    await page.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' } }));
    await (/^\/(en|pl)$/.test(path) ? openText : open)(page, path);
    await expect(page.locator('h1')).toHaveCount(1);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
  });
}

test('the 3D deck has no issues that axe can find', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CI has software WebGL only in Chromium');
  test.slow();
  await openDeck(page, '/en');
  await expect(page.getByTestId('hero-name')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([]);
});

test('focus is visible on links and buttons', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  await openText(page, '/en');
  // This button appears once the page is interactive. Tab tells the browser that a keyboard is in use.
  await expect(page.getByTestId('version')).toBeVisible();
  await page.keyboard.press('Tab');
  for (const s of ['.logo', '.lang', '.hero .btn', '.links a', '.version']) {
    await page.locator(s).first().focus();
    await expect(page.locator(s).first()).toBeFocused();
    expect(await page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).outlineWidth)), s).toBeGreaterThan(0);
  }
});
