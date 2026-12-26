import { test, expect, type APIRequestContext } from '@playwright/test';
import { experiences } from '../src/data/experience';
import { heroStack } from '../src/data/skills';
import en from '../src/i18n/en.json' with { type: 'json' };
import pt from '../src/i18n/pt.json' with { type: 'json' };

/**
 * A shared link shows a card with the name, the role and the technologies, in the
 * page's language. Posts keep their own cover.
 */

const metaOf = async (request: APIRequestContext, path: string) => {
  const html = await (await request.get(path)).text();
  return (name: string) => {
    const tag = html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`));
    return tag?.[1].replaceAll('&#38;', '&').replaceAll('&amp;', '&');
  };
};

for (const [path, lang] of [['/', 'en'], ['/pt/', 'pt'], ['/blog/', 'en'], ['/pt/blog/', 'pt']] as const) {
  test(`${path} is shared with the ${lang} card`, async ({ request }) => {
    const meta = await metaOf(request, path);
    const image = meta('og:image')!;
    expect(image).toMatch(new RegExp(`^https://.+/images/og-${lang}\\.png$`));
    expect(meta('twitter:image')).toBe(image);

    // The declared size is the file's own: 1200x630, which networks show without cropping
    const file = await request.get(new URL(image).pathname);
    expect(file.headers()['content-type']).toBe('image/png');
    const png = await file.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect([meta('og:image:width'), meta('og:image:height')]).toEqual(['1200', '630']);

    const alt = meta('og:image:alt')!;
    expect(meta('twitter:image:alt')).toBe(alt);
    for (const text of ['Alexandre Akira', { en, pt }[lang]['hero.title'], ...heroStack]) expect(alt).toContain(text);
    for (const { company } of experiences) expect(alt).not.toContain(company);
  });
}

test('a post is shared with its own cover', async ({ request }) => {
  const meta = await metaOf(request, '/blog/zugzwang-chess-review-in-the-browser/');
  expect(meta('og:image')).not.toContain('/images/og-');
  expect(meta('og:image:width')).toBeUndefined();
  expect(meta('og:image:alt')).toBeUndefined();
});
