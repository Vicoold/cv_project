import { test, expect } from '@playwright/test';
import { open } from './utils/page';
import { openMobileMenuIfNeeded } from './utils/navigation';

test('hero buttons lead to the first product and to the CV', async ({ page }) => {
  await open(page, '/en');
  await page.getByTestId('hero-projects-button').click();
  await expect(page).toHaveURL(/#bug-the-gathering$/);
  await expect(page.locator('#bug-the-gathering h2')).toBeInViewport();
  await page.goto('/en');
  await page.getByTestId('hero-cv-button').click();
  await expect(page).toHaveURL(/\/en\/cv$/);
});

test('the menu reaches a section, also from another page', async ({ page, isMobile }) => {
  await open(page, '/en/projects');
  await openMobileMenuIfNeeded(page, isMobile);
  await page.locator('#menu').getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/\/en#contact$/);
  await expect(page.locator('#contact h2')).toBeInViewport();
});

test('the mobile menu closes with Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await open(page, '/en');
  const toggle = page.getByTestId('mobile-menu-toggle'), link = page.locator('#menu a').first();
  await expect(link).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(link).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
});

test('product details and back', async ({ page }) => {
  await open(page, '/en/projects');
  await page.getByTestId('project-card').first().click();
  await expect(page).toHaveURL(/\/projects\/bug-the-gathering$/);
  await page.getByTestId('back-to-projects').click();
  await expect(page).toHaveURL(/\/en\/projects$/);
});

test('old addresses still work', async ({ request }) => {
  const cases: [string, RegExp][] = [
    ['/', /\/en$/],
    ['/de', /\/en$/],
    ['/ar/projects/bug-the-gathering', /\/en\/projects\/bug-the-gathering$/],
    ['/pl/about', /\/pl$/],
    ['/en/testing', /\/en#work$/],
    ['/en/projects/demo-website', /\/en\/projects$/],
    ['/en/projects/demo-testing-suite', /\/en#work$/],
  ];
  for (const [from, to] of cases) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(307);
    expect(response.headers().location, from).toMatch(to);
  }
});
