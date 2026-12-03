// Business: clean and confident. A big tight grotesk title on white, a serif
// italic subtitle, and a signal-yellow block below with a seeded staircase of
// black squares that climbs to the right. Non-fiction, ideas, how-to.

import { fmt } from '../lib/text.mjs';

const INK = '#0e0f10';
const PAPER = '#f8f8f6';

function art({ w, h, trim, rand, accent }) {
  const top = trim.y + trim.h * 0.6;
  const cols = 8;
  const cell = trim.w / cols;
  const rows = Math.ceil((h - top) / cell);
  let grid = '';
  for (let c = 0; c <= cols + 1; c++) grid += `<line x1="${fmt(trim.x + c * cell)}" y1="${fmt(top)}" x2="${fmt(trim.x + c * cell)}" y2="${fmt(h)}"/>`;
  for (let r = 0; r <= rows; r++) grid += `<line x1="0" y1="${fmt(top + r * cell)}" x2="${fmt(w)}" y2="${fmt(top + r * cell)}"/>`;
  let squares = '';
  const bottomRow = Math.floor((trim.y + trim.h - top) / cell) - 1;
  let height = 0;
  const start = 4;
  const gap = cell * 0.08;
  for (let c = start; c < cols; c++) {
    height += c === start || rand() < 0.8 ? 1 : 0;
    for (let k = 0; k < height; k++) {
      const r = bottomRow - k;
      if (r < 0) continue;
      squares += `<rect x="${fmt(trim.x + c * cell + gap)}" y="${fmt(top + r * cell + gap)}" width="${fmt(cell - 2 * gap)}" height="${fmt(cell - 2 * gap)}"/>`;
    }
  }
  const peakC = cols - 1;
  const peakR = bottomRow - height;
  const dot = peakR >= 0 ? `<circle cx="${fmt(trim.x + (peakC + 0.5) * cell)}" cy="${fmt(top + (peakR + 0.5) * cell)}" r="${fmt(cell * 0.3)}" fill="none" stroke="${INK}" stroke-width="${fmt(cell * 0.08)}"/>` : '';
  return `<rect width="${fmt(w)}" height="${fmt(h)}" fill="${PAPER}"/>
<rect x="0" y="${fmt(top)}" width="${fmt(w)}" height="${fmt(h - top)}" fill="${accent}"/>
<g stroke="${INK}" stroke-opacity=".14" stroke-width="${fmt(cell * 0.012)}">${grid}</g>
<g fill="${INK}">${squares}</g>${dot}
<rect x="0" y="${fmt(top - cell * 0.06)}" width="${fmt(w)}" height="${fmt(cell * 0.06)}" fill="${INK}"/>`;
}

export default {
  id: 'business',
  label: 'Non-fiction clean',
  mood: 'White, a tight grotesk title, a signal-yellow block with a rising staircase. Business, ideas, how-to.',
  accent: '#ffc928',
  stage: '#d9dbd6',
  fonts: ['Schibsted+Grotesk:wght@400;500;700;800;900', 'Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400;1,6..72,500'],
  art,
  css: `
.theme-business{color:${INK};font-family:Newsreader,Georgia,"Noto Naskh Arabic","Frank Ruhl Libre","Noto Serif JP",serif}
.theme-business .ground{background:${PAPER}}
.theme-business .panel.spine{background:var(--accent)}
.theme-business .safe.f{padding:6cqw 6.5cqw 5.5cqw}
.theme-business .f-series{font-family:"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.14em;font-size:2.8cqw;margin-bottom:2.2cqh;display:flex;align-items:center;gap:.7em}
.theme-business .f-series::before{content:"";width:1.6em;height:.5em;background:var(--accent);border:1px solid ${INK}}
.theme-business .f-titlebox{--fs:min(calc(150cqw / max(var(--chars),6)),15cqw,10cqh);max-height:47cqh}
.theme-business .f-title{font-family:"Schibsted Grotesk","Helvetica Neue",Arial,"Noto Sans Arabic",sans-serif;font-weight:900;font-size:1em;line-height:.92;letter-spacing:-.035em}
.theme-business .f-subtitle{font-style:italic;font-size:max(.24em,4.4cqw);line-height:1.2;margin-top:.55em;max-width:92%}
.theme-business .f-author{margin-top:auto;font-family:"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:min(5cqw,3.6cqh);line-height:1;max-width:38%}
.theme-business.has-image .f-author{max-width:none;color:#fff}
.theme-business .art-veil{background:linear-gradient(180deg,${PAPER} 0,${PAPER} 52%,rgba(248,248,246,0) 52.2%,rgba(0,0,0,0) 80%,rgba(0,0,0,.5))}
.theme-business .safe.b{padding:.42in .4in .1in}
.theme-business .b-copy{--fs:11.5pt;line-height:1.45}
.theme-business .b-blurb p:first-child{font-family:"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif;font-weight:800;font-size:1.6em;line-height:1.05;letter-spacing:-.02em;margin-bottom:.8em}
.theme-business .b-bio{margin-top:1.3em;padding-top:.9em;border-top:3px solid var(--accent);font-family:"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif;font-size:.8em;color:#45474b}
.theme-business .b-imprint{font-family:"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.12em;font-size:9pt;border-top:3px solid ${INK};padding-top:.4em}
.theme-business .barcode:not(.has-isbn){outline:1px solid rgba(14,15,16,.12)}
.theme-business .spine-in{--fs:min(44cqw,3.3cqh);gap:1.2em;font-family:"Schibsted Grotesk","Helvetica Neue",Arial,sans-serif}
.theme-business .s-title{font-weight:900;letter-spacing:-.02em;font-size:1.1em}
.theme-business .s-author{font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:.62em}
.theme-business .s-imprint{font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.45em}
`,
};
