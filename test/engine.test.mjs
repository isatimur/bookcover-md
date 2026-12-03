// Engine tests: validation, rendering, direction, schema agreement, themes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, imageOk } from '../skills/bookcover-md/scripts/lib/validate.mjs';
import { renderCover, renderEbook, renderMockup, renderPreview } from '../skills/bookcover-md/scripts/lib/render.mjs';
import { paragraphs, textDir, langDir, esc, splittable, graphemes, hash } from '../skills/bookcover-md/scripts/lib/text.mjs';
import { TRIM_IDS, PAPER_IDS, BINDINGS } from '../skills/bookcover-md/scripts/lib/specs.mjs';
import { THEMES, THEME_IDS } from '../skills/bookcover-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'Salt Roads', author: 'Ada Example', trim: '6x9', pages: 240 };

test('at least five examples, every one valid, including Portuguese and a colouring book', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
  const docs = examples.map(load);
  assert.ok(docs.some((d) => /^pt/.test(d.lang || '')));
  assert.ok(docs.some((d) => /colouring/i.test(d.subtitle || '')));
  assert.deepEqual([...new Set(docs.map((d) => d.theme))].sort(), [...THEME_IDS].sort(), 'examples use every theme');
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ ...base, title: undefined }).errors.join(), /"title" is required/);
  assert.match(validate({ ...base, author: '  ' }).errors.join(), /"author" is required/);
  assert.match(validate({ ...base, trim: undefined }).errors.join(), /"trim" is required/);
  assert.match(validate({ ...base, pages: undefined }).errors.join(), /"pages" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(121) }).errors.join(), /121 characters; the limit is 120/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, trim: '7x10' }).errors.join(), /"trim" is "7x10"/);
  assert.match(validate({ ...base, paper: 'glossy' }).errors.join(), /"paper" is "glossy"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, accent: 'red' }).errors.join(), /hex colour/);
  assert.match(validate({ ...base, subtitle: 5 }).errors.join(), /"subtitle" must be text/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: page ranges by trim, paper and binding', () => {
  assert.match(validate({ ...base, pages: 23 }).errors.join(), /takes 24 to 828 pages/);
  assert.match(validate({ ...base, pages: 800, paper: 'cream' }).errors.join(), /24 to 776/);
  assert.match(validate({ ...base, trim: '8.5x11', pages: 600 }).errors.join(), /24 to 590/);
  assert.match(validate({ ...base, pages: 12.5 }).errors.join(), /whole number/);
  assert.deepEqual(validate({ ...base, pages: 828 }).errors, []);
});

test('validate: hardcover needs spine_in and a hardcover trim', () => {
  assert.match(validate({ ...base, binding: 'hardcover' }).errors.join(), /spine_in" is required for a hardcover/);
  assert.deepEqual(validate({ ...base, binding: 'hardcover', spine_in: 0.75 }).errors, []);
  assert.match(validate({ ...base, trim: '8.5x11', binding: 'hardcover', spine_in: 0.6 }).errors.join(), /no 8.5x11 hardcover/);
  assert.match(validate({ ...base, binding: 'hardcover', spine_in: 0.75, pages: 60 }).errors.join(), /75 to 550/);
  assert.match(validate({ ...base, spine_in: 0.5 }).errors.join(), /hardcovers only/);
});

test('validate: warnings for a blank spine, a thin spine and a long blurb', () => {
  assert.match(validate({ ...base, pages: 64 }).warnings.join(), /spine stays blank/);
  assert.match(validate({ ...base, pages: 90 }).warnings.join(), /title only/);
  assert.match(validate({ ...base, blurb: 'x'.repeat(1000) }).warnings.join(), /shrinks to fit/);
});

test('validate: ISBN check digit and image sources', () => {
  assert.deepEqual(validate({ ...base, isbn: '978-0-306-40615-7' }).errors, []);
  assert.match(validate({ ...base, isbn: '978-0-306-40615-1' }).errors.join(), /check digit/);
  for (const ok of ['https://example.com/a.jpg', 'art/cover.png', 'data:image/png;base64,iVBORw0KGgo=']) assert.ok(imageOk(ok), ok);
  for (const bad of ['javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=', 'http://example.com/a.jpg', '../secret.png', '//evil.example/a.png', 'a.png" onerror="x', 'cover.pdf']) {
    assert.equal(imageOk(bad), false, bad);
    assert.match(validate({ ...base, image: bad }).errors.join(), /"image" must be/);
  }
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, series: '📚'.repeat(80) }).errors, []);
  assert.equal(validate({ ...base, series: '📚'.repeat(81) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/bookcover-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/bookcover-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/bookcover-md.schema.json to skills/bookcover-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.trim.enum, TRIM_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.binding.enum, BINDINGS);
  assert.deepEqual(schema.required, REQUIRED);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('paragraphs: blank lines split, single newlines break', () => {
  assert.equal(paragraphs('One\ntwo\n\nThree'), '<p dir="auto">One<br>two</p>\n<p dir="auto">Three</p>');
  assert.equal(paragraphs('a\r\n\r\nb'), '<p dir="auto">a</p>\n<p dir="auto">b</p>');
  assert.equal(paragraphs(''), '');
});

test('render: the page is the full cover size, one cover, theme CSS, fit script, guides off', () => {
  for (const theme of THEME_IDS) {
    const html = renderCover(base, { theme });
    assert.match(html, /@page\{size:12\.7905in 9\.25in;margin:0\}/); // 0.25 + 12 + 240 x 0.002252
    assert.equal((html.match(/<div class="cover /g) || []).length, 1);
    assert.match(html, new RegExp(`class="cover theme-${theme}`));
    assert.match(html, /data-fit="pending"/);
    assert.doesNotMatch(html, /<html[^>]*show-guides/);
    assert.match(html, /<svg class="guides"/);
    assert.match(html, /spine 0\.5405 in = 240 pages × 0\.002252 in \(white paper\)/);
  }
  assert.match(renderCover(base, { guides: true }), /<html[^>]*class="show-guides"/);
});

test('render: the back keeps the barcode area clear or draws a real EAN-13', () => {
  const clear = renderCover(base);
  assert.match(clear, /<div class="barcode" style="left:3\.75in;top:7\.55in;width:2in;height:1\.2in"><\/div>/);
  const withIsbn = renderCover({ ...base, isbn: '0-306-40615-2' });
  assert.match(withIsbn, /class="barcode has-isbn"/);
  assert.match(withIsbn, /aria-label="ISBN 9780306406157"/);
});

test('render: spine text appears only from 80 pages, and drops the author on thin spines', () => {
  assert.doesNotMatch(renderCover({ ...base, pages: 79 }), /class="spine-in"/);
  const thin = renderCover({ ...base, pages: 100 });
  assert.match(thin, /class="spine-in"/);
  assert.doesNotMatch(thin, /class="s-author"/);
  assert.match(renderCover({ ...base, pages: 300 }), /class="s-author"/);
});

test('render: options override the document; unknown theme throws; webfonts optional', () => {
  assert.match(renderCover({ ...base, theme: 'thriller' }), /theme-thriller/);
  assert.match(renderCover({ ...base, theme: 'thriller' }, { theme: 'romance' }), /class="cover theme-romance/);
  assert.throws(() => renderCover(base, { theme: 'neon' }), /unknown theme/);
  assert.doesNotMatch(renderCover(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderCover(base), /fonts\.googleapis/);
});

test('ebook, mockup and preview', () => {
  const ebook = renderEbook(base, { theme: 'business' });
  assert.match(ebook, /width:1600px;height:2560px/);
  assert.match(ebook, /@page\{size:1600px 2560px/);
  assert.match(renderMockup(base), /class="mock-book"/);
  const prev = renderPreview(base, { themes: ['literary', 'thriller', 'business'] });
  assert.equal((prev.match(/<figure class="pick-item"/g) || []).length, 3);
  for (const id of ['literary', 'thriller', 'business']) assert.match(prev, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
});

test('the same book always gets the same art; another book gets other art', () => {
  assert.equal(renderCover(base), renderCover({ ...base }));
  assert.notEqual(hash('Salt Roads|Ada Example'), hash('Salt Roads|Ada Exampla'));
  const art = (d) => renderCover(d).match(/<div class="art"[^]*?<\/svg>/)[0];
  assert.notEqual(art(base), art({ ...base, title: 'Iron Roads' }));
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-PT'), 'ltr');
  const doc = { ...base, title: 'ملح على العتبة', author: 'نور الهدى صفدي', blurb: 'قصائد قصيرة.', lang: 'ar' };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderCover(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 class="f-title" dir="auto"><span class="w">ملح<\/span>/);
  assert.match(html, /family=Noto\+Naskh\+Arabic/);
  // Mirrored wrap: the front panel starts at the left edge.
  assert.match(html, /<section class="panel front" style="left:0in;/);
  const jp = renderCover({ ...base, title: '塩の道', author: '山田 花子' });
  assert.match(jp, /塩の道/);
  assert.match(jp, /family=Noto\+Serif\+JP/);
  const ru = renderCover({ ...base, title: 'Соляные дороги', theme: 'picture-book' });
  assert.match(ru, /<span class="l c0">С<\/span>/);
});

test('picture-book colours letters only in scripts that do not join', () => {
  assert.equal(splittable('Otto and the Moon'), true);
  assert.equal(splittable('Ёжик'), true);
  assert.equal(splittable('ملح'), false);
  assert.equal(splittable('塩の道'), false);
  assert.deepEqual(graphemes('é👍🏽'), ['é', '👍🏽']);
  const ar = renderCover({ ...base, title: 'ملح على', theme: 'picture-book', lang: 'ar' });
  assert.doesNotMatch(ar, /class="l /);
  assert.match(ar, /<span class="w c0">ملح<\/span>/);
});

test('every theme has an id, label, mood, accent, stage, fonts, art and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css', 'accent', 'stage']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.match(t.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    assert.equal(typeof t.art, 'function');
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
    assert.doesNotMatch(t.css, /\bInter\b/, `${id}: no Inter`);
  }
});
