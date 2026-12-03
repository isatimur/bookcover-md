// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html   every example in every theme (print wrap)
//   site/shots/wrap-<example>.jpg           each example's full wrap in its own theme
//   site/shots/mock-<theme>.png             a 3D mockup per theme (transparent background)
//   site/shots/mock-<example>.png           a 3D mockup of every example, for the hero
//   site/shots/guides.jpg                   one wrap with the guide layer on
//   site/shots/ebook.jpg                    one ebook cover, scaled down
//   site/sitemap.xml                        the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCover, renderMockup, renderEbook } from '../skills/bookcover-md/scripts/lib/render.mjs';
import { validate } from '../skills/bookcover-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/bookcover-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/bookcover-md/';
// The example that shows off each theme on the site.
const SHOWCASE = {
  literary: 'a-casa-das-mares',
  thriller: 'the-glass-witness',
  romance: 'letters-to-the-lighthouse',
  'picture-book': 'otto-and-the-moon-ladder',
  business: 'the-slow-yes',
};
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
const tmpDir = path.join(root, '.cache', 'site-build');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir, tmpDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const docs = {};
const pages = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  docs[name] = doc;
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderCover(doc, { theme }));
    pages.push({ out, name, theme });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const fitOk = async (page, label) => {
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${label}: the text does not fit`);
  };

  // Full wraps, each example in its own theme, about 1800 px wide.
  const wide = await browser.newPage({ viewport: { width: 1900, height: 1300 }, deviceScaleFactor: 1 });
  for (const [name, doc] of Object.entries(docs)) {
    const file = path.join(exDir, `${name}-${doc.theme}.html`);
    await openCard(wide, file);
    await fitOk(wide, file);
    await (await wide.$('.cover')).screenshot({ path: path.join(shotDir, `wrap-${name}.jpg`), type: 'jpeg', quality: 84 });
    console.log(`shot site/shots/wrap-${name}.jpg`);
  }
  // One wrap with the guides on.
  const g = path.join(tmpDir, 'guides.html');
  writeFileSync(g, renderCover(docs['the-glass-witness'], { guides: true }));
  await openCard(wide, g);
  await (await wide.$('.cover')).screenshot({ path: path.join(shotDir, 'guides.jpg'), type: 'jpeg', quality: 84 });
  console.log('shot site/shots/guides.jpg');
  await wide.close();

  // 3D mockups on a transparent background.
  const mock = await browser.newPage({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 1.5 });
  const mockShot = async (doc, theme, out) => {
    const file = path.join(tmpDir, `${out}.html`);
    writeFileSync(file, renderMockup(doc, { theme, bg: 'transparent', width: 440 }));
    await openCard(mock, file);
    await fitOk(mock, file);
    await (await mock.$('.mock-stage')).screenshot({ path: path.join(shotDir, `${out}.png`), omitBackground: true });
    console.log(`shot site/shots/${out}.png`);
  };
  for (const theme of THEME_IDS) await mockShot(docs[SHOWCASE[theme]], theme, `mock-${theme}`);
  for (const [name, doc] of Object.entries(docs)) if (!Object.values(SHOWCASE).includes(name)) await mockShot(doc, doc.theme, `mock-${name}`);
  await mock.close();

  // The ebook cover, scaled to half size.
  const eb = await browser.newPage({ viewport: { width: 1600, height: 2560 }, deviceScaleFactor: 0.5 });
  const ebFile = path.join(tmpDir, 'ebook.html');
  writeFileSync(ebFile, renderEbook(docs['letters-to-the-lighthouse']));
  await openCard(eb, ebFile);
  await fitOk(eb, ebFile);
  await (await eb.$('.ebook')).screenshot({ path: path.join(shotDir, 'ebook.jpg'), type: 'jpeg', quality: 86 });
  console.log('shot site/shots/ebook.jpg');
  await browser.close();
}
