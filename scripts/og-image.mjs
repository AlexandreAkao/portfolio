/**
 * Draws the card a shared link shows, one per language: public/images/og-{en,pt}.png.
 * Run `npm run og` after changing the role (`hero.title`) or `heroStack`.
 * Needs Chrome, and Clash Display in .astro/fonts (any `npm run build` or `npm run dev` fetches it).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { heroStack } from '../src/data/skills.ts';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));

const clash = readdirSync(new URL('.astro/fonts/', root)).find((file) => file.includes('clash-700'));
if (!clash) throw new Error('Clash Display is not in .astro/fonts: run `npm run build` first.');
const font = (family, weight, path) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${read(path).toString('base64')})}`;

const [W, H, CUT_END] = [1200, 630, 474];
const SLOPE = 0.45; // how far each cut leans, in px across per px down

// Ground and ink of each world, left to right
const slices = [
  ['#f5f5f0', '#1a1a1a'], // Editorial
  ['#171c2d', '#f2a65a'], // Diorama
  ['#2547b5', '#f3c623'], // Cartoon
  ['#fcba28', '#0f0d0e'], // Arcade
  ['#0d1117', '#3fb950'], // Terminal
  ['#ff5a1f', '#0b0b0b'], // Tape
  ['#f6f7f8', '#1d4ed8'], // Engineer
  ['#c5ff41', '#131211'], // Avant-garde
];

/** x of the cut on the left of slice i at height y; the outer slices run past the card. */
const cut = (i, y) => (i === 0 ? -W : i === slices.length ? 2 * W : (W / slices.length) * i - SLOPE * (y - CUT_END / 2));

const slice = ([ground, ink], i) => {
  // One pixel under the next slice, so no seam shows between them
  const points = [[cut(i, 0), 0], [cut(i + 1, 0) + 1, 0], [cut(i + 1, H) + 1, H], [cut(i, H), H]];
  const path = points.map(([x, y]) => `${x}px ${y}px`).join(',');
  return `<div class="slice" style="background:${ground};color:${ink};clip-path:polygon(${path})"><h1>Alexandre<br>Akira</h1></div>`;
};

const card = (role) => `<!doctype html><meta charset="utf-8"><style>
${font('Clash', 700, `.astro/fonts/${clash}`)}
${font('DM', '100 900', 'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2')}
*{box-sizing:border-box;margin:0;padding:0}
body{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:DM;-webkit-font-smoothing:antialiased}
.slice{position:absolute;inset:0}
h1{position:absolute;left:46px;top:42px;font:700 212px/.93 Clash;letter-spacing:-.03em}
footer{position:absolute;inset:${CUT_END}px 0 0;display:flex;flex-direction:column;justify-content:center;gap:16px;padding:0 56px;background:#131211;color:#f5f5f0;white-space:nowrap}
footer div{display:flex;justify-content:space-between;align-items:baseline}
h2{font:700 45px/1 Clash;letter-spacing:-.015em}
p{font-size:28px;font-weight:700;color:#c5ff41}
ul{display:flex;gap:30px;list-style:none;font-size:28px;font-weight:600}
</style>${slices.map(slice).join('')}
<footer><div><h2>${role}</h2><p>alexandreakira.dev</p></div><ul>${heroStack.map((name) => `<li>${name}</li>`).join('')}</ul></footer>`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const lang of ['en', 'pt']) {
  const role = JSON.parse(read(`src/i18n/${lang}.json`))['hero.title'];
  await page.setContent(card(role));
  await page.evaluate(() => document.fonts.ready);
  const fits = await page.evaluate(() => [...document.querySelectorAll('footer > *')].every((row) => row.scrollWidth <= row.clientWidth));
  if (!fits) throw new Error(`${lang}: the role or the technologies no longer fit the card.`);
  await page.screenshot({ path: new URL(`public/images/og-${lang}.png`, root).pathname });
}
await browser.close();
