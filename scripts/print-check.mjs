// Prove the print layout: render every example in every theme, print each to PDF
// in Chromium, and require:
//   - exactly one page, at the full cover size from the spine formula (to 0.01 in);
//   - every title, blurb and spine line fits its box at a readable size;
//   - every line of text sits inside the safe area (or the spine text area), and
//     none touches the barcode box.
// Then render each example's ebook cover at 1600 x 2560 and require that it fits.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderCover, renderEbook, geometryFor } from '../skills/bookcover-md/scripts/lib/render.mjs';
import { validate } from '../skills/bookcover-md/scripts/lib/validate.mjs';
import { pdfPageSize } from '../skills/bookcover-md/scripts/lib/pdf.mjs';
import { SPINE_TEXT_CLEARANCE } from '../skills/bookcover-md/scripts/lib/specs.mjs';
import { THEME_IDS } from '../skills/bookcover-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

const EXPECTED_PAGES = 1;
// Below this the fit script has shrunk the type too far.
const MIN_SCALE = 0.6;
const SIZE_TOLERANCE_IN = 0.01;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

/** In the page: every text line box, measured in inches from the cover's top-left corner. */
function measureText() {
  const cover = document.querySelector('.cover');
  const c = cover.getBoundingClientRect();
  const k = c.width / Number(cover.dataset.widthIn);
  const out = [];
  const sel = '.f-series,.f-title,.f-subtitle,.f-author,.b-copy p,.b-imprint,.s-title,.s-author,.s-imprint';
  for (const el of cover.querySelectorAll(sel)) {
    // Along the line: the text itself (a Range). Across the lines: the element's line
    // boxes, because a font's content area can be taller than its glyphs.
    const range = document.createRange();
    range.selectNodeContents(el);
    const t = range.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (!t.width || !t.height) continue;
    const zone = el.closest('.panel').classList.contains('spine') ? 'spine' : el.closest('.safe').classList.contains('f') ? 'front' : 'back';
    const r = zone === 'spine'
      ? { left: b.left, width: b.width, top: t.top, height: t.height }
      : { left: t.left, width: t.width, top: b.top, height: b.height };
    out.push({ cls: el.className, zone, x: (r.left - c.left) / k, y: (r.top - c.top) / k, w: r.width / k, h: r.height / k });
  }
  return out;
}

const inside = (t, box, slack = 0.01) =>
  t.x >= box.x - slack && t.y >= box.y - slack && t.x + t.w <= box.x + box.w + slack && t.y + t.h <= box.y + box.h + slack;
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
let failures = 0;
let total = 0;
for (const file of examples) {
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const g = geometryFor(doc);
  const spineZone = { x: g.spineX + SPINE_TEXT_CLEARANCE, y: g.bleed + g.safe, w: g.spineTextWidth, h: g.trimH - 2 * g.safe };
  for (const theme of THEME_IDS) {
    const name = `${path.basename(file, '.json')}-${theme}`;
    const html = path.join(outDir, `${name}.html`);
    writeFileSync(html, renderCover(doc, { theme }));
    await openCard(page, html);
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const fit = await page.evaluate(() => ({ fit: document.documentElement.dataset.fit, scale: Number(document.documentElement.dataset.scale || 0) }));
    const text = await page.evaluate(measureText);
    const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
    await page.emulateMedia({ media: 'screen' });
    const pages = countPdfPages(pdf);
    const [pw, ph] = (pdfPageSize(pdf) || [0, 0]).map((pt) => pt / 72);
    const sizeOk = Math.abs(pw - g.width) <= SIZE_TOLERANCE_IN && Math.abs(ph - g.height) <= SIZE_TOLERANCE_IN;
    const outside = text.filter((t) => !inside(t, t.zone === 'spine' ? spineZone : t.zone === 'front' ? g.frontSafe : g.backSafe));
    const onBarcode = text.filter((t) => overlaps(t, g.barcode));
    const ok = pages === EXPECTED_PAGES && sizeOk && fit.fit === 'ok' && fit.scale >= MIN_SCALE && !outside.length && !onBarcode.length;
    total++;
    if (!ok) failures++;
    const notes = [
      outside.length ? `outside safe: ${outside.map((t) => t.cls).join(', ')}` : '',
      onBarcode.length ? `on barcode: ${onBarcode.map((t) => t.cls).join(', ')}` : '',
    ].filter(Boolean).join('; ');
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page, ${pw.toFixed(4)} × ${ph.toFixed(4)} in (want ${g.width} × ${g.height}), fit=${fit.fit}, scale=${fit.scale}, ${text.length} text boxes${notes ? `; ${notes}` : ''}`);
  }
  const ebookFile = path.join(outDir, `${path.basename(file, '.json')}-ebook.html`);
  writeFileSync(ebookFile, renderEbook(doc));
  await page.setViewportSize({ width: 1600, height: 2560 });
  await openCard(page, ebookFile);
  const eb = await page.evaluate(() => ({ fit: document.documentElement.dataset.fit, scale: Number(document.documentElement.dataset.scale || 0), w: document.querySelector('.ebook').offsetWidth, h: document.querySelector('.ebook').offsetHeight }));
  await page.setViewportSize({ width: 1800, height: 1200 });
  const ebOk = eb.fit === 'ok' && eb.scale >= MIN_SCALE && eb.w === 1600 && eb.h === 2560;
  total++;
  if (!ebOk) failures++;
  console.log(`${ebOk ? 'ok  ' : 'FAIL'} ${path.basename(file, '.json')}-ebook: ${eb.w} × ${eb.h} px, fit=${eb.fit}, scale=${eb.scale}`);
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts pass: one page at the cover size (within ${SIZE_TOLERANCE_IN} in), text fits inside the safe area, barcode area clear (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
