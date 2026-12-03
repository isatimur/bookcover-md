# Book JSON

One book is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 120 characters | The title, on the front and the spine. |
| `author` | yes | text | 80 characters | The name as it appears on the cover. |
| `trim` | yes | `5x8`, `5.5x8.5`, `6x9`, `8.5x11`, `8.25x8.25` | | Trim size in inches, width × height. `8.25x8.25` is the square kids' size. |
| `pages` | yes | whole number | 24 to 828 | Interior page count. It sets the spine width. The range depends on trim and paper; see [print-specs.md](print-specs.md). |
| `paper` | no | `white` or `cream` | | Default `white`. Cream paper is thicker, so the spine is wider. |
| `binding` | no | `paperback` or `hardcover` | | Default `paperback`. |
| `spine_in` | hardcover only | number | 0.2 to 3 | The spine width from the KDP hardcover template. KDP publishes no hardcover formula. |
| `subtitle` | no | text | 160 characters | A line under the title. |
| `series` | no | text | 80 characters | Such as "A Mara Quill thriller · Book 2". |
| `blurb` | no | text | 1400 characters | Back cover copy. A blank line starts a paragraph. The first paragraph is the hook and gets the theme's display type. |
| `author_bio` | no | text | 500 characters | Two or three sentences for the back. |
| `publisher` | no | text | 60 characters | Publisher or imprint, on the back and on a spine wider than 0.42 in. |
| `isbn` | no | ISBN-10 or ISBN-13 | | When set and valid, the back shows an EAN-13 barcode. Without it the barcode area stays clear, and KDP prints its own barcode there. |
| `mood` | no | text | 80 characters | Genre and mood in a few words. The agent uses it to pick themes. It is not printed. |
| `theme` | no | theme id | | Default `literary`. See [themes.md](themes.md). |
| `accent` | no | `#rrggbb` | | Replaces the theme's accent colour. |
| `image` | no | URL, data URI or path | | A front image under the theme's type: an `https://` URL, a `data:image/png`, `jpeg`, `webp` or `gif` base64 URI, or a relative path to such a file. Other schemes are an error. |
| `image_alt` | no | text | 200 characters | What the image shows. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` mirror the wrap: front, spine, back. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error. All text is escaped: HTML in any field shows as text and never runs.

## Warnings

`validate` warns, but still renders, when:

- the book has fewer than 80 pages, so the spine stays blank;
- the spine is narrower than 0.25 in, so it shows the title only;
- the blurb is longer than 950 characters, so the back type shrinks.

## Example

```json
{
  "title": "The Glass Witness",
  "author": "Rowan Achterberg",
  "series": "A Mara Quill thriller · Book 2",
  "blurb": "One window saw everything. Now someone wants it broken.\n\nA hit-and-run on a wet night...",
  "author_bio": "Rowan Achterberg worked night shifts in a newsroom for ten years.",
  "publisher": "Blackwater Lane Books",
  "trim": "6x9",
  "pages": 384,
  "paper": "white",
  "theme": "thriller",
  "lang": "en-GB"
}
```
