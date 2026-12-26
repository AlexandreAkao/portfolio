import { test, expect, type Page } from '@playwright/test';
import { designs } from '../src/data/designs';

/**
 * Every world opens with its own curtain, on arrival and on a switch. A world
 * whose curtain is missing must not leave the empty layer over the page.
 */

/** Notes which world's curtain is on screen each time one starts to play. */
async function watchCurtains(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { curtains: string[] }).curtains = seen;
    new MutationObserver(() => {
      const mode = document.documentElement.dataset.intro ?? '';
      if (!['play', 'quick', 'switch'].includes(mode)) return;
      const shown = Array.from(document.querySelectorAll<HTMLElement>('#site-intro .intro'))
        .filter((block) => block.getClientRects().length > 0)
        .map((block) => block.dataset.designShow);
      seen.push(`${mode === 'play' ? 'arrival' : 'switch'}: ${shown.join(' + ') || 'an empty layer'}`);
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-intro'] });
  });
}

const curtains = (page: Page) => page.evaluate(() => (window as unknown as { curtains: string[] }).curtains);

for (const { id: world } of designs) {
  test(`${world}: a first visit opens with its own curtain`, async ({ page }) => {
    await watchCurtains(page);
    await page.addInitScript((w) => localStorage.setItem('design', w), world);
    await page.goto('/');
    await expect.poll(() => curtains(page)).toEqual([`arrival: ${world}`]);
  });
}

for (const { id: world, label } of designs) {
  test(`${world}: a switch to it plays its own curtain`, async ({ page }) => {
    await watchCurtains(page);
    await page.addInitScript((w) => { localStorage.setItem('design', w); sessionStorage.setItem('intro-seen', '1'); }, world === 'editorial' ? 'arcade' : 'editorial');
    await page.goto('/');
    await page.getByRole('button', { name: /switch design/i }).click();
    await page.getByRole('list', { name: 'Design options' }).getByRole('button', { name: label }).click();
    await expect.poll(() => curtains(page)).toEqual([`switch: ${world}`]);
  });
}

test('a world without a curtain opens at once, with nothing over the page', async ({ page }) => {
  await page.route('/', async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const without = html.replace(/(class="intro intro-arc"[^>]*data-design-show=")arcade"/, '$1nobody"');
    expect(without, 'the test found the curtain to take away').not.toBe(html);
    await route.fulfill({ response, body: without });
  });
  await page.addInitScript(() => localStorage.setItem('design', 'arcade'));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#site-intro')).toBeHidden({ timeout: 300 });
});
