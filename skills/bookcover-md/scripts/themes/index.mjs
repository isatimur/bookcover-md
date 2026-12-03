// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.
// A theme exports: id, label, mood, accent (default hex), stage (mockup
// background), fonts (Google Fonts families), art(ctx) -> SVG for the front,
// css (every rule scoped to .theme-<id>), and optionally titleHtml(doc, helpers).

import literary from './literary.mjs';
import thriller from './thriller.mjs';
import romance from './romance.mjs';
import pictureBook from './picture-book.mjs';
import business from './business.mjs';

export const THEMES = Object.fromEntries([literary, thriller, romance, pictureBook, business].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'literary';
