// Print geometry and ISBN tests. The expected numbers are worked by hand from
// KDP's published values (see skills/bookcover-md/references/print-specs.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geometry, spineWidth, TRIMS, PAPER, BARCODE } from '../skills/bookcover-md/scripts/lib/specs.mjs';
import { ean13CheckDigit, normalizeIsbn, ean13Modules, ean13Svg, L, G, R, PARITY } from '../skills/bookcover-md/scripts/lib/isbn.mjs';

test('KDP paper thickness per page', () => {
  assert.equal(PAPER.white, 0.002252);
  assert.equal(PAPER.cream, 0.0025);
});

test('spine width: known results', () => {
  assert.equal(spineWidth(300, 'white'), 0.6756);
  assert.equal(spineWidth(200, 'cream'), 0.5);
  assert.equal(spineWidth(100, 'white'), 0.2252);
  assert.equal(spineWidth(24, 'white'), 0.054);
  assert.equal(spineWidth(828, 'white'), 1.8647);
  assert.throws(() => spineWidth(100, 'glossy'), /unknown paper/);
});

test('full cover size: bleed + back + spine + front + bleed', () => {
  const a = geometry({ trim: '6x9', pages: 300, paper: 'white' });
  assert.equal(a.width, 12.9256);
  assert.equal(a.height, 9.25);
  assert.equal(a.bleed, 0.125);
  const b = geometry({ trim: '5.5x8.5', pages: 200, paper: 'cream' });
  assert.equal(b.width, 11.75);
  assert.equal(b.height, 8.75);
  const c = geometry({ trim: '8.5x11', pages: 100, paper: 'white' });
  assert.equal(c.width, 17.4752);
  assert.equal(c.height, 11.25);
  const d = geometry({ trim: '8.25x8.25', pages: 32, paper: 'white' });
  assert.equal(d.width, 16.8221);
  assert.equal(d.height, 8.5);
});

test('panels: back left, spine, front right; mirrored for right-to-left books', () => {
  const g = geometry({ trim: '6x9', pages: 300 });
  assert.equal(g.back.x, 0.125);
  assert.equal(g.spineX, 6.125);
  assert.equal(g.front.x, 6.8006);
  assert.equal(g.front.x + g.front.w + g.bleed, g.width);
  const r = geometry({ trim: '6x9', pages: 300, rtl: true });
  assert.equal(r.front.x, 0.125);
  assert.equal(r.back.x, 6.8006);
});

test('spine text only above 79 pages', () => {
  assert.equal(geometry({ trim: '6x9', pages: 79 }).spineText, false);
  assert.equal(geometry({ trim: '6x9', pages: 80 }).spineText, true);
  assert.equal(geometry({ trim: '6x9', pages: 80 }).spineTextWidth, 0.0552);
});

test('barcode box: 2 x 1.2 in, 0.25 in from the spine and the bottom trim', () => {
  const g = geometry({ trim: '6x9', pages: 300 });
  assert.deepEqual([g.barcode.w, g.barcode.h], [BARCODE.w, BARCODE.h]);
  assert.equal(g.barcode.x + g.barcode.w, g.spineX - 0.25);
  assert.equal(g.barcode.y + g.barcode.h, 0.125 + 9 - 0.25);
  const r = geometry({ trim: '6x9', pages: 300, rtl: true });
  assert.equal(r.barcode.x, r.spineX + r.spine + 0.25);
  // The barcode sits inside the back safe area.
  for (const x of [g, r]) {
    assert.ok(x.barcode.x >= x.backSafe.x && x.barcode.x + x.barcode.w <= x.backSafe.x + x.backSafe.w + 1e-9);
    assert.ok(x.barcode.y + x.barcode.h <= x.backSafe.y + x.backSafe.h + 1e-9);
  }
});

test('hardcover: 0.51 in wrap, 0.4 in hinge, spine from spine_in', () => {
  const g = geometry({ trim: '6x9', pages: 300, binding: 'hardcover', spine_in: 0.9 });
  assert.equal(g.bleed, 0.51);
  assert.equal(g.spine, 0.9);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
  assert.equal(g.width, 13.92);
  assert.equal(g.height, 10.02);
  assert.equal(g.hinge, 0.4);
  // No text in the hinge: the front safe area starts 0.4 + 0.125 in past the spine.
  near(g.frontSafe.x, g.spineX + 0.9 + 0.4 + 0.125);
  // Barcode 0.25 in from the hinge and 0.76 in from the bottom of the artwork.
  near(g.barcode.x + g.barcode.w, g.spineX - 0.4 - 0.25);
  assert.equal(Math.round((g.height - (g.barcode.y + g.barcode.h)) * 1000) / 1000, 0.76);
  assert.ok(TRIMS['6x9'].hardcover && !TRIMS['8.5x11'].hardcover);
});

test('EAN-13 check digits: published examples', () => {
  assert.equal(ean13CheckDigit('978030640615'), 7); // ISBN 978-0-306-40615-7 (Wikipedia, ISBN article)
  assert.equal(ean13CheckDigit('978316148410'), 0); // ISBN 978-3-16-148410-0
  assert.equal(ean13CheckDigit('400638133393'), 1); // EAN 4006381333931 (Wikipedia, EAN-13 article)
  assert.equal(ean13CheckDigit('590123412345'), 7); // EAN 5901234123457 (GS1 sample)
});

test('ISBN normalising: hyphens, ISBN-10, bad check digits', () => {
  assert.deepEqual(normalizeIsbn('978-0-306-40615-7'), { ok: true, isbn13: '9780306406157' });
  assert.deepEqual(normalizeIsbn('ISBN 0-306-40615-2'), { ok: true, isbn13: '9780306406157' });
  assert.deepEqual(normalizeIsbn('080442957X'), { ok: true, isbn13: '9780804429573' });
  assert.match(normalizeIsbn('978-0-306-40615-8').reason, /should be 7/);
  assert.match(normalizeIsbn('0-306-40615-3').reason, /ISBN-10 check digit/);
  assert.match(normalizeIsbn('4006381333931').reason, /978 or 979/);
  assert.match(normalizeIsbn('12345').reason, /10 or 13 digits/);
});

test('EAN-13 code tables follow the symbology', () => {
  for (let d = 0; d < 10; d++) {
    assert.equal(L[d].length, 7);
    assert.equal(L[d][0], '0', 'L codes start with a space');
    assert.equal(L[d].replace(/0/g, '').length % 2, 1, 'L codes have odd parity');
    assert.equal(G[d].replace(/0/g, '').length % 2, 0, 'G codes have even parity');
    assert.equal(R[d][0], '1', 'R codes start with a bar');
    assert.equal(PARITY[d][0], 'L');
  }
  assert.equal(new Set([...L, ...G]).size, 20, 'every left code is unique');
});

test('EAN-13 modules: guards, length, and a decode round trip', () => {
  const bits = ean13Modules('9780306406157');
  assert.equal(bits.length, 95);
  assert.equal(bits.slice(0, 3), '101');
  assert.equal(bits.slice(45, 50), '01010');
  assert.equal(bits.slice(92), '101');
  // Decode: read the parity pattern back to the first digit.
  const left = Array.from({ length: 6 }, (_, i) => bits.slice(3 + i * 7, 10 + i * 7));
  const right = Array.from({ length: 6 }, (_, i) => bits.slice(50 + i * 7, 57 + i * 7));
  const pattern = left.map((c) => (L.includes(c) ? 'L' : 'G')).join('');
  const first = PARITY.indexOf(pattern);
  const digits = [first, ...left.map((c) => (L.includes(c) ? L.indexOf(c) : G.indexOf(c))), ...right.map((c) => R.indexOf(c))].join('');
  assert.equal(digits, '9780306406157');
  assert.throws(() => ean13Modules('9780306406158'), /check digit/);
});

test('EAN-13 SVG: only digits in the markup', () => {
  const svg = ean13Svg('9780306406157');
  assert.match(svg, /aria-label="ISBN 9780306406157"/);
  assert.match(svg, /ISBN 978-0306406157/);
  assert.equal((svg.match(/<rect /g) || []).length > 20, true);
});
