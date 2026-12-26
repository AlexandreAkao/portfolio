import { test, expect } from '@playwright/test';
import { designs } from '../src/data/designs';

/** Visitors who read without JavaScript, ask for less motion, or need contrast get the same page. */

test('without JavaScript the sections are visible, not stuck at their start state', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('#about h2').locator('xpath=ancestor::*[contains(@style,"opacity")][1]')).toHaveCSS('opacity', '1');
  await context.close();
});

test('reduced motion skips Motion animations instead of fading sections in', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#about').scrollIntoViewIfNeeded();
  const reveal = page.locator('#about h2').locator('xpath=ancestor::*[contains(@style,"opacity")][1]');
  // Without the skip, a 0.5s fade would still be under way after 150ms.
  await page.waitForTimeout(150);
  await expect(reveal).toHaveCSS('opacity', '1', { timeout: 100 });
});

test("reduced motion holds Avant-garde's particles still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('design', 'avantgarde');
    const counter = window as unknown as { draws: number };
    counter.draws = 0;
    const gl = WebGL2RenderingContext.prototype;
    for (const name of ['drawArrays', 'drawElements'] as const) {
      const draw = gl[name] as (...args: unknown[]) => void;
      (gl as unknown as Record<string, unknown>)[name] = function (this: unknown, ...args: unknown[]) { counter.draws++; return draw.apply(this, args); };
    }
  });
  const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
  await page.goto('/');
  // The field is there, drawn once, and then it rests
  await expect.poll(draws).toBeGreaterThan(0);
  await page.waitForTimeout(1_500);
  const before = await draws();
  await page.waitForTimeout(1_000);
  expect(await draws()).toBe(before);
});

test('links in a post read in every world: 4.5:1 or more on the page', async ({ page }) => {
  for (const { id: world } of designs) {
    await page.addInitScript((w) => localStorage.setItem('design', w), world);
    await page.goto('/blog/zugzwang-chess-review-in-the-browser/');
    await expect(page.locator('html')).toHaveAttribute('data-design', world);
    const ratio = await page.locator('.prose a').first().evaluate((link) => {
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const lum = (color: string) => {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = Array.from(canvas.getImageData(0, 0, 1, 1).data).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [x, y] = [lum(getComputedStyle(link).color), lum(getComputedStyle(document.body).backgroundColor)].sort((a, b) => b - a);
      return (x + 0.05) / (y + 0.05);
    });
    expect(ratio, `${world}: link contrast`).toBeGreaterThanOrEqual(4.5);
  }
});

test('Editorial keeps its orange readable: ink on fills, Signal Orange Ink for small text', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-design', 'editorial');
  await expect(page.locator('#contact').getByRole('link', { name: 'Email me' })).toHaveCSS('color', 'rgb(26, 26, 26)');
  const cv = page.locator('#hero [data-design-show="editorial"]').getByRole('link', { name: 'Download CV' });
  await expect(cv).toHaveCSS('color', 'rgb(191, 57, 0)');
});

test('blog code reads in every world: every syntax token at 4.5:1 or more on its panel', async ({ page }) => {
  for (const world of ['editorial', 'avantgarde', 'engineer', 'arcade', 'terminal', 'tape', 'cartoon']) {
    await page.addInitScript((w) => localStorage.setItem('design', w), world);
    await page.goto('/blog/es6-es7-es8-what-feature-is-that/');
    await expect(page.locator('html')).toHaveAttribute('data-design', world);
    const min = await page.evaluate(() => {
      const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const L = ([r, g, b]: number[]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const cr = (a: number[], b: number[]) => { const [x, y] = [L(a), L(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      let lowest = 99;
      for (const pre of document.querySelectorAll('.prose pre')) {
        const bg = rgb(getComputedStyle(pre).backgroundColor);
        for (const s of pre.querySelectorAll('span')) {
          if (s.textContent?.trim() && !s.children.length) lowest = Math.min(lowest, cr(rgb(getComputedStyle(s).color), bg));
        }
      }
      return lowest;
    });
    expect(min, `${world}: lowest code token contrast`).toBeGreaterThanOrEqual(4.5);
  }
});

test('the Avant-garde name is read once, not letter by letter', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('design', 'avantgarde'));
  await page.goto('/');
  await expect(page.locator('#hero [data-design-show="avantgarde"]').getByRole('heading', { level: 1 })).toHaveAccessibleName('Alexandre Akira');
});

test('the mobile menu is a modal dialog that keeps focus inside @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.intro ?? 'none'), { timeout: 15_000 }).toMatch(/done|none/);
  await page.getByRole('button', { name: 'Open menu' }).click();
  const dialog = page.getByRole('dialog', { name: 'Mobile navigation' });
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  }
});

test('filters announce which one is selected, and the blog shows none for two posts', async ({ page }) => {
  await page.goto('/blog/');
  await expect(page.locator('.tag-filter')).toHaveCount(0);

  await page.addInitScript(() => localStorage.setItem('design', 'avantgarde'));
  await page.goto('/');
  const skills = page.locator('#skills [data-design-show="avantgarde"]');
  await skills.scrollIntoViewIfNeeded();
  // Avant-garde opens on the full cloud; a category header narrows it to that one.
  const first = skills.getByRole('button', { name: 'Backend' });
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await skills.getByRole('button', { name: 'Frontend' }).click();
  await expect(skills.getByRole('button', { name: 'Frontend' })).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
});
