// Picture book: a bright day. Sky, a beaming sun, puffy clouds, three rolling
// hills with lollipop trees and confetti. The title bounces, letter by letter,
// in five crayon colours with a fat white outline. Made for kids' books and
// colouring books, square or tall.

import { fmt } from '../lib/text.mjs';

const NAVY = '#1d2b64';
const CRAYONS = ['#ff4f6d', '#ff9f1c', '#1fb37e', '#2f7dff', '#9b5cff'];

function art({ w, h, trim, rand }) {
  const u = Math.min(trim.w, trim.h) / 100;
  const sunX = trim.x + trim.w * (rand() < 0.5 ? 0.16 : 0.84);
  const sunY = trim.y + trim.h * 0.56;
  let rays = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rays += `<line x1="${fmt(sunX + Math.cos(a) * u * 10)}" y1="${fmt(sunY + Math.sin(a) * u * 10)}" x2="${fmt(sunX + Math.cos(a) * u * 15)}" y2="${fmt(sunY + Math.sin(a) * u * 15)}"/>`;
  }
  const cloud = (cx, cy, s) =>
    `<g fill="#fff"><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(s)}"/><circle cx="${fmt(cx + s * 1.1)}" cy="${fmt(cy + s * 0.25)}" r="${fmt(s * 0.8)}"/><circle cx="${fmt(cx - s * 1.05)}" cy="${fmt(cy + s * 0.3)}" r="${fmt(s * 0.7)}"/><rect x="${fmt(cx - s * 1.7)}" y="${fmt(cy + s * 0.3)}" width="${fmt(s * 3.6)}" height="${fmt(s * 0.7)}" rx="${fmt(s * 0.35)}"/></g>`;
  const hill = (cx, top, rx, color) => `<ellipse cx="${fmt(cx)}" cy="${fmt(top + rx * 0.9)}" rx="${fmt(rx)}" ry="${fmt(rx * 0.9)}" fill="${color}"/>`;
  const base = trim.y + trim.h * 0.72;
  const tree = (x, y, s, c) => `<rect x="${fmt(x - s * 0.12)}" y="${fmt(y)}" width="${fmt(s * 0.24)}" height="${fmt(s * 1.4)}" rx="${fmt(s * 0.1)}" fill="#8a5a3b"/><circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(s)}" fill="${c}"/><circle cx="${fmt(x - s * 0.3)}" cy="${fmt(y - s * 0.3)}" r="${fmt(s * 0.28)}" fill="#fff" opacity=".35"/>`;
  let confetti = '';
  for (let i = 0; i < 40; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.62;
    const c = CRAYONS[Math.floor(rand() * CRAYONS.length)];
    confetti += rand() < 0.5
      ? `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(u * (0.5 + rand() * 0.8))}" fill="${c}"/>`
      : `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(u * 2.2)}" height="${fmt(u * 0.8)}" rx="${fmt(u * 0.4)}" fill="${c}" transform="rotate(${fmt(rand() * 180)} ${fmt(x)} ${fmt(y)})"/>`;
  }
  return `<defs><linearGradient id="pb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fc4ff"/><stop offset=".7" stop-color="#bdeeff"/></linearGradient></defs>
<rect width="${fmt(w)}" height="${fmt(h)}" fill="url(#pb-sky)"/>
${confetti}
<g stroke="#ffb000" stroke-width="${fmt(u * 1.6)}" stroke-linecap="round">${rays}</g>
<circle cx="${fmt(sunX)}" cy="${fmt(sunY)}" r="${fmt(u * 8)}" fill="#ffd23f" stroke="#ff9f1c" stroke-width="${fmt(u * 0.8)}"/>
${cloud(trim.x + trim.w * (0.2 + rand() * 0.15), trim.y + trim.h * 0.5, u * 5)}
${cloud(trim.x + trim.w * (0.62 + rand() * 0.15), trim.y + trim.h * 0.44, u * 4)}
${hill(trim.x + trim.w * 0.15, base - trim.h * 0.02, trim.w * 0.55, '#7fd35b')}
${hill(trim.x + trim.w * 0.9, base, trim.w * 0.6, '#3fb65a')}
${tree(trim.x + trim.w * 0.24, base + trim.h * 0.02, u * 4.5, '#2a9d5c')}
${tree(trim.x + trim.w * 0.78, base + trim.h * 0.05, u * 3.6, '#ff7a59')}
${hill(trim.x + trim.w * 0.45, base + trim.h * 0.12, trim.w * 0.85, '#25a05b')}`;
}

/** Colour each letter in turn; fall back to whole words for joined scripts. */
function titleHtml(doc, { esc, graphemes, splittable }) {
  const words = String(doc.title).trim().split(/\s+/);
  if (!splittable(doc.title)) return words.map((w, i) => `<span class="w c${i % 5}">${esc(w)}</span>`).join(' ');
  let n = 0;
  return words
    .map((w) => `<span class="w">${graphemes(w).map((g) => `<span class="l c${n % 5}${n++ % 2 ? ' up' : ''}">${esc(g)}</span>`).join('')}</span>`)
    .join(' ');
}

export default {
  id: 'picture-book',
  label: "Kids' picture book",
  mood: 'Sunny sky, rolling hills, confetti, a bouncy title in five crayon colours. For picture books and colouring books.',
  accent: '#ff4f6d',
  stage: '#ffe27a',
  fonts: ['Baloo+2:wght@500;600;700;800'],
  art,
  titleHtml,
  css: `
.theme-picture-book{color:${NAVY};font-family:"Baloo 2","Chalkboard SE","Comic Sans MS","Noto Naskh Arabic","Noto Sans JP",sans-serif}
.theme-picture-book .ground{background:radial-gradient(ellipse 34% 16% at 18% 100%,#7fd35b 98%,transparent 100%),radial-gradient(ellipse 40% 19% at 46% 104%,#3fb65a 98%,transparent 100%),radial-gradient(circle at 1.2% 1.2%,rgba(255,255,255,.55) .045in,transparent .05in) 0 0/.36in .36in,#6cc8ff}
.theme-picture-book .panel.spine{background:var(--accent)}
.theme-picture-book .safe.f{padding:4cqw 5cqw 5cqw;align-items:center;text-align:center}
.theme-picture-book .f-series{font-weight:700;font-size:min(3.6cqw,2.8cqh);background:#fff;border-radius:99px;padding:.15em .9em .05em;margin-bottom:1.5cqh;box-shadow:0 .12em 0 rgba(29,43,100,.2)}
.theme-picture-book .f-titlebox{--fs:min(14.5cqw,10.5cqh);max-height:44cqh;width:100%;display:flex;flex-direction:column;align-items:center}
.theme-picture-book .f-title{font-weight:800;font-size:1em;line-height:1.02;letter-spacing:.01em;-webkit-text-stroke:.16em #fff;paint-order:stroke fill;text-shadow:0 .07em 0 rgba(29,43,100,.35)}
.theme-picture-book .f-title .l{display:inline-block;transform:rotate(-4deg) translateY(.02em)}
.theme-picture-book .f-title .l.up{transform:rotate(4deg) translateY(-.04em)}
.theme-picture-book .f-title .c0{color:#ff4f6d}
.theme-picture-book .f-title .c1{color:#ff9f1c}
.theme-picture-book .f-title .c2{color:#1fb37e}
.theme-picture-book .f-title .c3{color:#2f7dff}
.theme-picture-book .f-title .c4{color:#9b5cff}
.theme-picture-book .f-subtitle{display:block;width:fit-content;font-weight:700;font-size:max(.2em,3.4cqw);line-height:1.1;margin-top:.45em;color:#fff;background:${NAVY};padding:.28em .9em .18em;border-radius:.4em;transform:rotate(-2deg)}
.theme-picture-book .f-author{margin-top:auto;font-weight:700;font-size:min(4.4cqw,3.4cqh);color:${NAVY};background:#ffd23f;border:.18em solid #fff;padding:.2em 1em .05em;border-radius:99px;box-shadow:0 .15em 0 rgba(29,43,100,.25)}
.theme-picture-book .art-veil{background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,0) 40%)}
.theme-picture-book .safe.b{padding:.4in .4in .1in}
.theme-picture-book .b-copy{--fs:12.5pt;line-height:1.35;background:#fff;border-radius:.22in;padding:.26in .3in;box-shadow:0 .06in 0 rgba(29,43,100,.18);flex:0 1 auto;max-height:100%}
.theme-picture-book .b-blurb p:first-child{font-weight:800;font-size:1.35em;line-height:1.1;color:var(--accent)}
.theme-picture-book .b-bio{margin-top:1em;padding-top:.8em;border-top:.1em dashed #9fb3e6;font-size:.82em;font-weight:500}
.theme-picture-book .b-imprint{font-weight:700;font-size:10pt;background:${NAVY};color:#fff;border-radius:99px;padding:.25em 1em .1em}
.theme-picture-book .barcode{border-radius:.06in}
.theme-picture-book .spine-in{--fs:min(46cqw,3.4cqh);color:#fff;gap:1.2em}
.theme-picture-book .s-title{font-weight:800;font-size:1.1em}
.theme-picture-book .s-author{font-weight:600;font-size:.7em}
.theme-picture-book .s-imprint{font-weight:600;font-size:.55em}
`,
};
