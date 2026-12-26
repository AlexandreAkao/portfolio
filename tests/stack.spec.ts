import { test, expect, type Page } from '@playwright/test';
import { designs } from '../src/data/designs';
import { experiences } from '../src/data/experience';
import { heroStack, skillGroups } from '../src/data/skills';

/**
 * A recruiter skims for the technologies: the hero names the ones that span the
 * career, and every role shows its own without opening the details.
 */

const roles = experiences.flatMap((e) => e.subEntries ?? [e]);

const open = async (page: Page, world: string, path = '/') => {
  await page.addInitScript((w) => {
    localStorage.setItem('design', w);
    sessionStorage.setItem('intro-seen', '1');
  }, world);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};

test('the highlighted technologies come from the lists the site already keeps', () => {
  const skills = skillGroups.flatMap((g) => g.skills);
  expect(heroStack.length).toBeGreaterThan(0);
  for (const item of heroStack) for (const name of item.split('/')) expect(skills, name).toContain(name);
  for (const role of roles) {
    expect(role.stack.length, role.company).toBeGreaterThan(0);
    for (const name of role.stack) expect(role.tech, `${role.company}: ${name}`).toContain(name);
  }
});

for (const { id: world } of designs) {
  test(`${world}: the hero names the technologies @mobile`, async ({ page }) => {
    await open(page, world, '/pt/');
    const stack = page.locator(`#hero [data-design-show="${world}"] [data-stack]`);
    await expect(stack).toBeVisible();
    const text = (await stack.innerText()).toLowerCase();
    for (const item of heroStack) expect(text).toContain(item.toLowerCase());
  });

  test(`${world}: each role shows its technologies before the details, and the toggle stays put @mobile`, async ({ page }) => {
    await open(page, world);
    const section = page.locator(`#experience [data-design-show="${world}"]`);
    await section.scrollIntoViewIfNeeded();
    const stacks = section.locator('[data-stack]');
    await expect(stacks).toHaveCount(roles.length);
    for (const [i, role] of roles.entries()) {
      const text = (await stacks.nth(i).innerText()).toLowerCase();
      for (const name of role.stack) expect(text, role.company).toContain(name.toLowerCase());
    }

    // Opening the details adds the rest of the technologies below, without repeating or moving anything above
    const toggle = section.locator('button[aria-expanded]').first();
    await toggle.scrollIntoViewIfNeeded();
    await expect(section.locator('[data-stack-more]').filter({ visible: true })).toHaveCount(0);
    await expect(stacks.first()).toBeVisible();
    const gap = () => page.evaluate((w) => {
      const root = document.querySelector(`#experience [data-design-show="${w}"]`)!;
      return root.querySelector('button[aria-expanded]')!.getBoundingClientRect().top - root.querySelector('[data-stack]')!.getBoundingClientRect().top;
    }, world);
    const before = await gap();
    // The island may still be hydrating: click until the toggle answers
    await expect(async () => {
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
    }).toPass();
    const more = section.locator('[data-stack-more]').filter({ visible: true }).first();
    await expect(more).toContainText(/MediatR/i);
    await expect(more).not.toContainText(/SQL Server/i);
    await expect(stacks).toHaveCount(roles.length);
    expect(Math.abs((await gap()) - before)).toBeLessThan(2);
  });
}

// Each world on the smallest phone where its CV was already in the first view before the technologies came in
for (const [world, width, height] of [
  ['editorial', 320, 568],
  ['avantgarde', 320, 568],
  ['arcade', 320, 568],
  ['cartoon', 360, 640],
  ['terminal', 390, 664],
] as const) {
  test(`${world}: on a ${width}x${height} phone the technologies leave the CV on the first screen @mobile`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, world, '/pt/');
    const hero = page.locator(`#hero [data-design-show="${world}"]`);
    await expect(hero.locator('[data-stack]')).toBeAttached();
    const edges = () => page.evaluate((w) => {
      const root = document.querySelector(`#hero [data-design-show="${w}"]`)!;
      return {
        cv: Math.round(root.querySelector('a[download]')!.getBoundingClientRect().bottom),
        clear: Math.round(root.querySelector('h1')!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom),
      };
    }, world);
    await expect.poll(async () => (await edges()).cv).toBeLessThanOrEqual(height);
    // The name never slides up against the header to make room
    expect((await edges()).clear).toBeGreaterThanOrEqual(12);
  });
}
