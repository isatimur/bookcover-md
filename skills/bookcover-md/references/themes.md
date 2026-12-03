# Themes

Each theme has its own type, art and layout. The front art is drawn in SVG from a seed made of the title and author, so the same book always gets the same cover. List the themes with `node "ENGINE" themes`.

| Theme | Type | Look | Good for |
| --- | --- | --- | --- |
| `literary` | Cormorant Garamond italic, EB Garamond small caps | Letterpress print: a hatched sun over fine wave lines, sea-glass paper, one cobalt ink. | Literary fiction, poetry, memoir, translated fiction. |
| `thriller` | Anton, Barlow Condensed, Source Serif 4 | Black with grain, a red blade and shattered-glass lines. The author big at the top, the title stacked one word per line. | Crime, thrillers, horror, suspense. |
| `romance` | Pinyon Script, Marcellus, Lora | A dusk sky from plum to apricot, bokeh lights, a low sun, a fine gold frame. | Romance, women's fiction, cosy fiction. |
| `picture-book` | Baloo 2 | A sunny sky, hills, lollipop trees, confetti. The title bounces in five crayon colours. | Picture books, colouring books, early readers. |
| `business` | Schibsted Grotesk, Newsreader italic | White with a tight black title and a yellow block with a rising staircase of squares. | Business, self-help, how-to, ideas. |

`accent` changes the theme's one colour: the cobalt ink, the red blade, the gold, the spine of the picture book, or the yellow block.

With an `image`, the image fills the front and the theme lays its type and a soft shade over it.

## Pick a theme

- The user named one: use it.
- Read `mood` and the genre. Pick the three closest themes and show them with `preview --themes a,b,c`.
- Kids' books and colouring books: `picture-book`. Square trims suit it best.
- Not sure: show `literary`, `thriller` and `business`; they cover the most ground.
