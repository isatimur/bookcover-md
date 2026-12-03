// Optional PDF and PNG export. Uses Playwright only when it is already installed;
// the engine never depends on it.

import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** Find Playwright: PLAYWRIGHT_PATH, a local install, or a global one. Null when absent. */
export function findPlaywright() {
  const require = createRequire(path.join(process.cwd(), 'noop.js'));
  const globalModules = path.join(path.dirname(path.dirname(process.execPath)), 'lib', 'node_modules');
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    'playwright',
    path.join(globalModules, 'playwright'),
    path.join(globalModules, '@playwright/cli/node_modules/playwright'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      /* try the next one */
    }
  }
  return null;
}

const MISSING =
  'needs Playwright, which is not installed. Install it with: npm i -D playwright && npx playwright install chromium ' +
  '(or set PLAYWRIGHT_PATH to an existing install).';

/** Count pages in a PDF buffer. */
export function countPdfPages(buf) {
  return (buf.toString('latin1').match(/\/Type\s*\/Page(?![a-z])/g) || []).length;
}

/** The first MediaBox in a PDF, in points: [width, height]. */
export function pdfPageSize(buf) {
  const m = buf.toString('latin1').match(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/);
  return m ? [Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2])] : null;
}

async function open(pw, htmlFile, viewport, scale = 1) {
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({ viewport: viewport || { width: 1400, height: 1000 }, deviceScaleFactor: scale });
  await page.goto(pathToFileURL(path.resolve(htmlFile)).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.documentElement.dataset.fit !== 'pending');
  return { browser, page };
}

/** Print an HTML file to PDF at the page size from its @page rule. */
export async function htmlToPdf(htmlFile, pdfFile) {
  const pw = findPlaywright();
  if (!pw) throw new Error(`PDF export ${MISSING} Or open the HTML in Chrome and print to PDF (margins: none, background graphics: on).`);
  const { browser, page } = await open(pw, htmlFile);
  try {
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const buf = await page.pdf({ path: pdfFile, preferCSSPageSize: true, printBackground: true });
    return { pages: countPdfPages(buf), size: pdfPageSize(buf) };
  } finally {
    await browser.close();
  }
}

/** Screenshot one element of an HTML file to PNG. */
export async function htmlToPng(htmlFile, pngFile, { selector = 'body', viewport, scale = 1, omitBackground = false } = {}) {
  const pw = findPlaywright();
  if (!pw) throw new Error(`PNG export ${MISSING} The HTML file is written; open it in a browser instead.`);
  const { browser, page } = await open(pw, htmlFile, viewport, scale);
  try {
    await (await page.$(selector)).screenshot({ path: pngFile, omitBackground });
    return { fit: await page.evaluate(() => document.documentElement.dataset.fit) };
  } finally {
    await browser.close();
  }
}
