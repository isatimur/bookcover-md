// Render a book to self-contained HTML: the full print wrap (back | spine | front),
// the ebook front (1600 x 2560 px), a 3D mockup, and a side-by-side theme preview.
//
// Units: the wrap is laid out in inches from specs.mjs. Type inside each panel is
// sized in container units (cqw/cqh of the trim box), so the same theme scales
// from a 5 x 8 in paperback to a 1600 px ebook cover. A small inline script shrinks
// any [data-fitbox] box until its text fits, and sets data-fit on <html> for checks.

import { esc, langDir, textDir, paragraphs, graphemes, splittable, hash, rng, scriptsIn, fmt } from './text.mjs';
import { geometry, spineFormula, TRIMS, EBOOK, SPINE_TEXT_CLEARANCE } from './specs.mjs';
import { normalizeIsbn, ean13Svg } from './isbn.mjs';
import { imageOk } from './validate.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#2a2b2e;color:#e9e9e6;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
.cover{position:relative;overflow:hidden;flex:none}
.cover .ground{position:absolute;inset:0}
.panel{position:absolute;overflow:hidden}
.art{position:absolute;inset:0;overflow:hidden}
.art>svg,.art-img{position:absolute;inset:0;width:100%;height:100%;display:block}
.art-img{object-fit:cover}
.art-veil{position:absolute;inset:0}
.trimbox{position:absolute;container-type:size}
.safe{position:absolute;display:flex;flex-direction:column;min-width:0;min-height:0}
.safe p,.safe h1{overflow-wrap:break-word}
[data-fitbox]{font-size:calc(var(--fit,1) * var(--fs,4cqw));overflow:hidden;min-height:0;min-width:0}
.f-title .w{white-space:nowrap}
.b-copy p+p{margin-top:.75em}
.cover[dir="rtl"] *{font-style:normal!important;letter-spacing:0!important}
.b-copy{flex:1 1 auto}
.b-foot{flex:none;margin-top:auto;height:1.5in;display:flex;align-items:flex-end;justify-content:flex-start}
.barcode{position:absolute;background:#fff;display:grid;place-items:center}
.barcode .ean13{width:100%;height:100%}
.barcode .ean13 text{font-family:"OCR B","OCR-B",ui-monospace,"SF Mono",Menlo,monospace;fill:#000}
.spine-in{position:absolute;writing-mode:vertical-rl;display:flex;align-items:center;justify-content:center;gap:.9em;white-space:nowrap;text-align:center}
.spine-in>*{flex:none;line-height:1.12}
.guides{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}
html.show-guides .guides{display:block}
.guides text{font-family:ui-monospace,"SF Mono",Menlo,monospace}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;padding:10px 20px;background:#17181a;border-bottom:1px solid #3a3b3f}
.bar b{font-weight:600}
.bar span{color:#a9aaa6}
.bar button{font:inherit;color:#17181a;background:#f2f1ec;border:0;border-radius:4px;padding:5px 12px;cursor:pointer}
.bar button[aria-pressed="true"]{background:#ffd60a}
.bar button:focus-visible{outline:2px solid #ffd60a;outline-offset:2px}
.stage{padding:28px 20px 48px;display:flex;justify-content:center}
.stage>.cover{box-shadow:0 2px 4px rgba(0,0,0,.25),0 24px 60px rgba(0,0,0,.45)}
@media print{
  html,body{width:var(--page-w);height:var(--page-h);background:none}
  .bar{display:none}
  .stage{padding:0;display:block;zoom:1!important}
  .stage>.cover{box-shadow:none}
}`;

// Shrink every [data-fitbox] box in small steps until its content fits. Runs again
// after web fonts load and before printing. Sets data-fit and data-scale on <html>.
// Height is measured from the layout boxes of the children, not scrollHeight, so
// tight display leading (glyphs taller than the line) does not count as overflow.
const FIT_SCRIPT = `function fitAll(){var bad=0,min=1;document.querySelectorAll('[data-fitbox]').forEach(function(b){var s=1;b.style.setProperty('--fit','1');function over(){var cs=getComputedStyle(b),f=parseFloat,room=b.clientHeight-f(cs.paddingTop)-f(cs.paddingBottom),lo=1e9,hi=-1e9;for(var i=0;i<b.children.length;i++){var c=b.children[i],m=getComputedStyle(c);lo=Math.min(lo,c.offsetTop-f(m.marginTop));hi=Math.max(hi,c.offsetTop+c.offsetHeight+f(m.marginBottom));}return (b.children.length&&(hi-lo)>room+1)||b.scrollWidth>b.clientWidth+Math.max(2,0.08*f(cs.fontSize));}while(over()&&s>0.4){s=Math.round((s-0.025)*1000)/1000;b.style.setProperty('--fit',String(s));}b.setAttribute('data-scale',String(s));if(s<min)min=s;if(over())bad++;});var h=document.documentElement;h.setAttribute('data-fit',bad?'overflow':'ok');h.setAttribute('data-scale',String(min));}
fitAll();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitAll);addEventListener('load',fitAll);addEventListener('beforeprint',fitAll);`;

const SCREEN_SCRIPT = `(function(){var h=document.documentElement,b=document.getElementById('guides-toggle');function set(on){h.classList.toggle('show-guides',on);if(b)b.setAttribute('aria-pressed',String(on));}
if(b)b.addEventListener('click',function(){set(!h.classList.contains('show-guides'))});addEventListener('keydown',function(e){if(e.key==='g'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)set(!h.classList.contains('show-guides'))});
var st=document.querySelector('.stage'),c=st&&st.querySelector('.cover');function zoom(){if(!c)return;st.style.zoom='1';var w=c.getBoundingClientRect().width,z=Math.min(1,(innerWidth-40)/w);st.style.zoom=String(z);}
zoom();addEventListener('resize',zoom);addEventListener('beforeprint',function(){st.style.zoom='1'});addEventListener('afterprint',zoom);})();`;

export function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function fontLink(themes, doc) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  const all = [doc.title, doc.subtitle, doc.author, doc.series, doc.blurb, doc.author_bio, doc.publisher].join(' ');
  const s = scriptsIn(all);
  if (s.arabic) families.push('Noto+Naskh+Arabic:wght@400;600;700', 'Reem+Kufi:wght@500;700');
  if (s.hebrew) families.push('Frank+Ruhl+Libre:wght@400;700');
  if (s.cjk) families.push('Noto+Serif+JP:wght@400;700');
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

// Four decimals: a cover file must match the printer's template to a ten-thousandth of an inch.
const inch = (n) => `${Math.round(n * 10000) / 10000}in`;

/** The title as words in spans; a theme may replace it (picture-book colours each letter). */
function titleHtml(doc, theme) {
  if (theme.titleHtml) return theme.titleHtml(doc, { esc, graphemes, splittable });
  return String(doc.title).trim().split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
}

function longestWord(text) {
  return Math.max(1, ...String(text ?? '').trim().split(/\s+/).map((w) => graphemes(w).length));
}

function themeVars(doc, theme) {
  const accent = doc.accent || theme.accent;
  const chars = longestWord(doc.title);
  const len = graphemes(String(doc.title).trim()).length;
  return { accent, chars, len };
}

/** Front art: the user's image under a theme veil, or the theme's own seeded SVG art. */
function artHtml(doc, theme, box, seedExtra = '') {
  if (doc.image && imageOk(doc.image)) {
    return `<div class="art"><img class="art-img" src="${esc(doc.image)}" alt="${esc(doc.image_alt || '')}"><div class="art-veil"></div></div>`;
  }
  const v = themeVars(doc, theme);
  const ctx = { w: box.w, h: box.h, trim: box.trim, rand: rng(hash(doc.title + '|' + doc.author + seedExtra)), accent: v.accent };
  return `<div class="art" aria-hidden="true"><svg viewBox="0 0 ${fmt(box.w)} ${fmt(box.h)}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${theme.art(ctx)}</svg></div>`;
}

/** Front cover content: series, title, subtitle, author. */
function frontContent(doc, theme) {
  const v = themeVars(doc, theme);
  return `${doc.series ? `<p class="f-series" dir="auto">${esc(doc.series)}</p>` : ''}
<div class="f-titlebox" data-fitbox style="--chars:${v.chars};--len:${v.len}"><h1 class="f-title" dir="auto">${titleHtml(doc, theme)}</h1>${doc.subtitle ? `<p class="f-subtitle" dir="auto">${esc(doc.subtitle)}</p>` : ''}</div>
<p class="f-author" dir="auto">${esc(doc.author)}</p>`;
}

function backContent(doc) {
  return `<div class="b-copy" data-fitbox>${doc.blurb ? `<div class="b-blurb">${paragraphs(doc.blurb)}</div>` : ''}${doc.author_bio ? `<div class="b-bio">${paragraphs(doc.author_bio)}</div>` : ''}</div>
<div class="b-foot">${doc.publisher ? `<p class="b-imprint" dir="auto">${esc(doc.publisher)}</p>` : ''}</div>`;
}

function barcodeHtml(doc, g) {
  const n = doc.isbn ? normalizeIsbn(doc.isbn) : null;
  const inner = n && n.ok ? ean13Svg(n.isbn13, { w: g.barcode.w, h: g.barcode.h }) : '';
  const x = g.barcode.x - g.back.x;
  const y = g.barcode.y - g.back.y;
  return `<div class="barcode${inner ? ' has-isbn' : ''}" style="left:${inch(x)};top:${inch(y)};width:${inch(g.barcode.w)};height:${inch(g.barcode.h)}">${inner}</div>`;
}

function spineContent(doc, g) {
  if (!g.spineText) return '';
  const wide = g.spine >= 0.3;
  const imprint = doc.publisher && g.spine >= 0.42;
  return `<div class="spine-in" data-fitbox style="left:${inch(SPINE_TEXT_CLEARANCE)};right:${inch(SPINE_TEXT_CLEARANCE)};top:${inch(g.safe + 0.25)};bottom:${inch(g.safe + 0.25)}">${wide ? `<span class="s-author" dir="auto">${esc(doc.author)}</span>` : ''}<span class="s-title" dir="auto">${esc(doc.title)}</span>${imprint ? `<span class="s-imprint" dir="auto">${esc(doc.publisher)}</span>` : ''}</div>`;
}

/** Guide layer in inches: bleed, trim, spine folds, hinges, safe areas, barcode. */
function guidesSvg(g) {
  const { width: W, height: H, bleed: b } = g;
  const tw = W - 2 * b;
  const th = H - 2 * b;
  const rect = (r, cls) => `<rect class="${cls}" x="${fmt(r.x)}" y="${fmt(r.y)}" width="${fmt(r.w)}" height="${fmt(r.h)}"/>`;
  const vline = (x, cls) => `<line class="${cls}" x1="${fmt(x)}" y1="0" x2="${fmt(x)}" y2="${fmt(H)}"/>`;
  const label = (x, y, s, anchor = 'start', cls = '') => `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${esc(s)}</text>`;
  const hinges = g.hinge
    ? vline(g.spineX - g.hinge, 'g-hinge') + vline(g.spineX + g.spine + g.hinge, 'g-hinge')
    : '';
  const st = g.spineText ? rect({ x: g.spineX + SPINE_TEXT_CLEARANCE, y: b + g.safe, w: g.spineTextWidth, h: g.trimH - 2 * g.safe }, 'g-safe') : '';
  const mid = (p) => p.x + p.w / 2;
  return `<svg class="guides" viewBox="0 0 ${fmt(W)} ${fmt(H)}" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<style>.g-bleed{fill:#ff2d55;fill-opacity:.28}.g-trim{fill:none;stroke:#ff2d55;stroke-width:1.5px;vector-effect:non-scaling-stroke}.g-spine{stroke:#0a84ff;stroke-width:1.5px;stroke-dasharray:6 4;vector-effect:non-scaling-stroke}.g-hinge{stroke:#bf5af2;stroke-width:1px;stroke-dasharray:3 3;vector-effect:non-scaling-stroke}.g-safe{fill:none;stroke:#00c7be;stroke-width:1.25px;stroke-dasharray:5 4;vector-effect:non-scaling-stroke}.g-bar{fill:#ff9f0a;fill-opacity:.25;stroke:#ff9f0a;stroke-width:1.5px;vector-effect:non-scaling-stroke}text{font-size:.11px;fill:#fff;paint-order:stroke;stroke:#000;stroke-width:.025px;font-weight:700}.g-big{font-size:.16px}</style>
<path class="g-bleed" fill-rule="evenodd" d="M0 0H${fmt(W)}V${fmt(H)}H0Z M${fmt(b)} ${fmt(b)}V${fmt(b + th)}H${fmt(b + tw)}V${fmt(b)}Z"/>
${rect({ x: b, y: b, w: tw, h: th }, 'g-trim')}
${vline(g.spineX, 'g-spine')}${vline(g.spineX + g.spine, 'g-spine')}${hinges}
${rect(g.backSafe, 'g-safe')}${rect(g.frontSafe, 'g-safe')}${st}
${rect(g.barcode, 'g-bar')}
${label(g.barcode.x + g.barcode.w / 2, g.barcode.y + g.barcode.h / 2 + 0.04, `barcode ${g.barcode.w} × ${g.barcode.h} in`, 'middle')}
${label(mid(g.back), b + 0.42, 'BACK', 'middle', 'g-big')}${label(mid(g.front), b + 0.42, 'FRONT', 'middle', 'g-big')}
${label(g.spineX + g.spine / 2, H - b - 0.12, `${fmt(g.spine)} in`, 'middle')}
${label(0.06, b - 0.03, `${g.binding === 'hardcover' ? 'wrap' : 'bleed'} ${g.bleed} in`)}
${label(W - 0.06, b - 0.03, `${fmt(W)} × ${fmt(H)} in`, 'end')}
${label(g.backSafe.x + 0.04, g.backSafe.y + g.backSafe.h - 0.05, `safe ${fmt(g.safe)} in${g.hinge ? ` + hinge ${g.hinge} in` : ''}`)}
</svg>`;
}

/** The full wrap as one element, sized in inches. */
export function coverHtml(doc, theme, g) {
  const v = themeVars(doc, theme);
  const lang = doc.lang || 'en';
  const back = g.back;
  const front = g.front;
  const panelOf = (p) => {
    const outerLeft = p.side === 'left';
    return {
      x: outerLeft ? 0 : p.x,
      w: p.w + g.bleed,
      trimLeft: outerLeft ? g.bleed : 0,
    };
  };
  const bp = panelOf(back);
  const fp = panelOf(front);
  const safeStyle = (p, s) => `left:${inch(s.x - p.x)};top:${inch(s.y - p.y)};width:${inch(s.w)};height:${inch(s.h)}`;
  const trimStyle = (pp) => `left:${inch(pp.trimLeft)};top:${inch(g.bleed)};width:${inch(g.trimW)};height:${inch(g.trimH)}`;
  const artBox = { w: fp.w * 100, h: g.height * 100, trim: { x: fp.trimLeft * 100, y: g.bleed * 100, w: g.trimW * 100, h: g.trimH * 100 } };
  return `<div class="cover theme-${theme.id}${doc.image && imageOk(doc.image) ? ' has-image' : ''}" lang="${esc(lang)}" dir="${langDir(lang)}" style="width:${inch(g.width)};height:${inch(g.height)};--accent:${v.accent}" data-width-in="${g.width}" data-height-in="${g.height}" data-spine-in="${g.spine}">
<div class="ground"></div>
<section class="panel back" style="left:${inch(bp.x)};top:0;width:${inch(bp.w)};height:${inch(g.height)}"><div class="trimbox" style="${trimStyle(bp)}"><div class="safe b" style="${safeStyle(back, g.backSafe)}">${backContent(doc)}</div>${barcodeHtml(doc, g)}</div></section>
<section class="panel spine" style="left:${inch(g.spineX)};top:0;width:${inch(g.spine)};height:${inch(g.height)}"><div class="trimbox" style="left:0;top:${inch(g.bleed)};width:${inch(g.spine)};height:${inch(g.trimH)}">${spineContent(doc, g)}</div></section>
<section class="panel front" style="left:${inch(fp.x)};top:0;width:${inch(fp.w)};height:${inch(g.height)}">${artHtml(doc, theme, artBox)}<div class="trimbox" style="${trimStyle(fp)}"><div class="safe f" style="${safeStyle(front, g.frontSafe)}">${frontContent(doc, theme)}</div></div></section>
${guidesSvg(g)}
</div>`;
}

/** The front alone at any pixel size (ebook, mockup, preview). */
function frontOnly(doc, theme, wPx, hPx, extraClass = '') {
  const v = themeVars(doc, theme);
  const lang = doc.lang || 'en';
  const unit = Math.min(wPx, hPx) / 100;
  const pad = `${fmt(unit * 2.6)}px`;
  const box = { w: 1000 * (wPx / hPx), h: 1000, trim: { x: 0, y: 0, w: 1000 * (wPx / hPx), h: 1000 } };
  return `<div class="cover front-only theme-${theme.id}${doc.image && imageOk(doc.image) ? ' has-image' : ''} ${extraClass}" lang="${esc(lang)}" dir="${langDir(lang)}" style="width:${fmt(wPx)}px;height:${fmt(hPx)}px;--accent:${v.accent}">
<section class="panel front" style="inset:0">${artHtml(doc, theme, box)}<div class="trimbox" style="inset:0"><div class="safe f" style="inset:${pad}">${frontContent(doc, theme)}</div></div></section>
</div>`;
}

function spineOnly(doc, theme, g, wPx, hPx) {
  const v = themeVars(doc, theme);
  const lang = doc.lang || 'en';
  const k = hPx / g.trimH; // px per inch
  const text = g.spineText
    ? `<div class="spine-in" data-fitbox style="left:${fmt(SPINE_TEXT_CLEARANCE * k)}px;right:${fmt(SPINE_TEXT_CLEARANCE * k)}px;top:${fmt((g.safe + 0.25) * k)}px;bottom:${fmt((g.safe + 0.25) * k)}px">${g.spine >= 0.3 ? `<span class="s-author" dir="auto">${esc(doc.author)}</span>` : ''}<span class="s-title" dir="auto">${esc(doc.title)}</span>${doc.publisher && g.spine >= 0.42 ? `<span class="s-imprint" dir="auto">${esc(doc.publisher)}</span>` : ''}</div>`
    : '';
  return `<div class="cover spine-only theme-${theme.id}" lang="${esc(lang)}" dir="${langDir(lang)}" style="width:${fmt(wPx)}px;height:${fmt(hPx)}px;--accent:${v.accent}"><div class="ground"></div><section class="panel spine" style="inset:0"><div class="trimbox" style="inset:0">${text}</div></section></div>`;
}

/** A 3D book: front face plus spine, in CSS perspective. */
function mockupHtml(doc, theme, g, frontW = 520) {
  const frontH = Math.round((frontW * g.trimH) / g.trimW);
  const k = frontW / g.trimW;
  const depth = Math.max(6, Math.round(g.spine * k));
  return `<div class="mock" style="--fw:${frontW}px;--fh:${frontH}px;--d:${depth}px">
<div class="mock-book">
<div class="mock-front">${frontOnly(doc, theme, frontW, frontH)}<div class="mock-sheen"></div></div>
<div class="mock-spine">${spineOnly(doc, theme, g, depth, frontH)}<div class="mock-shade"></div></div>
<div class="mock-pages"></div>
</div>
<div class="mock-floor"></div>
</div>`;
}

const MOCK_CSS = `
.mock{position:relative;width:calc(var(--fw) * 1.12 + var(--d));height:calc(var(--fh) * 1.1);perspective:2600px;perspective-origin:50% 40%}
.mock-book{position:absolute;left:calc(var(--d) + 4%);top:3%;width:var(--fw);height:var(--fh);transform-style:preserve-3d;transform:rotateY(26deg) rotateX(2deg)}
.mock-front,.mock-spine,.mock-pages{position:absolute;top:0;height:var(--fh);backface-visibility:hidden}
.mock-front{left:0;width:var(--fw);transform:translateZ(calc(var(--d) / 2));border-radius:0 3px 3px 0;overflow:hidden}
.mock-spine{left:calc(var(--d) * -1);width:var(--d);transform-origin:right center;transform:translateZ(calc(var(--d) / 2)) rotateY(-90deg);overflow:hidden}
.mock-pages{left:var(--fw);width:var(--d);transform-origin:left center;transform:translateZ(calc(var(--d) / 2)) rotateY(90deg);background:repeating-linear-gradient(90deg,#f4f1ea 0 1px,#dcd8cf 1px 2px)}
.mock-sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(255,255,255,.18) 1.2%,rgba(0,0,0,.1) 2.6%,rgba(255,255,255,0) 5%),linear-gradient(115deg,rgba(255,255,255,.14),rgba(255,255,255,0) 40%,rgba(0,0,0,.08))}
.mock-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.35),rgba(0,0,0,.12) 40%,rgba(255,255,255,.08))}
.mock-floor{position:absolute;left:8%;right:2%;bottom:2.5%;height:6%;border-radius:50%;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,.45),rgba(0,0,0,0) 70%);filter:blur(6px);z-index:-1}`;

function page({ doc, themes, body, webfonts, title, size, extraCss = '', screen = true, guides = false, bg }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending"${guides ? ' class="show-guides"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, doc) : ''}
<style>
${size ? `@page{size:${size.w} ${size.h};margin:0}\n:root{--page-w:${size.w};--page-h:${size.h}}` : ''}
${BASE_CSS}
${MOCK_CSS}
${themes.map((t) => t.css).join('\n')}
${bg ? `body{background:${bg}}` : ''}
${extraCss}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}${screen ? SCREEN_SCRIPT : ''}</script>
</body>
</html>
`;
}

function docGeometry(doc) {
  return geometry({ ...doc, rtl: langDir(doc.lang) === 'rtl' });
}

/** Render the print-ready full wrap. Guides are off unless { guides: true }. */
export function renderCover(doc, { theme, webfonts = true, guides = false } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const g = docGeometry(doc);
  const trim = TRIMS[g.trim];
  const bar = `<div class="bar" dir="ltr"><b>${esc(doc.title)}</b><span>${esc(trim.label)} ${esc(g.binding)} · full cover ${fmt(g.width)} × ${fmt(g.height)} in · ${esc(spineFormula(g))} · ${g.binding === 'hardcover' ? 'wrap' : 'bleed'} ${g.bleed} in</span><button type="button" id="guides-toggle" aria-pressed="${guides}">Guides (G)</button></div>`;
  const body = `${bar}\n<main class="stage">${coverHtml(doc, t, g)}</main>`;
  return page({ doc, themes: [t], body, webfonts, title: `${doc.title}: cover`, size: { w: inch(g.width), h: inch(g.height) }, guides });
}

/** Render the 1600 x 2560 px ebook front. */
export function renderEbook(doc, { theme, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const body = frontOnly(doc, t, EBOOK.w, EBOOK.h, 'ebook');
  return page({ doc, themes: [t], body, webfonts, title: `${doc.title}: ebook cover`, size: { w: `${EBOOK.w}px`, h: `${EBOOK.h}px` }, screen: false, extraCss: 'body{background:none;width:1600px;height:2560px}' });
}

/** Render a 3D mockup of the book, for a website or a shop listing. */
export function renderMockup(doc, { theme, webfonts = true, width = 520, bg } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const g = docGeometry(doc);
  const body = `<main class="mock-stage">${mockupHtml(doc, t, g, width)}</main>`;
  return page({ doc, themes: [t], body, webfonts, title: `${doc.title}: mockup`, screen: false, bg: bg || t.stage || '#e9e7e2', extraCss: '.mock-stage{display:inline-block;padding:40px 60px 30px}' });
}

/** The same book in several themes as 3D mockups, side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  const g = docGeometry(doc);
  const width = g.trimW / g.trimH > 0.9 ? 360 : 300;
  const body = `<main class="pick">${list
    .map((t) => `<figure class="pick-item" style="background:${t.stage}">${mockupHtml(doc, t, g, width)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n')}</main>`;
  const css = '.pick{display:flex;flex-wrap:wrap;gap:24px;justify-content:center;padding:32px 16px}.pick-item{display:flex;flex-direction:column;align-items:center;gap:10px;padding:28px 24px 18px;border-radius:6px}.pick-item figcaption{font:600 15px/1.3 system-ui,sans-serif;color:#1b1c1f;background:rgba(255,255,255,.85);padding:4px 10px;border-radius:4px}.pick-item figcaption span{font-weight:400;color:#4a4c52}';
  return page({ doc, themes: list, body, webfonts, title: `${doc.title}: pick a theme`, screen: false, extraCss: css });
}

/** Geometry for one document, with the reading direction applied. */
export { docGeometry as geometryFor };

/** Direction helper re-exported for tests. */
export { textDir };
