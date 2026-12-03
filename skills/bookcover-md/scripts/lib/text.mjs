// Text helpers: HTML escaping, text direction, paragraphs, letters, seeds.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Blank lines split paragraphs; single newlines become <br>. Returns safe HTML. */
export function paragraphs(text, cls = '') {
  const blocks = String(text ?? '').replace(/\r\n?/g, '\n').trim().split(/\n[ \t]*\n/);
  return blocks
    .map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean))
    .filter((lines) => lines.length)
    .map((lines) => `<p${cls ? ` class="${cls}"` : ''} dir="auto">${lines.map(esc).join('<br>')}</p>`)
    .join('\n');
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

/** True when every letter is in a script that may be split letter by letter without breaking joins. */
export function splittable(text) {
  return /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\p{Zs}\p{S}\p{M}]*$/u.test(String(text ?? ''));
}

/** Split text into user-perceived characters (keeps é, emoji and flags whole). */
export function graphemes(text) {
  const s = String(text ?? '');
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);
  return [...s];
}

/** FNV-1a hash of a string: a stable seed, so the same book always gets the same art. */
export function hash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text ?? '')) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** mulberry32: small deterministic random numbers from a seed. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Which extra web-font scripts the text needs. */
export function scriptsIn(text) {
  const s = String(text ?? '');
  return {
    arabic: /\p{Script=Arabic}/u.test(s),
    hebrew: /\p{Script=Hebrew}/u.test(s),
    cjk: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(s),
  };
}

/** Number with up to 3 decimals, no trailing zeros. */
export const fmt = (n) => String(Math.round(n * 1000) / 1000);
