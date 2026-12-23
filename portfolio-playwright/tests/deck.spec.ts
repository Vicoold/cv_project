import { test, expect } from '@playwright/test';
import { open } from './utils/page';

test('the 3D deck follows the sections and cleans up on the way out', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CI has software WebGL only in Chromium');
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/en?deck=3d');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-deck', '3d', { timeout: 30_000 });
  await expect(html).toHaveAttribute('data-scene', '0');
  await expect(page.locator('.flat').first()).toBeHidden();
  await page.locator('#contact .copy').scrollIntoViewIfNeeded();
  await expect(html).not.toHaveAttribute('data-scene', '0', { timeout: 15_000 });
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>('.logo + nav + .tools .lang')!.click());
  await expect(page).toHaveURL(/\/pl/);
  await expect(html).toHaveAttribute('data-deck', /3d|flat/, { timeout: 30_000 });
});

test('without WebGL the same cards are shown flat', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await open(page, '/en');
  await expect(page.locator('html')).toHaveAttribute('data-deck', 'flat');
  await expect(page.locator('.hero .flat')).toBeVisible();
  await expect(page.locator('#bug-the-gathering .flat')).toBeVisible();
});

test('without JavaScript all the text is there', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/en');
  await expect(page.locator('#contact h2')).toBeVisible();
  await expect(page.locator('#contact .copy')).toHaveCSS('opacity', '1');
  await context.close();
});
