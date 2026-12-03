// Validate a book document. Zero dependencies: this mirrors schema/bookcover-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { TRIMS, TRIM_IDS, PAPER_IDS, BINDINGS, HARDCOVER_PAGES, SPINE_TEXT_MIN_PAGES, spineWidth } from './specs.mjs';
import { normalizeIsbn } from './isbn.mjs';
import { charCount } from './text.mjs';

export const LIMITS = { title: 120, subtitle: 160, author: 80, series: 80, blurb: 1400, author_bio: 500, publisher: 60, mood: 80, image_alt: 200 };
export const REQUIRED = ['title', 'author', 'trim', 'pages'];
const TEXT = ['$schema', 'title', 'subtitle', 'author', 'series', 'blurb', 'author_bio', 'isbn', 'publisher', 'mood', 'theme', 'accent', 'image', 'image_alt', 'lang', 'trim', 'paper', 'binding'];
const FIELDS = [...TEXT, 'pages', 'spine_in'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const IMAGE_MAX = 8_000_000;
const LONG_BLURB = 950;

/** An image source is safe when it is https, a raster data URI, or a relative path. */
export function imageOk(src) {
  const s = String(src);
  if (/^https:\/\/[^\s"'<>()\\]+$/i.test(s)) return true;
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return true;
  return /^(?![a-z][a-z0-9+.-]*:)(?!\/\/)[^\s"'<>()\\]+\.(png|jpe?g|webp|gif)$/i.test(s) && !s.split('/').includes('..');
}

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of ['title', 'author']) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of TEXT) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) {
      errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
    }
  }
  if (doc.trim === undefined) errors.push(`"trim" is required; use one of: ${TRIM_IDS.join(', ')}`);
  else if (typeof doc.trim === 'string' && !TRIMS[doc.trim]) errors.push(`"trim" is "${doc.trim}"; use one of: ${TRIM_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.binding === 'string' && !BINDINGS.includes(doc.binding)) errors.push(`"binding" is "${doc.binding}"; use one of: ${BINDINGS.join(', ')}`);
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-PT" or "ar"`);
  if (typeof doc.accent === 'string' && !HEX.test(doc.accent)) errors.push(`"accent" is "${doc.accent}"; use a hex colour such as "#1f4e8c"`);
  if (typeof doc.image === 'string') {
    if (doc.image.length > IMAGE_MAX) errors.push(`"image" is ${doc.image.length} characters; keep data URIs under ${IMAGE_MAX} or use a file path`);
    else if (!imageOk(doc.image)) errors.push('"image" must be an https:// URL, a data:image/png|jpeg|webp|gif;base64 URI, or a relative path to a .png, .jpg, .webp or .gif file');
  }
  if (typeof doc.isbn === 'string') {
    const n = normalizeIsbn(doc.isbn);
    if (!n.ok) errors.push(`"isbn": ${n.reason}`);
  }

  const paper = typeof doc.paper === 'string' ? doc.paper : 'white';
  const hard = doc.binding === 'hardcover';
  const trim = TRIMS[doc.trim];
  if (doc.pages === undefined) errors.push('"pages" is required: the interior page count, a whole number');
  else if (!Number.isInteger(doc.pages)) errors.push(`"pages" is ${JSON.stringify(doc.pages)}; use a whole number such as 240`);
  else if (trim && PAPER_IDS.includes(paper)) {
    const [min, max] = hard ? HARDCOVER_PAGES : trim.pages[paper];
    if (doc.pages < min || doc.pages > max) {
      errors.push(`"pages" is ${doc.pages}; a ${hard ? 'hardcover' : `${paper}-paper paperback`} at ${doc.trim} takes ${min} to ${max} pages`);
    }
  }
  if (hard) {
    if (trim && !trim.hardcover) errors.push(`KDP has no ${doc.trim} hardcover; use 5.5x8.5 or 6x9, or "binding": "paperback"`);
    if (typeof doc.spine_in !== 'number' || !(doc.spine_in >= 0.2 && doc.spine_in <= 3)) {
      errors.push('"spine_in" is required for a hardcover (0.2 to 3): KDP does not publish a hardcover spine formula, so copy the spine width from the KDP cover template for your page count');
    }
  } else if (doc.spine_in !== undefined) {
    errors.push('"spine_in" applies to hardcovers only; a paperback spine comes from "pages" and "paper"');
  }

  if (!errors.length) {
    if (doc.pages < SPINE_TEXT_MIN_PAGES) {
      warnings.push(`${doc.pages} pages: the spine stays blank. KDP prints spine text only on books with more than 79 pages.`);
    } else if (!hard && spineWidth(doc.pages, paper) < 0.25) {
      warnings.push(`the spine is ${spineWidth(doc.pages, paper)} in wide, so the spine shows the title only, in small type.`);
    }
    if (typeof doc.blurb === 'string' && charCount(doc.blurb) > LONG_BLURB) {
      warnings.push(`the blurb has ${charCount(doc.blurb)} characters; the type shrinks to fit the back cover. Around 150 words reads best.`);
    }
  }
  return { errors, warnings };
}
