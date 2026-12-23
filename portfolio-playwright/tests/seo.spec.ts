import { test, expect } from '@playwright/test';
import { open, readProducts } from './utils/page';

test('every page has its own title, description, canonical and language links', async ({ page }) => {
  const titles = new Set<string>();
  const paths = ['/en', '/pl', '/en/projects', '/en/cv', '/en/projects/bug-the-gathering'];
  for (const path of paths) {
    await open(page, path);
    titles.add(await page.title());
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{30,}/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://piotrdolinski.com${path}`);
    await expect(page.locator('link[rel="alternate"][hreflang="pl"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /^http/);
  }
  expect(titles.size).toBe(paths.length);
});

test('sitemap, robots and llms.txt are served and complete', async ({ page, request }) => {
  const products = await readProducts(page, 'en');
  const [sitemap, robots, llms] = await Promise.all(['/sitemap.xml', '/robots.txt', '/llms.txt'].map(async (p) => {
    const r = await request.get(p);
    expect(r.status(), p).toBe(200);
    return r.text();
  }));
  for (const p of products) {
    expect(sitemap).toContain(p.path);
    expect(llms).toContain(p.pitch);
  }
  expect(sitemap).not.toContain('/de');
  expect(robots).toContain('sitemap.xml');
  expect(llms).toMatch(/^# Piotr Doliński/);
});
