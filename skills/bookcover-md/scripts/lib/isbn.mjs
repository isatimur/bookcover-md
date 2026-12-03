// ISBN checks and an EAN-13 barcode drawn as SVG.
//
// An ISBN-13 is an EAN-13 number. The encoding follows the EAN/UPC symbology in
// GS1 General Specifications section 5.2 (also ISO/IEC 15420): a start guard 101,
// six left digits in L or G code chosen by the first digit's parity pattern, a
// centre guard 01010, six right digits in R code, an end guard 101. 95 modules,
// with quiet zones of 11 modules on the left and 7 on the right.
// The check digit weights the first 12 digits 1, 3, 1, 3 ... and rounds up to 10.

export const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
export const R = L.map((code) => [...code].map((b) => (b === '1' ? '0' : '1')).join(''));
export const G = R.map((code) => [...code].reverse().join(''));
export const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** Check digit for the first 12 digits of an EAN-13. */
export function ean13CheckDigit(twelve) {
  if (!/^\d{12}$/.test(twelve)) throw new Error('need exactly 12 digits');
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(twelve[i]) * (i % 2 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

/** ISBN-10 check: weights 10..1, sum divisible by 11; X means 10. */
function isbn10Valid(ten) {
  if (!/^\d{9}[\dX]$/.test(ten)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += (ten[i] === 'X' ? 10 : Number(ten[i])) * (10 - i);
  return sum % 11 === 0;
}

/**
 * Normalise an ISBN-10 or ISBN-13 (hyphens and spaces allowed) to 13 digits.
 * Returns { ok: true, isbn13 } or { ok: false, reason } with a fix in the reason.
 */
export function normalizeIsbn(input) {
  const raw = String(input ?? '').toUpperCase().replace(/^ISBN(-1[03])?:?\s*/, '').replace(/[\s-]/g, '');
  if (/^\d{9}[\dX]$/.test(raw)) {
    if (!isbn10Valid(raw)) return { ok: false, reason: 'the ISBN-10 check digit is wrong; copy the number again from your ISBN agency' };
    const twelve = '978' + raw.slice(0, 9);
    return { ok: true, isbn13: twelve + ean13CheckDigit(twelve) };
  }
  if (!/^\d{13}$/.test(raw)) return { ok: false, reason: 'an ISBN has 10 or 13 digits, for example 978-0-306-40615-7' };
  if (!/^97[89]/.test(raw)) return { ok: false, reason: 'an ISBN-13 starts with 978 or 979' };
  const check = ean13CheckDigit(raw.slice(0, 12));
  if (check !== Number(raw[12])) return { ok: false, reason: `the check digit is ${raw[12]} but should be ${check}; check the number for a typo` };
  return { ok: true, isbn13: raw };
}

/** Hyphen-free 978 prefix display: 978-0-306-40615-7 needs range tables, so group as 978-0306406157. */
export function displayIsbn(isbn13) {
  return `${isbn13.slice(0, 3)}-${isbn13.slice(3)}`;
}

/** The 95-module bit string for a valid 13-digit EAN. */
export function ean13Modules(digits) {
  if (!/^\d{13}$/.test(digits)) throw new Error('need exactly 13 digits');
  if (ean13CheckDigit(digits.slice(0, 12)) !== Number(digits[12])) throw new Error('bad check digit');
  const parity = PARITY[Number(digits[0])];
  let bits = '101';
  for (let i = 1; i <= 6; i++) bits += (parity[i - 1] === 'L' ? L : G)[Number(digits[i])];
  bits += '01010';
  for (let i = 7; i <= 12; i++) bits += R[Number(digits[i])];
  return bits + '101';
}

/**
 * An EAN-13 barcode as SVG, sized to fill a box of w x h inches (white background,
 * quiet zones, "ISBN" line above, digits below). Only digits reach the markup.
 */
export function ean13Svg(isbn13, { w = 2, h = 1.2 } = {}) {
  const bits = ean13Modules(isbn13);
  const quietL = 11;
  const quietR = 7;
  const total = quietL + 95 + quietR;
  const vbW = total;
  const vbH = Math.round((total * h) / w);
  const top = 16;
  const barH = vbH - top - 14;
  const guards = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
  let rects = '';
  for (let i = 0; i < 95; i++) {
    if (bits[i] !== '1') continue;
    let run = 1;
    while (i + run < 95 && bits[i + run] === '1' && guards.has(i) === guards.has(i + run)) run++;
    const tall = guards.has(i) ? 6 : 0;
    rects += `<rect x="${quietL + i}" y="${top}" width="${run}" height="${barH + tall}"/>`;
    i += run - 1;
  }
  const d = isbn13;
  const txt = (x, s, anchor = 'middle') => `<text x="${x}" y="${vbH - 2}" text-anchor="${anchor}">${s}</text>`;
  return `<svg class="ean13" viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="ISBN ${d}" xmlns="http://www.w3.org/2000/svg">
<rect width="${vbW}" height="${vbH}" fill="#fff"/>
<text x="${vbW / 2}" y="11" text-anchor="middle" font-size="9" letter-spacing="0.6">ISBN ${displayIsbn(d)}</text>
<g fill="#000">${rects}</g>
<g font-size="10.5">${txt(quietL - 2, d[0], 'end')}${txt(quietL + 3 + 21, d.slice(1, 7))}${txt(quietL + 50 + 21, d.slice(7))}</g>
</svg>`;
}
