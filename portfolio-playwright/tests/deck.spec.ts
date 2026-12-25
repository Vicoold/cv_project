import { test, expect } from '@playwright/test';
import { open, openDeck, openText } from './utils/page';

const groups = ['games', 'apps', 'work', 'me'];

test.describe('3D deck', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'CI has software WebGL only in Chromium');
  // Without a graphics card every frame takes a while.
  test.slow();
  const slow = { timeout: 20_000 };

  test('tabs choose a group, and the heading and the address follow', async ({ page }) => {
    await openDeck(page, '/en');
    await expect(page.getByTestId('hero-name')).toBeVisible();
    for (const id of groups) {
      await page.getByTestId(`tab-${id}`).click();
      await expect(page.getByTestId(`tab-${id}`)).toHaveAttribute('aria-pressed', 'true', slow);
      await expect(page.locator(`#${id}-title`)).toBeVisible(slow);
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
    }
    await expect(page.getByTestId('hero-name')).toBeHidden();
    await expect(page.locator('.list').first()).toBeHidden();
  });

  test('keys draw a card, change it and put it back', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await openDeck(page, '/en#work');
    await expect(page.getByTestId('tab-work')).toHaveAttribute('aria-pressed', 'true', slow);
    await page.getByTestId('deck').focus();
    await page.keyboard.press('Enter');
    const title = page.getByTestId('card-text').locator('h2');
    await expect(title).toHaveText(/\S/, slow);
    const first = await title.textContent();
    await page.keyboard.press('ArrowRight');
    await expect(title).not.toHaveText(first!, slow);
    await page.keyboard.press('Escape');
    await expect(title).toHaveCount(0, slow);
    await expect(page.getByTestId('shuffle')).toBeVisible(slow);
  });

  test('a card leads to its product page and back into the deck', async ({ page }) => {
    await openDeck(page, '/en#muddertrucker');
    const link = page.getByTestId('card-link');
    await expect(link).toBeVisible(slow);
    await link.click();
    await expect(page).toHaveURL(/\/en\/projects\/muddertrucker$/, slow);
    await expect(page.locator('.product .one')).toHaveCSS('opacity', '1', slow);
    await expect(page.getByTestId('deck')).toBeHidden(slow);
    await page.getByTestId('back-to-deck').click();
    await expect(page).toHaveURL(/\/en(#.*)?$/, slow);
    await expect(page.getByTestId('deck')).toBeVisible(slow);
    await expect(page.getByTestId('shuffle')).toBeVisible(slow);
    await expect(page.getByTestId('card-text').locator('h2')).toHaveCount(0, slow);
  });

  test('shuffling and drawing end with a card in the hand', async ({ page }) => {
    await openDeck(page, '/en');
    await page.getByTestId('shuffle').click();
    await page.getByTestId('draw').click();
    await expect(page.getByTestId('card-text').locator('h2')).toHaveText(/\S/, slow);
    await page.getByTestId('card-close').click();
    await expect(page.getByTestId('draw')).toBeVisible(slow);
  });

  test('the text version is one click away, and so is the way back', async ({ page }) => {
    await openDeck(page, '/en');
    await page.getByTestId('version').click();
    await expect(page.locator('html')).toHaveAttribute('data-deck', 'text');
    await expect(page.locator('#muddertrucker h3')).toBeVisible();
    await page.getByTestId('version').click();
    await expect(page.locator('html')).toHaveAttribute('data-deck', '3d');
    await expect(page.locator('#muddertrucker')).toBeHidden();
  });
});

test('without WebGL all the cards are shown as text', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await open(page, '/en');
  await expect(page.locator('html')).toHaveAttribute('data-deck', 'none', { timeout: 15_000 });
  for (const id of groups) await expect(page.getByTestId(`section-${id}`).locator('article').first()).toBeVisible();
  await expect(page.getByTestId('version')).toHaveCount(0);
});

test('without JavaScript all the text is there', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/en');
  await expect(page.getByTestId('hero-name')).toBeVisible();
  for (const id of groups) await expect(page.locator(`#${id}-title`)).toBeVisible();
  await expect(page.locator('#contact h3')).toBeVisible();
  await context.close();
});

test('an address with a card leads to it in the text version', async ({ page }) => {
  await openText(page, '/en#contact');
  await expect(page.locator('#contact h3')).toBeInViewport();
});
