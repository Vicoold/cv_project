import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { open } from './utils/page';

// Reduced motion, so that no text is measured halfway through its entrance.
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const path of ['/en', '/pl', '/en/projects', '/en/projects/fable-viva', '/en/cv', '/en/nope']) {
  test(`${path} has no issues that axe can find`, async ({ page }) => {
    await page.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' } }));
    await open(page, path);
    await expect(page.locator('h1')).toHaveCount(1);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('focus is visible on links and buttons', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  await open(page, '/en');
  for (const s of ['.logo', '.lang', '.hero .btn', '.mail']) {
    await page.locator(s).first().focus();
    await page.keyboard.press('Shift');
    expect(await page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).outlineWidth)), s).toBeGreaterThan(0);
  }
});
