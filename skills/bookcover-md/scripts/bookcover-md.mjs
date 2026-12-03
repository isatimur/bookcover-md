#!/usr/bin/env node
// bookcover-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderCover, renderEbook, renderMockup, renderPreview, geometryFor } from './lib/render.mjs';
import { TRIMS, PAPER, EBOOK, spineFormula } from './lib/specs.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `bookcover-md ${VERSION}: a book description to a print-ready cover

Usage:
  bookcover-md validate <book.json>
  bookcover-md specs    <book.json> [--json]          spine width and full cover size
  bookcover-md render   <book.json> [--theme <id>] [--guides] [--out cover.html]
  bookcover-md preview  <book.json> [--themes a,b,c] [--out previews.html]
  bookcover-md ebook    <book.json> [--theme <id>] [--out ebook.png]   1600 x 2560 px
  bookcover-md mockup   <book.json> [--theme <id>] [--out mockup.png]  3D book for a website
  bookcover-md pdf      <cover.html> [--out cover.pdf]
  bookcover-md themes [--json]
  bookcover-md help | --version

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Options:
  --guides        Show bleed, trim, spine, safe and barcode guides (for checking; never for upload).
  --no-webfonts   Do not link Google Fonts; use local fonts only.
ebook, mockup and pdf write PNG or PDF when Playwright is installed, and the HTML always.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'guides']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the book JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: book.json -> book-cover.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

/** Write HTML, then a PNG beside it when Playwright is present. */
async function htmlAndPng({ file, args, suffix, html, shot, what }) {
  const want = typeof args.out === 'string' ? args.out : nextTo(file, `-${suffix}.png`);
  const isPng = /\.png$/i.test(want);
  const htmlOut = isPng ? want.replace(/\.png$/i, '.html') : want;
  write(htmlOut, html);
  process.stdout.write(`wrote ${htmlOut}: ${what}\n`);
  if (!isPng) return;
  const { findPlaywright, htmlToPng } = await import('./lib/pdf.mjs');
  if (!findPlaywright()) {
    process.stderr.write('note: Playwright is not installed, so no PNG. Open the HTML and take a screenshot, or install Playwright: npm i -D playwright && npx playwright install chromium\n');
    return;
  }
  const r = await htmlToPng(htmlOut, want, shot);
  process.stdout.write(`wrote ${want}${r.fit === 'ok' ? '' : ' (warning: some text did not fit)'}\n`);
}

function specsOf(doc) {
  const g = geometryFor(doc);
  const mm = (n) => Math.round(n * 25.4 * 10) / 10;
  const px = (n) => Math.round(n * 300);
  return {
    trim: g.trim,
    binding: g.binding,
    pages: g.pages,
    paper: g.paper,
    paper_in_per_page: g.binding === 'hardcover' ? null : PAPER[g.paper],
    spine_in: g.spine,
    spine_mm: mm(g.spine),
    bleed_in: g.bleed,
    full_width_in: g.width,
    full_height_in: g.height,
    full_mm: [mm(g.width), mm(g.height)],
    full_px_300dpi: [px(g.width), px(g.height)],
    spine_text: g.spineText,
    barcode_in: g.barcode,
    order: g.rtl ? 'front | spine | back (right-to-left book)' : 'back | spine | front',
    formula: spineFormula(g),
    ebook_px: [EBOOK.w, EBOOK.h],
  };
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      checked(file);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'specs': {
      const doc = checked(file);
      const s = specsOf(doc);
      if (args.json) return void process.stdout.write(JSON.stringify(s, null, 2) + '\n');
      process.stdout.write(
        [
          `trim        ${TRIMS[s.trim].label}, ${s.binding}, ${s.pages} pages, ${s.paper} paper`,
          `spine       ${s.formula.replace(/^spine /, '')} (${s.spine_mm} mm)`,
          `full cover  ${s.full_width_in} × ${s.full_height_in} in (${s.full_mm[0]} × ${s.full_mm[1]} mm; ${s.full_px_300dpi[0]} × ${s.full_px_300dpi[1]} px at 300 dpi)`,
          `${s.binding === 'hardcover' ? 'wrap' : 'bleed'}       ${s.bleed_in} in on every outside edge`,
          `order       ${s.order}`,
          `spine text  ${s.spine_text ? 'yes' : 'no (KDP prints spine text only on books with more than 79 pages)'}`,
          `barcode     ${s.barcode_in.w} × ${s.barcode_in.h} in, kept clear on the back`,
          `ebook       ${s.ebook_px[0]} × ${s.ebook_px[1]} px`,
        ].join('\n') + '\n',
      );
      return;
    }
    case 'render': {
      const doc = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-cover.html');
      write(out, renderCover(doc, { theme, webfonts, guides: !!args.guides }));
      const g = geometryFor(doc);
      process.stdout.write(`wrote ${out}: theme ${theme}, ${g.width} × ${g.height} in, ${spineFormula(g)}${args.guides ? ', guides ON (turn them off before upload)' : ''}\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS;
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'ebook': {
      const doc = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      await htmlAndPng({
        file, args, suffix: 'ebook', html: renderEbook(doc, { theme, webfonts }), what: `ebook cover ${EBOOK.w} × ${EBOOK.h} px, theme ${theme}`,
        shot: { selector: '.ebook', viewport: { width: EBOOK.w, height: EBOOK.h } },
      });
      return;
    }
    case 'mockup': {
      const doc = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      await htmlAndPng({
        file, args, suffix: 'mockup', html: renderMockup(doc, { theme, webfonts }), what: `3D mockup, theme ${theme}`,
        shot: { selector: '.mock-stage', viewport: { width: 1000, height: 1100 }, scale: 2 },
      });
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages, size } = await htmlToPdf(file, out);
      const dims = size ? `, ${Math.round((size[0] / 72) * 1000) / 1000} × ${Math.round((size[1] / 72) * 1000) / 1000} in` : '';
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}${dims}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(13)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
