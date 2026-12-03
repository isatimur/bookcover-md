# Print specs

The numbers come from Amazon KDP's published help pages (checked December 2026): "Create a paperback cover", "Create a hardcover cover" and "Print options". KDP can change them. Before you upload, compare the full cover size with the template from KDP's cover calculator.

## Paperback

**Spine width = page count × paper thickness per page.**

| Paper | Inches per page | Millimetres per page |
| --- | --- | --- |
| White | 0.002252 | 0.0572 |
| Cream | 0.0025 | 0.0635 |

**Full cover width = bleed + back + spine + front + bleed.** Full height = bleed + trim height + bleed.

- Bleed: 0.125 in (3.2 mm) on the top, bottom and outside edges. Art runs to the edge of the bleed; the printer trims it off.
- Safe area: keep text at least 0.125 in (3.2 mm) inside the trim. The themes keep more.
- Spine text: only on books with more than 79 pages, with at least 0.0625 in (1.6 mm) clear on each side.
- Barcode area: 2 × 1.2 in, at the bottom of the back cover, 0.25 in from the spine and from the bottom trim. Keep it clear. KDP prints its barcode there unless your cover already has one.

Worked examples (the tests check each one):

| Book | Spine | Full cover |
| --- | --- | --- |
| 6 × 9 in, 300 pages, white | 300 × 0.002252 = 0.6756 in | 0.125 + 6 + 0.6756 + 6 + 0.125 = 12.9256 × 9.25 in |
| 5.5 × 8.5 in, 200 pages, cream | 200 × 0.0025 = 0.5 in | 11.75 × 8.75 in |
| 8.5 × 11 in, 100 pages, white | 0.2252 in | 17.4752 × 11.25 in |
| 5 × 8 in, 24 pages, white | 0.054 in, no spine text | 10.304 × 8.25 in |

Page ranges for black ink:

| Trim | White | Cream |
| --- | --- | --- |
| 5 × 8, 5.5 × 8.5, 6 × 9 in | 24 to 828 | 24 to 776 |
| 8.25 × 8.25 in | 24 to 800 | 24 to 750 |
| 8.5 × 11 in | 24 to 590 | 24 to 550 |

### PDF size

The HTML page is sized to four decimals of an inch. Chrome rounds a PDF page size a little when it prints: in our checks the PDF came out up to 0.005 in (0.13 mm) narrower than the HTML. `npm run print-check` fails any cover more than 0.01 in off. The `pdf` command prints the size it wrote, so you can compare it with KDP's template before you upload.

## Hardcover

KDP case-laminate hardcovers come in 5.5 × 8.5 and 6 × 9 in (of the trims here), with 75 to 550 pages.

- Wrap: 0.51 in (15 mm) past every board edge, in place of the bleed.
- Hinge: 0.4 in (10 mm) on each side of the spine. No text there.
- Text: 0.635 in from the edge of the artwork, that is 0.125 in inside the trim.
- Barcode: 2 × 1.2 in, 0.76 in from the bottom of the artwork and 0.25 in from the hinge.
- Spine: KDP publishes no formula for hardcover spines. Download the template for your page count from KDP's cover calculator and copy its spine width into `spine_in`.

## Right-to-left books

Arabic, Hebrew, Persian and Urdu books open the other way, so the wrap runs front | spine | back. The barcode stays at the bottom of the back cover, next to the spine. Spine text runs top to bottom.

## Spine text direction

English and other Latin-script books in the US and UK set spine text top to bottom: with the book lying face up, the spine reads left to right. The engine uses CSS `writing-mode: vertical-rl`, which turns Latin text 90° clockwise.

## Ebook

The ebook cover is 1600 × 2560 px (ratio 1:1.6), the size KDP recommends for Kindle. It is the front only, laid out again for the taller shape; it is not a crop of the print front.

## EAN-13 barcode

When `isbn` is set, the engine draws the barcode itself. It follows the EAN/UPC symbology in the GS1 General Specifications (also ISO/IEC 15420): start guard, six left digits in L or G code chosen by the first digit, centre guard, six right digits in R code, end guard; 95 modules with quiet zones of 11 and 7 modules. The check digit weights the first twelve digits 1, 3, 1, 3 and rounds up to the next ten. An ISBN-10 is turned into a 978 ISBN-13 first. A wrong check digit is an error, not a barcode.

Have your printer or a scanner app read the barcode on a proof before you print a run.
