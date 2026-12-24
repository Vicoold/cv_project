import { test, expect } from '@playwright/test';
import { open, openText } from './utils/page';

test('every card is translated and html[lang] matches the address', async ({ page }) => {
  const read = async (locale: string) => {
    await openText(page, `/${locale}`);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    return page.locator('.home section > header, .home article > div').evaluateAll((all) => all.map((e) => e.textContent!));
  };
  const en = await read('en'), pl = await read('pl');
  expect(pl.length).toBe(en.length);
  expect(en.length).toBeGreaterThan(15);
  pl.forEach((text, i) => expect(text).not.toBe(en[i]));
  expect(pl.join(' ')).toMatch(/[ąćęłńśźż]/);
});

test('the language switch stays on the same page', async ({ page }) => {
  await open(page, '/en/projects');
  await expect(page.locator('h1')).toHaveText('Products');
  await page.getByTestId('language-switcher').click();
  await expect(page).toHaveURL(/\/pl\/projects$/);
  await expect(page.locator('h1')).toHaveText('Produkty');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
});
