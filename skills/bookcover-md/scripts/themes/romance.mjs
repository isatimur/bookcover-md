// Romance: a dusk sky from plum to apricot, soft bokeh lights, a low sun behind
// layered hills, a fine gold frame. The title in a flowing copperplate script,
// the author in spaced Roman capitals.

import { fmt } from '../lib/text.mjs';

const PLUM = '#2a1433';

function art({ w, h, trim, rand, accent }) {
  const sunX = trim.x + trim.w * (0.3 + rand() * 0.4);
  const sunY = trim.y + trim.h * 0.8;
  const sunR = Math.min(trim.w, trim.h) * 0.13;
  let bokeh = '';
  for (let i = 0; i < 34; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.75;
    const r = Math.min(w, h) * (0.006 + rand() * rand() * 0.05);
    const gold = rand() < 0.35;
    bokeh += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r)}" fill="${gold ? accent : '#fff'}" opacity="${fmt(0.05 + rand() * 0.16)}"/>`;
  }
  const hill = (base, amp, color, phase) => {
    let d = `M0 ${fmt(h)} L0 ${fmt(base)}`;
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const x = (w * i) / steps;
      const cx = x - w / steps / 2;
      d += ` Q${fmt(cx)} ${fmt(base - amp * Math.sin(i * 1.3 + phase))} ${fmt(x)} ${fmt(base + amp * 0.25 * Math.cos(i + phase))}`;
    }
    return `<path d="${d} L${fmt(w)} ${fmt(h)} Z" fill="${color}"/>`;
  };
  const f = Math.min(trim.w, trim.h) * 0.045;
  const frame = (inset) => `<rect x="${fmt(trim.x + inset)}" y="${fmt(trim.y + inset)}" width="${fmt(trim.w - 2 * inset)}" height="${fmt(trim.h - 2 * inset)}"/>`;
  return `<defs>
<linearGradient id="rom-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f0f2b"/><stop offset=".34" stop-color="#4e1f4c"/><stop offset=".6" stop-color="#a9436d"/><stop offset=".8" stop-color="#ec8f76"/><stop offset="1" stop-color="#ffcf9e"/></linearGradient>
<radialGradient id="rom-sun"><stop offset="0" stop-color="#fff4d8"/><stop offset=".35" stop-color="#ffd59a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb08a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${fmt(w)}" height="${fmt(h)}" fill="url(#rom-sky)"/>
<circle cx="${fmt(sunX)}" cy="${fmt(sunY)}" r="${fmt(sunR * 3.2)}" fill="url(#rom-sun)"/>
<circle cx="${fmt(sunX)}" cy="${fmt(sunY)}" r="${fmt(sunR)}" fill="#fff1d6" opacity=".92"/>
${bokeh}
${hill(trim.y + trim.h * 0.83, trim.h * 0.04, '#7a3159', rand() * 6)}
${hill(trim.y + trim.h * 0.88, trim.h * 0.035, '#4a1d45', rand() * 6)}
${hill(trim.y + trim.h * 0.93, trim.h * 0.03, PLUM, rand() * 6)}
<g fill="none" stroke="${accent}" stroke-opacity=".75">
<g stroke-width="${fmt(f * 0.05)}">${frame(f)}</g><g stroke-width="${fmt(f * 0.025)}">${frame(f * 1.28)}</g>
</g>`;
}

export default {
  id: 'romance',
  label: 'Romance script',
  mood: 'Dusk sky, bokeh lights, gold frame, copperplate script title. Warm, swoony, giftable.',
  accent: '#f0c98d',
  stage: '#e7c9cf',
  fonts: ['Pinyon+Script', 'Marcellus', 'Lora:ital,wght@0,400;0,500;1,400'],
  art,
  css: `
.theme-romance{color:#fbeff2;font-family:Lora,Georgia,"Noto Naskh Arabic","Frank Ruhl Libre","Noto Serif JP",serif}
.theme-romance .ground{background:radial-gradient(90% 60% at 50% 30%,#4a2148,${PLUM} 75%)}
.theme-romance .panel.spine{background:linear-gradient(180deg,#3b1a40,${PLUM} 60%,#1e0e25)}
.theme-romance .safe.f{padding:11cqw 11cqw 9cqw;align-items:center;text-align:center}
.theme-romance .f-series{font-family:Marcellus,Georgia,serif;text-transform:uppercase;letter-spacing:.3em;font-size:2.6cqw;color:var(--accent)}
.theme-romance .f-titlebox{--fs:min(15cqw,9.6cqh);margin-top:6cqh;max-height:44cqh;width:100%}
.theme-romance .f-title{font-family:"Pinyon Script","Snell Roundhand","Apple Chancery","Reem Kufi","Noto Naskh Arabic",cursive;font-weight:400;font-size:1em;line-height:1.08;color:var(--accent);text-shadow:0 .03em .12em rgba(40,8,40,.45)}
.theme-romance .f-title::after{content:"";display:block;width:36%;height:1px;margin:.32em auto 0;background:linear-gradient(90deg,transparent,var(--accent),transparent)}
.theme-romance .f-subtitle{font-style:italic;font-size:.22em;margin-top:.5em;line-height:1.3;color:#fde9ee}
.theme-romance .f-author{margin-top:auto;font-family:Marcellus,Georgia,"Noto Naskh Arabic",serif;text-transform:uppercase;letter-spacing:.32em;font-size:min(4.2cqw,3cqh);color:#fff;padding-inline-start:.32em}
.theme-romance .art-veil{background:linear-gradient(180deg,rgba(42,20,51,.55),rgba(42,20,51,.1) 45%,rgba(42,20,51,.8))}
.theme-romance .safe.b{padding:.5in .45in .1in;text-align:center;align-items:center}
.theme-romance .b-copy{--fs:11.5pt;line-height:1.5;color:#f6e6ea;width:100%}
.theme-romance .b-blurb p:first-child{font-style:italic;font-size:1.3em;line-height:1.3;color:var(--accent);margin-bottom:1em}
.theme-romance .b-blurb p:first-child::before{content:"";display:block;width:3em;height:1px;margin:0 auto 1em;background:var(--accent)}
.theme-romance .b-bio{margin-top:1.4em;font-size:.86em;color:#d9bfc8;font-style:italic}
.theme-romance .b-foot{width:100%}
.theme-romance .b-imprint{font-family:Marcellus,Georgia,serif;text-transform:uppercase;letter-spacing:.28em;font-size:9pt;color:var(--accent)}
.theme-romance .spine-in{--fs:min(42cqw,3.2cqh);gap:1.4em}
.theme-romance .s-title{font-family:"Pinyon Script","Snell Roundhand",cursive;font-size:1.45em;color:var(--accent)}
.theme-romance .s-author{font-family:Marcellus,Georgia,serif;text-transform:uppercase;letter-spacing:.22em;font-size:.62em}
.theme-romance .s-imprint{font-family:Marcellus,Georgia,serif;text-transform:uppercase;letter-spacing:.2em;font-size:.45em;color:var(--accent)}
`,
};
