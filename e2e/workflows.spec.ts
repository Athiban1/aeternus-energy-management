import { test, expect, type Page } from '@playwright/test';
async function login(page: Page, viewer = false) {
  await page.goto('/login');
  await page
    .getByLabel('Email address')
    .fill(viewer ? 'viewer@browser.test' : 'admin@browser.test');
  await page
    .getByLabel('Password', { exact: true })
    .fill(viewer ? 'Browser-viewer-password-123!' : 'Browser-test-password-123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Portfolio overview' })).toBeVisible();
}
test('plant, asset, maintenance, reports and responsive navigation', async ({ page }) => {
  const plantName = 'Browser Test Ridge ' + Date.now();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await login(page);
  await page.getByRole('link', { name: 'Solar Plant List', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Solar plant list', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add new plant' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Plant name').fill(plantName);
  await dialog.getByLabel('Plant code').fill('BROWSER-' + Date.now());
  await dialog.getByLabel('City / location').fill('Jaipur');
  await dialog.getByLabel('Installed capacity').fill('25');
  await dialog.getByLabel('Latitude').fill('26.9124');
  await dialog.getByLabel('Longitude').fill('75.7873');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('textbox', { name: /Search by plant name or location/ }).fill(plantName);
  await page
    .getByRole('link', { name: new RegExp(plantName) })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: plantName })).toBeVisible();
  await page.getByRole('button', { name: 'Assets', exact: true }).click();
  await expect(page).toHaveURL(/tab=assets/);
  await page.reload();
  await page.getByRole('button', { name: 'Add asset', exact: true }).click();
  await dialog.getByLabel('Asset name').fill('Browser Inverter');
  await dialog.getByLabel('Serial number').fill('BROWSER-INV-' + Date.now());
  await dialog.getByLabel('Equipment type').selectOption('INVERTER');
  await dialog.getByLabel('Location within plant').fill('Zone A');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Browser Inverter' })).toBeVisible();
  await page.getByLabel('Asset type', { exact: true }).selectOption('SOLAR_PANEL');
  await expect(page.getByRole('heading', { name: 'No records found' })).toBeVisible();
  await page.getByLabel('Asset type', { exact: true }).selectOption('INVERTER');
  await page.getByRole('button', { name: 'View details', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: 'Browser Inverter' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Maintenance logs', exact: true }).click();
  await page.getByRole('button', { name: 'Schedule maintenance' }).click();
  await dialog.getByLabel('Maintenance title').fill('Browser inspection');
  await dialog.getByLabel('Assigned technician').fill('Review Technician');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Complete', exact: true }).click();
  await expect(
    page
      .locator('tbody .badge')
      .filter({ hasText: /^Completed$/ })
      .last(),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Reports', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).first().click();
  expect((await download).suggestedFilename()).toContain('plants');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Solar Plant List', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Solar plant list', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(errors).toEqual([]);
});
test('alerts persist, all pages load and viewer controls are restricted', async ({ page }) => {
  await login(page);
  await page.getByRole('link', { name: /Alerts & Notifications/ }).click();
  await page.getByLabel('Alert status', { exact: true }).selectOption('OPEN');
  const acknowledge = page.getByRole('button', { name: 'Acknowledge', exact: true }).first();
  await expect(acknowledge).toBeVisible();
  await acknowledge.click();
  await page.getByLabel('Alert status', { exact: true }).selectOption('ACKNOWLEDGED');
  await expect(
    page
      .locator('.alert-row .badge')
      .filter({ hasText: /^Acknowledged$/ })
      .first(),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Resolve', exact: true }).first().click();
  await page.getByLabel('Alert status', { exact: true }).selectOption('RESOLVED');
  await expect(
    page
      .locator('.alert-row .badge')
      .filter({ hasText: /^Resolved$/ })
      .first(),
  ).toBeVisible();
  for (const path of [
    '/performance',
    '/consumption',
    '/sites',
    '/users',
    '/settings',
    '/help',
    '/assets',
  ]) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Unable to load data' })).toHaveCount(0);
  }
  await page.goto('/settings');
  await page.getByLabel('Full name').fill('Browser Administrator');
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(page.getByText('Changes saved')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Full name')).toHaveValue('Browser Administrator');
  await page.context().clearCookies();
  await login(page, true);
  await page.goto('/plants');
  await expect(page.getByRole('heading', { name: 'Solar plant list', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add new plant' })).toHaveCount(0);
  const response = await page.request.post('/api/v1/plants', {
    headers: { 'X-Requested-With': 'XMLHttpRequest', Origin: 'http://127.0.0.1:5180' },
    data: { name: 'Forbidden' },
  });
  expect(response.status()).toBe(403);
});
