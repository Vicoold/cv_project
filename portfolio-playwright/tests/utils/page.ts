import { expect, type Page } from '@playwright/test';

/** Opens a page and fails the test on any uncaught page error. */
export async function open(page: Page, path: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => {
    // WebKit reports link prefetches that the next navigation cancels as page errors.
    if (!/_rsc=\S+ due to access control checks/.test(e.message)) errors.push(e.message);
  });
  const response = await page.goto(path);
  await expect(page.getByRole('main')).toBeVisible();
  expect(errors).toEqual([]);
  return response;
}

/** Reads the product list from the page itself, so the tests need no access to the application's source. */
export async function readProducts(page: Page, locale: string) {
  await open(page, `/${locale}/projects`);
  return page.getByTestId('project-card').evaluateAll((cards) =>
    cards.map((card) => ({
      path: card.getAttribute('href')!,
      name: card.querySelector('h2')!.textContent!,
      pitch: card.querySelector('p')!.textContent!,
    })),
  );
}

/** Opens the home page in its text version, the one shown to browsers without 3D. */
export async function openText(page: Page, path: string) {
  await page.addInitScript(() => localStorage.setItem('deck', 'text'));
  const response = await open(page, path);
  await expect(page.locator('html')).toHaveAttribute('data-deck', 'text');
  return response;
}

/** Opens the home page with the 3D deck, also on a computer without a graphics card. Moves are instant. */
export async function openDeck(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, path.replace(/(#.*)?$/, '?deck=3d$1'));
  await expect(page.locator('html')).toHaveAttribute('data-deck', '3d', { timeout: 30_000 });
}
