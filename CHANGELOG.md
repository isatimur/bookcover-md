# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `bookcover-md` for Claude Code, Cursor, Codex and other agents. The skill asks for the book details, writes a JSON file, validates it, prints the specs, shows three themes as 3D books and renders the cover.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `specs`, `render`, `preview`, `ebook`, `mockup`, `pdf` and `themes`.
- Full-wrap print cover (back, spine, front) for 5 × 8, 5.5 × 8.5, 6 × 9, 8.5 × 11 and 8.25 × 8.25 in. Spine width from page count and paper, using Amazon KDP's published values; 0.125 in bleed; safe areas; a clear 2 × 1.2 in barcode area; spine text only above 79 pages.
- Hardcover support with KDP's 0.51 in wrap and 0.4 in hinge, using the spine width from the KDP template.
- EAN-13 barcode from an ISBN, with check-digit validation.
- A guide layer (bleed, trim, spine, hinge, safe, barcode) that toggles with G and never prints by default.
- Ebook front cover at 1600 × 2560 px and a 3D mockup, as HTML and, with Playwright, PNG.
- Five themes: `literary`, `thriller`, `romance`, `picture-book` and `business`.
- Right-to-left wraps for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Seven fictional examples, including a Portuguese novel, an Arabic poetry collection and a kids' colouring book.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/bookcover-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/bookcover-md/releases/tag/v0.1.0
