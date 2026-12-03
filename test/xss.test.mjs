// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and output (cover, ebook, mockup, preview);
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCover, renderEbook, renderMockup, renderPreview } from '../skills/bookcover-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/bookcover-md/scripts/themes/index.mjs';
import { rng } from '../skills/bookcover-md/scripts/lib/text.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const FIELDS = ['title', 'subtitle', 'author', 'series', 'blurb', 'author_bio', 'publisher', 'image_alt'];
const base = { title: 'T', author: 'A', trim: '6x9', pages: 320, image: 'art/cover.jpg' };
const RENDERS = [
  ['cover', (d, theme) => renderCover(d, { theme, guides: true })],
  ['ebook', (d, theme) => renderEbook(d, { theme })],
  ['mockup', (d, theme) => renderMockup(d, { theme })],
];

/** The only <script> is the engine's own; no tag carries an on* handler; no injected tags. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const names = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(names, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(names, /javascript:/i, `${label}: unquoted javascript: in ${tag.slice(0, 80)}`);
    for (const [, v] of tag.matchAll(/\s(?:src|href)="([^"]*)"/g)) assert.doesNotMatch(v, /^\s*javascript:/i, `${label}: javascript: URL`);
  }
  assert.doesNotMatch(html, /<iframe|<img src=x|<svg onload|<b onmouseover/i, `${label}: injected tag`);
}

test('attack strings in every field, theme and output are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FIELDS) {
      const doc = { ...base, [field]: attack };
      for (const theme of THEME_IDS) {
        for (const [name, render] of RENDERS) assertSafe(render(doc, theme), `${name}/${field}/${theme}: ${attack}`);
      }
    }
  }
});

test('hostile image sources never reach the page', () => {
  for (const image of ['javascript:alert(1)', 'x" onerror="alert(1)', 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+', '//evil.example/a.png']) {
    const html = renderCover({ ...base, image });
    assertSafe(html, image);
    assert.doesNotMatch(html, /class="art-img"/, image);
  }
  assert.match(renderCover(base), /<img class="art-img" src="art\/cover\.jpg" alt="">/);
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderCover({ ...base, lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview({ ...base, title: ATTACKS[0], author: ATTACKS[1], series: ATTACKS[2], publisher: ATTACKS[3] }), 'preview');
});

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', 'مرحبا', 'שלום', '種', '📚', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 250;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { ...base, title: text(12), author: text(6), subtitle: text(8), series: text(6), blurb: text(40), author_bio: text(12), publisher: text(5) };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderCover(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
