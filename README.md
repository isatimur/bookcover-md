# bookcover-md

[![CI](https://github.com/isatimur/bookcover-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/bookcover-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/bookcover-md)](https://github.com/isatimur/bookcover-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-121316)](https://isatimur.github.io/bookcover-md/)

Describe your book, get a print-ready cover with the right spine width, and an ebook cover to match.

![The Glass Witness, a fictional thriller: the full wrap with blurb on the back, title on the spine and stacked capitals on the front](site/shots/wrap-the-glass-witness.jpg)

bookcover-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/bookcover-md/

## What it does

- Makes the full print wrap: back, spine and front, at the exact size.
- Works out the spine width: page count × paper thickness, from Amazon KDP's published values (white 0.002252 in, cream 0.0025 in per page).
- Adds 0.125 in bleed, keeps text in the safe area and keeps the barcode area clear. Press G to see the guides.
- Writes a 1600 × 2560 ebook cover and a 3D mockup to match.
- Ships five themes: literary, thriller, romance, picture book and business.
- Handles Arabic and Hebrew books (the wrap mirrors), and escapes all user text.

The sources and worked examples are in [print-specs.md](skills/bookcover-md/references/print-specs.md). Always compare the size with the template from KDP's cover calculator before you upload.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/bookcover-md
/plugin install bookcover-md@bookcover-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/bookcover-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/bookcover-md specs book.json
npx github:isatimur/bookcover-md render book.json --out cover.html
```

## Ask your agent

> Make a cover for my thriller. 6 by 9, 384 pages on white paper. It is called The Glass Witness.

The skill will:

1. Ask for the details it does not have yet, such as the page count.
2. Write a small JSON file and validate it.
3. Tell you the spine width and the full cover size.
4. Show three themes side by side as 3D books, so you can pick one.
5. Render the cover, the ebook cover and the mockup.

The skill never invents review quotes, awards or ISBNs.

## Themes

| | | |
| --- | --- | --- |
| ![Literary theme: a hatched blue sun over wave lines](site/shots/mock-literary.png) **literary** | ![Thriller theme: stacked white capitals and a red slash on black](site/shots/mock-thriller.png) **thriller** | ![Romance theme: gold script over a dusk sky](site/shots/mock-romance.png) **romance** |
| ![Picture-book theme: rainbow letters, sun and hills](site/shots/mock-picture-book.png) **picture-book** | ![Business theme: black title over a yellow block with rising squares](site/shots/mock-business.png) **business** | |

More in [themes.md](skills/bookcover-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/bookcover-md.mjs <command>`.

```text
bookcover-md validate <book.json>
bookcover-md specs    <book.json> [--json]
bookcover-md render   <book.json> [--theme <id>] [--guides] [--out cover.html]
bookcover-md preview  <book.json> [--themes a,b,c] [--out previews.html]
bookcover-md ebook    <book.json> [--theme <id>] [--out ebook.png]
bookcover-md mockup   <book.json> [--theme <id>] [--out mockup.png]
bookcover-md pdf      <cover.html> [--out cover.pdf]
bookcover-md themes
```

PNG and PDF output need Playwright; without it you get the HTML. The input format is in [schema.md](skills/bookcover-md/references/schema.md) and [schema/bookcover-md.schema.json](schema/bookcover-md.schema.json). The books in [examples/](examples/) are invented.

## Develop

```bash
npm test             # engine, spec, ISBN, XSS, CLI and repo tests (no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme: one page, right size, text in the safe area
npm run site         # rebuild site/examples and site/shots (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
