---
name: bookcover-md
description: Turn a short description of a book into a print-ready full-wrap cover (back, spine, front) with the spine width computed from page count and paper using Amazon KDP's published values, plus a 1600 x 2560 ebook cover and a 3D mockup. Use when the user wants a book cover, a KDP or print-on-demand cover, a paperback wrap, a spine width, an ebook or Kindle cover, or a cover for a novel, kids' book, colouring book or non-fiction book.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/bookcover-md/
  repository: https://github.com/isatimur/bookcover-md
---

# bookcover-md

Turn the user's book details into a cover. The engine writes one HTML file for the full print wrap, sized to the inch, with the right spine width. It can also write the ebook front (1600 × 2560 px) and a 3D mockup for a website.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/bookcover-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/bookcover-md.mjs" help`. Keep the quotes. In a clone of the repository, `node cli/bookcover-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/bookcover-md.mjs`.

## Rules

- **Never invent facts.** Use only the title, names, blurb and numbers the user gives. Do not add review quotes, awards, prices, bestseller claims or an ISBN. If the user wants a blurb, offer a draft and mark it as a draft.
- **Never guess the page count.** The spine width depends on it. Ask. If the interior is not final, say the spine must be rendered again when it is.
- **Keep the user's files.** Do not overwrite or delete their JSON, images or manuscripts.
- **Hardcovers need the KDP template.** KDP publishes no hardcover spine formula. Ask the user for the spine width from KDP's cover calculator and put it in `spine_in`.
- Write the cover in the book's language and set `lang`. Arabic, Hebrew, Persian and Urdu books get a mirrored wrap.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet:

- title, optional subtitle and series line, author name;
- trim size (`5x8`, `5.5x8.5`, `6x9`, `8.5x11`, or `8.25x8.25` for square kids' books), page count, paper (`white` or `cream`), binding;
- back cover blurb and a short author bio (optional);
- publisher or imprint name, and an ISBN if they bought one (optional);
- the genre and mood in a few words, and an image if they have one.

If the user says "no questions", take the defaults: `6x9`, white paper, paperback, no blurb, and the theme that matches the genre. You still need the page count; if it is missing, use 200 and say clearly that the spine is a placeholder.

### 2. Write the JSON

Write `book.json` next to the user's files. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "The Glass Witness",
  "author": "Rowan Achterberg",
  "series": "A Mara Quill thriller · Book 2",
  "blurb": "One window saw everything. Now someone wants it broken.\n\nA hit-and-run on a wet night...",
  "publisher": "Blackwater Lane Books",
  "trim": "6x9",
  "pages": 384,
  "paper": "white",
  "mood": "dark, fast police thriller"
}
```

In `blurb`, a blank line starts a paragraph. The first paragraph is the hook; keep it to one or two sentences.

### 3. Validate and check the specs

```bash
node "ENGINE" validate book.json
node "ENGINE" specs book.json
```

Fix every error. `specs` prints the spine width with its formula and the full cover size in inches, millimetres and pixels at 300 dpi. Tell the user these numbers. The sources are in [references/print-specs.md](references/print-specs.md).

### 4. Show three themes

Skip this when the user named a theme. Otherwise pick the three themes closest to the genre and mood ([references/themes.md](references/themes.md)) and render them side by side as 3D mockups:

```bash
node "ENGINE" preview book.json --themes thriller,literary,business --out book-previews.html
```

Open the file (`open` on macOS, `xdg-open` on Linux, `start` on Windows) and ask the user to pick one.

### 5. Render the print cover

```bash
node "ENGINE" render book.json --theme thriller --out book-cover.html
```

Open it. The bar at the top shows the size and the spine formula. Press **G** or the Guides button to show bleed, trim, spine folds, safe areas and the barcode box. Check them, then turn them off. Guides never print unless the file was rendered with `--guides`.

For upload, print to PDF: `node "ENGINE" pdf book-cover.html --out book-cover.pdf` (needs Playwright; it prints the page count and size so you can compare with KDP's template). Without Playwright, open the HTML in Chrome and print with margins "None", background graphics on, scale 100%.

### 6. Ebook and mockup

```bash
node "ENGINE" ebook book.json --theme thriller --out book-ebook.png
node "ENGINE" mockup book.json --theme thriller --out book-mockup.png
```

Both write HTML always, and PNG when Playwright is installed.

## Report back

Tell the user the output paths, the theme, the spine width and full cover size, and any warnings. Remind them to compare the size with KDP's cover template and to render again if the page count changes.

## Troubleshooting

- **No spine text.** Books with fewer than 80 pages get a blank spine; KDP does not print spine text on them.
- **The blurb type looks small.** The blurb is long, so it shrank to fit the back. Cut it to about 150 words.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **Hardcover error.** Put the spine width from the KDP hardcover template in `spine_in`, and use `5.5x8.5` or `6x9`.

## Related skills

When the job grows past bookcover-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/bookcover-md.

- `picturebook-md`, when the interior is a picture book: `/plugin install picturebook-md@artifacts`
- `bookmark-md`, when the book comes with a bookmark: `/plugin install bookmark-md@artifacts`
- `pressrelease-md`, when the launch needs a press release: `/plugin install pressrelease-md@artifacts`
