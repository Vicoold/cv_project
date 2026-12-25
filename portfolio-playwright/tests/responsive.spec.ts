import { test, expect } from '@playwright/test';
import { open, openText } from './utils/page';

// Reduced motion, so that nothing is measured on its way in.
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`nothing sticks out at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/en', '/pl', '/pl/projects', '/pl/projects/muddertrucker']) {
      await (/^\/(en|pl)$/.test(path) ? openText : open)(page, path);
      // The fallback font is wider, so wait for the real one.
      await page.evaluate(async () => { await document.fonts.ready; });
      const out = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        return [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main li, main dd, .top > *')]
          .map((e) => ({ e, r: e.getBoundingClientRect() }))
          .filter(({ e, r }) => r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.right > w + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline'))
          .map(({ e }) => `${e.tagName}.${e.className} ${e.textContent?.slice(0, 40)}`);
      });
      expect(out, path).toEqual([]);
    }
  });
}

test('header controls are big enough for a thumb', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openText(page, '/en');
  for (const s of ['.logo', '.lang', '.burger', '.tool', '.btn', '.links a', '.version']) {
    const box = await page.locator(s).first().boundingBox();
    expect(Math.min(box!.width, box!.height), s).toBeGreaterThanOrEqual(44);
  }
});
