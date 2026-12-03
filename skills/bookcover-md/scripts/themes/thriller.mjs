// Thriller: black, grain and one red blade. Shattered-glass lines from a seeded
// impact point, the author big and spaced at the top, the title stacked in
// Anton capitals, one word per line, as wide as the cover allows.

import { fmt } from '../lib/text.mjs';

const BLACK = '#0b0b0d';

function art({ w, h, trim, rand, accent }) {
  const ix = trim.x + trim.w * (0.58 + rand() * 0.25);
  const iy = trim.y + trim.h * (0.3 + rand() * 0.14);
  const reach = Math.max(w, h) * 1.2;
  let cracks = '';
  const n = 15;
  const angles = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + rand() * 0.3);
  for (const a of angles) {
    let x = ix;
    let y = iy;
    let d = `M${fmt(x)} ${fmt(y)}`;
    const segs = 6;
    for (let s = 1; s <= segs; s++) {
      const len = (reach / segs) * (0.6 + rand() * 0.8) * (s === 1 ? 0.3 : 1);
      const aa = a + (rand() - 0.5) * 0.25;
      x += Math.cos(aa) * len;
      y += Math.sin(aa) * len;
      d += ` L${fmt(x)} ${fmt(y)}`;
    }
    cracks += `<path d="${d}"/>`;
  }
  for (const ring of [0.06, 0.13, 0.24]) {
    const pts = angles.map((a) => {
      const rr = Math.min(w, h) * ring * (0.8 + rand() * 0.4);
      return `${fmt(ix + Math.cos(a) * rr)},${fmt(iy + Math.sin(a) * rr)}`;
    });
    cracks += `<polygon points="${pts.join(' ')}"/>`;
  }
  const tilt = h * (0.1 + rand() * 0.06);
  const y0 = trim.y + trim.h * 0.5;
  const band = trim.h * 0.07;
  const blade = `<polygon points="0,${fmt(y0 + tilt)} ${fmt(w)},${fmt(y0 - tilt)} ${fmt(w)},${fmt(y0 - tilt + band)} 0,${fmt(y0 + tilt + band * 0.35)}" fill="${accent}"/>`;
  return `<defs>
<radialGradient id="thr-glow" cx="${fmt(ix / w)}" cy="${fmt(iy / h)}" r=".9"><stop offset="0" stop-color="#3a3a42"/><stop offset=".45" stop-color="#16161a"/><stop offset="1" stop-color="${BLACK}"/></radialGradient>
<filter id="thr-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${fmt(180 / Math.max(w, h))}" numOctaves="2" seed="${Math.floor(rand() * 999)}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>
</defs>
<rect width="${fmt(w)}" height="${fmt(h)}" fill="url(#thr-glow)"/>
<g fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="${fmt(Math.min(w, h) * 0.0018)}" stroke-linejoin="bevel">${cracks}</g>
${blade}
<rect width="${fmt(w)}" height="${fmt(h)}" filter="url(#thr-grain)" opacity=".16"/>`;
}

export default {
  id: 'thriller',
  label: 'Thriller bold',
  mood: 'Black, grain, one red blade and shattered glass. Big author, stacked condensed capitals. Airport-shelf loud.',
  accent: '#e3162b',
  stage: '#2a2a2e',
  fonts: ['Anton', 'Barlow+Condensed:wght@500;600;700', 'Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400'],
  art,
  css: `
.theme-thriller{color:#f4f4f2;font-family:"Source Serif 4",Georgia,"Noto Naskh Arabic","Frank Ruhl Libre","Noto Serif JP",serif}
.theme-thriller .ground{background:radial-gradient(120% 80% at 30% 40%,#1b1b20,${BLACK} 70%)}
.theme-thriller .panel.spine{background:${BLACK}}
.theme-thriller .safe.f{padding:5.5cqw 6.5cqw 6cqw}
.theme-thriller .f-author{order:-2;font-family:"Barlow Condensed","Arial Narrow","Noto Sans Arabic",sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.2em;font-size:min(7.4cqw,5.2cqh);line-height:1;text-align:center}
.theme-thriller .f-series{order:-1;margin-top:1.6cqh;font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.32em;font-size:2.8cqw;color:var(--accent);text-align:center}
.theme-thriller .f-titlebox{--fs:min(calc(168cqw / var(--chars)),24cqw,15cqh);margin-top:auto;max-height:52cqh;display:flex;flex-direction:column;justify-content:flex-end}
.theme-thriller .f-title{font-family:Anton,Impact,"Arial Narrow","Reem Kufi","Noto Naskh Arabic",sans-serif;font-weight:400;text-transform:uppercase;font-size:1em;line-height:.9;letter-spacing:.005em}
.theme-thriller .f-title .w{display:block}
.theme-thriller .f-subtitle{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.16em;font-size:max(.12em,2.6cqw);margin-top:.9em;color:#d8d8d4;border-top:2px solid var(--accent);padding-top:.7em}
.theme-thriller .art-veil{background:linear-gradient(180deg,rgba(0,0,0,.55),rgba(0,0,0,.05) 35%,rgba(0,0,0,.25) 55%,rgba(0,0,0,.85))}
.theme-thriller .safe.b{padding:.42in .4in .1in}
.theme-thriller .b-copy{--fs:11.5pt;line-height:1.45;color:#e2e2de}
.theme-thriller .b-blurb p:first-child{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:700;text-transform:uppercase;font-size:1.75em;line-height:1.02;letter-spacing:.01em;color:#fff;margin-bottom:.8em}
.theme-thriller .b-blurb p:first-child::first-line{color:var(--accent)}
.theme-thriller .b-bio{margin-top:1.3em;font-size:.86em;color:#a9a9a4;border-left:3px solid var(--accent);padding-inline-start:.9em}
.theme-thriller .b-imprint{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.3em;font-size:9pt;color:#cfcfca}
.theme-thriller .spine-in{--fs:min(40cqw,3.3cqh);gap:1.2em}
.theme-thriller .s-author{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.18em;color:var(--accent);font-size:.82em}
.theme-thriller .s-title{font-family:Anton,Impact,"Arial Narrow",sans-serif;text-transform:uppercase;font-size:1.15em;letter-spacing:.03em}
.theme-thriller .s-imprint{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.2em;font-size:.5em;color:#bdbdb8}
`,
};
