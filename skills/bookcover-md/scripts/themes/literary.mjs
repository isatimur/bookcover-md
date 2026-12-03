// Literary: a letterpress print. A hatched cobalt sun over a field of fine wave
// lines, a large italic Garamond title, the author in spaced small capitals.
// Sea-glass paper, ink green type, one cobalt ink.

import { fmt } from '../lib/text.mjs';

const PAPER = '#dde3de';
const INK = '#16221e';

function art({ w, h, trim, rand, accent }) {
  const cx = trim.x + trim.w * (0.5 + (rand() - 0.5) * 0.12);
  const r = Math.min(trim.w * 0.3, trim.h * 0.2);
  const cy = trim.y + trim.h * 0.1 + r * 1.15;
  const horizon = cy + r * (0.3 + rand() * 0.2);
  const step = r / 26;
  let hatch = '';
  for (let y = cy - r; y <= cy + r; y += step) hatch += `<line x1="${fmt(cx - r)}" y1="${fmt(y)}" x2="${fmt(cx + r)}" y2="${fmt(y)}"/>`;
  let waves = '';
  const bandEnd = horizon + trim.h * 0.17;
  const rows = 22;
  for (let i = 0; i < rows; i++) {
    const y = horizon + ((bandEnd - horizon) * i) / rows;
    const amp = 0.6 + (i / rows) * 2.2;
    const len = 14 + rand() * 10;
    let d = `M${fmt(-5)} ${fmt(y)}`;
    for (let x = -5; x < w + len; x += len) d += ` q${fmt(len / 4)} ${fmt(-amp)} ${fmt(len / 2)} 0 t${fmt(len / 2)} 0`;
    waves += `<path d="${d}" opacity="${fmt(0.35 + (i / rows) * 0.55)}"/>`;
  }
  const birds = Array.from({ length: 3 }, (_, i) => {
    const bx = trim.x + trim.w * (0.16 + rand() * 0.2) + i * trim.w * 0.06;
    const by = trim.y + trim.h * (0.12 + rand() * 0.08) + i * 4;
    const s = 3 + rand() * 2;
    return `<path d="M${fmt(bx - s)} ${fmt(by)} q${fmt(s / 2)} ${fmt(-s / 2)} ${fmt(s)} 0 q${fmt(s / 2)} ${fmt(-s / 2)} ${fmt(s)} 0"/>`;
  }).join('');
  return `<defs><clipPath id="lit-sun"><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}"/></clipPath><clipPath id="lit-sky"><rect x="0" y="0" width="${fmt(w)}" height="${fmt(horizon)}"/></clipPath></defs>
<rect width="${fmt(w)}" height="${fmt(h)}" fill="${PAPER}"/>
<g clip-path="url(#lit-sky)"><g clip-path="url(#lit-sun)" stroke="${accent}" stroke-width="${fmt(step * 0.42)}">${hatch}</g>
<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="none" stroke="${accent}" stroke-width="${fmt(step * 0.5)}"/></g>
<line x1="0" y1="${fmt(horizon)}" x2="${fmt(w)}" y2="${fmt(horizon)}" stroke="${INK}" stroke-width="${fmt(step * 0.5)}"/>
<g fill="none" stroke="${accent}" stroke-width="${fmt(step * 0.38)}" stroke-linecap="round">${waves}</g>
<g fill="none" stroke="${INK}" stroke-width="${fmt(step * 0.4)}" stroke-linecap="round">${birds}</g>`;
}

export default {
  id: 'literary',
  label: 'Literary serif',
  mood: 'Letterpress print: hatched sun, fine wave lines, italic Garamond title. Quiet, literary, prize-shelf.',
  accent: '#23409a',
  stage: '#c6cfc9',
  fonts: ['Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500', 'EB+Garamond:ital,wght@0,400;0,500;1,400'],
  art,
  css: `
.theme-literary{color:${INK};font-family:"EB Garamond","Iowan Old Style",Georgia,"Noto Naskh Arabic","Frank Ruhl Libre","Noto Serif JP",serif}
.theme-literary .ground{background:${PAPER}}
.theme-literary .panel.spine{background:var(--accent)}
.theme-literary .safe.f{padding:5cqw 7cqw 5cqw;align-items:center;text-align:center}
.theme-literary .f-series{font-variant-caps:all-small-caps;letter-spacing:.2em;font-size:3.4cqw;color:var(--accent);margin-bottom:auto}
.theme-literary .f-titlebox{--fs:min(13cqw,8.4cqh);margin-top:auto;max-height:34cqh;width:100%;display:flex;flex-direction:column;justify-content:flex-end}
.theme-literary .f-title{font-family:"Cormorant Garamond","EB Garamond",Georgia,"Noto Naskh Arabic",serif;font-style:italic;font-weight:500;font-size:1em;line-height:.98;letter-spacing:-.01em}
.theme-literary .f-subtitle{font-size:.3em;margin-top:.7em;line-height:1.25;letter-spacing:.01em}
.theme-literary .f-author{margin-top:5cqh;font-size:4.2cqw;font-variant-caps:all-small-caps;letter-spacing:.24em;font-weight:500}
.theme-literary .f-author::before{content:"";display:block;width:2.4em;height:1px;background:currentColor;margin:0 auto 1.1em;opacity:.7}
.theme-literary.has-image .f-title,.theme-literary.has-image .f-author,.theme-literary.has-image .f-series,.theme-literary.has-image .f-subtitle{color:#fff}
.theme-literary .art-veil{background:linear-gradient(180deg,rgba(10,20,30,.1) 30%,rgba(10,20,30,.72))}
.theme-literary .safe.b{padding:.45in .42in .1in}
.theme-literary .b-copy{--fs:12pt;line-height:1.42}
.theme-literary .b-blurb p:first-child{font-family:"Cormorant Garamond","EB Garamond",Georgia,serif;font-style:italic;font-size:1.5em;line-height:1.15;margin-bottom:.9em}
.theme-literary .b-bio{margin-top:1.4em;padding-top:1em;border-top:1px solid var(--accent);font-size:.86em;max-width:88%}
.theme-literary .b-imprint{font-variant-caps:all-small-caps;letter-spacing:.2em;font-size:10pt;display:flex;align-items:center;gap:.6em}
.theme-literary .b-imprint::before{content:"";width:1.4em;height:1.4em;border-radius:50%;background:repeating-linear-gradient(0deg,var(--accent) 0 1px,transparent 1px 3px);border:1px solid var(--accent)}
.theme-literary .barcode:not(.has-isbn){border:1px solid rgba(22,34,30,.15)}
.theme-literary .spine-in{--fs:min(40cqw,3.2cqh);color:#eef0ea}
.theme-literary .s-title{font-family:"Cormorant Garamond","EB Garamond",Georgia,"Noto Naskh Arabic",serif;font-style:italic;font-weight:500;font-size:1.25em}
.theme-literary .s-author,.theme-literary .s-imprint{font-variant-caps:all-small-caps;letter-spacing:.18em;font-size:.78em}
.theme-literary .s-imprint{font-size:.6em;opacity:.85}
`,
};
