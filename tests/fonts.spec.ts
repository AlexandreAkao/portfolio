import { test, expect } from '@playwright/test';

/** Type loads from this site, and a world only pays for the faces it sets. */

const loaded = () => Array.from(document.fonts).filter((f) => f.status !== 'unloaded').map((f) => f.family.replace(/["']/g, ''));

for (const world of ['editorial', 'engineer']) {
  test(`${world}: no font or stylesheet comes from another site`, async ({ page }) => {
    const elsewhere: string[] = [];
    page.on('request', (r) => {
      if (['stylesheet', 'font'].includes(r.resourceType()) && new URL(r.url()).hostname !== 'localhost') elsewhere.push(r.url());
    });
    await page.addInitScript((w) => localStorage.setItem('design', w), world);
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(elsewhere).toEqual([]);
  });
}

test('Editorial sets the name in Clash Display', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const name = page.locator('#hero [data-design-show="editorial"] h1');
  expect(await name.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Clash Display/);
  expect((await page.evaluate(loaded)).filter((family) => /^Clash Display/.test(family)).length).toBeGreaterThan(0);
});

test("Engineer's Courier Prime only loads in Engineer", async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('design')) localStorage.setItem('design', 'editorial'); });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await page.evaluate(loaded)).not.toContain('Courier Prime');

  await page.evaluate(() => localStorage.setItem('design', 'engineer'));
  await page.reload({ waitUntil: 'networkidle' });
  expect(await page.evaluate(loaded)).toContain('Courier Prime');
});
