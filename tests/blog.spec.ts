import { test, expect } from '@playwright/test';
import { designs } from '../src/data/designs';

/** A reader who reaches the end of a post has somewhere to go, and a project leads to the post about it. */

const posts = {
  en: ['/blog/zugzwang-chess-review-in-the-browser/', '/blog/es6-es7-es8-what-feature-is-that/'],
  pt: ['/blog/zugzwang-revisao-de-partidas-no-navegador/', '/blog/es6-es7-es8-que-funcionalidade-e-essa/'],
};
const copy = {
  en: { home: '/', projects: 'See my projects', email: 'Email me', next: 'Read next', built: 'Zugzwang: Read how I built it' },
  pt: { home: '/pt/', projects: 'Ver meus projetos', email: 'Enviar e-mail', next: 'Leia também', built: 'Zugzwang: Leia como eu fiz' },
};

for (const lang of ['en', 'pt'] as const) {
  const text = copy[lang];

  for (const [i, path] of posts[lang].entries()) {
    test(`${path} ends with the other post, the projects and the email @mobile`, async ({ page }) => {
      await page.goto(path);
      const next = page.getByRole('region', { name: text.next });
      await expect(next.getByRole('link')).toHaveCount(1);
      await expect(next.getByRole('link')).toHaveAttribute('href', posts[lang][1 - i]);

      const article = page.getByRole('article');
      await expect(article.getByRole('link', { name: text.projects })).toHaveAttribute('href', `${text.home}#projects`);
      await expect(article.getByRole('link', { name: text.email })).toHaveAttribute('href', /^mailto:/);
      // The reader knows whose blog this is: nothing introduces the author after the share row
      await expect(article.getByText(/Alexandre Akira/)).toHaveCount(0);
    });
  }

  test(`${lang}: the projects link lands on the projects`, async ({ page }) => {
    await page.goto(posts[lang][0]);
    await page.getByRole('link', { name: text.projects }).click();
    await expect(page).toHaveURL(new RegExp(`${text.home}#projects$`));
    await expect(page.locator('#projects')).toBeInViewport();
  });

  for (const { id: world } of designs) {
    test(`${world}, ${lang}: Zugzwang links to the post about it @mobile`, async ({ page }) => {
      await page.addInitScript((w) => {
        localStorage.setItem('design', w);
        sessionStorage.setItem('intro-seen', '1');
      }, world);
      await page.goto(text.home);
      const links = page.locator('#projects').getByRole('link', { name: text.built });
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAttribute('href', posts[lang][0]);
    });
  }
}

for (const { id: world } of designs) {
  test(`${world}: a post's card reads top to bottom, in the list and at the end of a post @mobile`, async ({ page }) => {
    await page.addInitScript((w) => localStorage.setItem('design', w), world);
    for (const path of ['/blog/', posts.en[0]]) {
      await page.goto(path);
      const card = page.locator(`main a[href^="${posts.en[1].slice(0, -1)}"]`).filter({ visible: true });
      const title = (await card.getByRole('heading').boundingBox())!;
      const tag = (await card.getByText('ECMAScript', { exact: true }).boundingBox())!;
      expect(tag.y, path).toBeGreaterThanOrEqual(title.y + title.height);
      expect(title.x + title.width, `${path}: the title is on the screen`).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  });
}
