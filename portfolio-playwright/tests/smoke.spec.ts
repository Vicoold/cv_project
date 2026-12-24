import { test, expect } from '@playwright/test';
import { open, openText, readProducts } from './utils/page';

test('home shows the name, every group and the contact links', async ({ page }) => {
  await openText(page, '/en');
  await expect(page.getByTestId('hero-name')).toHaveText(/Piotr\s+Doliński/);
  for (const id of ['games', 'apps', 'work', 'me']) {
    await expect(page.getByTestId(`section-${id}`)).toBeVisible();
  }
  await expect(page.getByTestId('email-link')).toHaveAttribute('href', /^mailto:/);
  await expect(page.locator('a[target="_blank"]:not([rel~="noopener"])')).toHaveCount(0);
});

for (const locale of ['en', 'pl']) {
  test(`${locale}: every product on the list has a matching details page`, async ({ page }) => {
    test.slow();
    const products = await readProducts(page, locale);
    expect(products.length).toBeGreaterThanOrEqual(8);
    for (const p of products) {
      await open(page, p.path);
      await expect(page.getByTestId('project-title')).toHaveText(p.name);
      await expect(page.getByRole('main')).toContainText(p.pitch);
    }
  });
}

test('the home page links to these tests and their runs', async ({ page }) => {
  await openText(page, '/en');
  const repo = 'https://github.com/Vicoold/cv_project/';
  await expect(page.getByTestId('site-tests-link')).toHaveAttribute('href', `${repo}tree/master/portfolio-playwright`);
  await expect(page.getByTestId('test-runs-link')).toHaveAttribute('href', `${repo}actions/workflows/portfolio-playwright.yml`);
});

test('every card has its artwork', async ({ page, request }) => {
  await openText(page, '/en');
  const urls = await page.locator('.face img').evaluateAll((all) => [...new Set(all.map((i) => i.getAttribute('src')!))]);
  expect(urls.length).toBeGreaterThan(10);
  for (const url of urls) {
    expect((await request.get(url)).status(), url).toBe(200);
    expect((await request.get(url.replace('-s.webp', '.webp'))).status(), url).toBe(200);
  }
});

test.describe('CV', () => {
  const remote = 'https://raw.githubusercontent.com/**';

  test('shows the preview and offers the PDF', async ({ page, request }) => {
    await page.route(remote, (r) => r.fulfill({ contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: '<h1>Piotr CV</h1>' }));
    await open(page, '/en/cv');
    await expect(page.getByTestId('cv-container')).toHaveAttribute('data-loaded', 'true');
    await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText('Piotr CV');
    const pdf = await page.getByTestId('cv-download').getAttribute('href');
    expect((await request.get(pdf!)).status()).toBe(200);
  });

  test('says so when the preview cannot load', async ({ page }) => {
    await page.route(remote, (r) => r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' } }));
    await open(page, '/en/cv');
    await expect(page.getByTestId('cv-error')).toBeVisible();
    await expect(page.getByTestId('cv-download')).toBeVisible();
  });
});

test('unknown addresses return a 404 page with a way home', async ({ page }) => {
  for (const path of ['/en/nope', '/pl/projects/nope']) {
    const response = await open(page, path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('main').getByRole('link')).toHaveAttribute('href', path.slice(0, 3));
  }
  await page.getByRole('main').getByRole('link').click();
  await expect(page).toHaveURL(/\/pl$/);
  await expect(page.locator('html')).toHaveAttribute('data-deck', /3d|none/, { timeout: 15_000 });
});

test('lighthouse API still serves the stored audit', async ({ request }) => {
  const response = await request.get('/api/lighthouse');
  expect(response.status()).toBe(200);
  expect(await response.json()).toBeTruthy();
});
