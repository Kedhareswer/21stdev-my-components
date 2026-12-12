# Peelback Folio Template

A one-page landing template for Kedhareswer, design engineer. The whole page is a green cutting mat, and every piece of work arrives as a paper prototype taped to it. One device runs from the first frame to the last: **the paper peels back.** Under each sketch is the working component it became, laid out on the same lines.

## Sections

- **Preloader: the cover sheet.** A cream sheet over the whole screen counts from 00 to 100 while the fonts and the hero's pictures arrive. On the frame the counter first reads 100, the sheet morphs into a real fold: it peels off from the bottom-right corner, showing its pale back and a crease shadow, and the hero builds in underneath it, letter by letter. The sheet's last frame is the hero's first frame: nothing is swapped or cross-faded mid-motion, and the hero's entrance stays paused until the peel starts. It plays once per visit (a reload in the same tab goes straight to the page), any click or key skips it with a quick peel, and the page can't scroll or flash underneath while it is up. With `prefers-reduced-motion`, the type fades first and then the blank sheet, 0.4 s in all. *Its job: the wait itself shows the page's one idea before any copy does.*
- **Hero: the cut-paper name.** The name is set huge in paper letters, each laid on the mat at its own tilt, with a cast shadow and a paper edge. Real desk tools (scissors across the name, a pencil and a tape roll) sit at different depths and drift with the pointer. Drag any letter and it stays where you put it. One line of copy and one filled button (Write to me). *Its job: in the first second the visitor handles the material the work is made from.*
- **About: the index card.** A ruled card held by a binder clip, which settles flat as it scrolls in. It says who Kedhareswer is and names Client 1, Client 2 and Client 3.
- **Project 01 and Project 02: sketches that peel off working cards.** Each project pins for a while as you scroll. The ink wireframe peels off on its own as you go (damped, τ 0.5 s, never tied raw to the wheel), or you can grab the corner and pull it. Let go past halfway and it comes off for good. Under the sketch is a live card on the sketch's own lines: a booking card (pick a day, pick a time, confirm, see it booked) and a stats card (a Week/Month toggle whose bars grow into their new heights). *Its job: shows the hand-off from idea to product, which is the work being sold, rather than describing it.* The cards stay inert, out of the tab order, until the sketch is off.
- **Process: three taped strips.** Sketch, Build, Tune. Each strip drops onto the mat as it scrolls in and gets its piece of washi tape.
- **Contact: a note that peels open.** A folded note ("a note for you") peels away from its top-right corner to show the address, a one-line promise and the second CTA. *Its job: the last peel delivers the reply address, so the page ends on the same gesture it opened with.*
- **Footer: torn from a pin.** The mat-green sheet carries the footer's chrome (back to top, the monogram, copy-email, a newsletter field, an availability line, a live clock and two link columns). When it scrolls into view a pushpin drops in and the bottom of the sheet rips away from it, curled flaps and all, showing the cream paper underneath with the name printed on it. *Its job: ends the page on the same material idea as the peel, a sheet coming away to show what is under it, and it plays on arrival, so phones see it too.*

The nav is a floating ink pill: an ink layer follows the pointer and flips the labels' colour exactly where it passes, and a dot marks the section you are in, updated as you scroll. All four links fit down to a 390 px phone, so phones get the same pill rather than a hidden menu. The hero's button is the only filled CTA above the fold.

## Built from the catalogue

The template is built on three of Kedhareswer's published pieces, restyled to the mat palette, so it gets their polish and they stay maintained in one place. Everything else (the peel, the preloader, the cut-paper hero, the cards, the art) is new to this template.

| Piece | Used as |
|---|---|
| [`sunlit-cutting-mat`](https://21st.dev/@kedhareswer) | The whole page's background: a WebGL2 cutting mat (grid, ruler numbers, 45° guide) with sunlight through a slatted blind, pinned behind the content as you scroll. Falls back to a flat CSS grid without WebGL2. |
| [`ink-pill-navbar`](https://21st.dev/@kedhareswer) | The sticky nav, with the current-section dot. Requires **`gsap`** (`npm i gsap`). |
| [`pushpin-tear-footer`](https://21st.dev/@kedhareswer) | The footer, recoloured to the mat green and cream. Drawn in SVG and canvas, so it fetches nothing. |

They resolve as `@/components/ui/<name>`. The template download includes all three next to this file.

## Details

- **The fold is real geometry, not a clip-path trick.** The sheet is cut by the perpendicular bisector of the corner's start and its dragged position. The part on the corner's side is mirrored over that line and drawn as the paper's back, with a gradient from the crease and a cast shadow. The flat part and the folded part always add up to the whole sheet (the test checks this at five sizes and four corners).
- **Four type sizes on the whole page:** 13 px meta and UI labels, 17 px body, one heading size (also the hand-written notes), and the counter. The paper name is fitted to the hero's width by measuring the glyphs and changing the font size, never by scaling.
- **Fonts:** Bricolage Grotesque and Caveat, from Google Fonts. Pass `fontHref=""` to use the system fallbacks.
- **Images:** nine WebP files (scissors, tape roll, two tape strips, pencil, craft knife, binder clip and the two ink sketches), all original, generated for this template. They load from `assetBase`, which defaults to `https://kedhar-components.pages.dev/peelback-folio-template/`. Host them yourself by copying the folder and passing your own `assetBase`.
- **Palette:** one fixed palette (mat green, cream paper, ink, an orange accent, a mint note colour), set on the template's own root, so it looks the same on light and dark host pages and never inherits the host's text colour.
- **Reduced motion:** the preloader fades instead of peeling; no letter drop-in, no pointer drift. Sketches lift in one step once their section is reached, and the corner still toggles them.
- **Keyboard:** every control is a real button or link with a visible focus ring. The peel handle is a toggle button (`aria-pressed`), so Enter or Space lifts or lays back each sketch.

```tsx
import PeelbackFolioTemplate from "@/components/ui/peelback-folio-template"

export default function Page() {
  return <PeelbackFolioTemplate />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Height of the hero and of each pinned project stage. A definite length, never a percentage. |
| `name` | `"Kedhareswer"` | The paper letters, the logo, the about card and the footer. |
| `email` | `"kedhareswer.12110626@gmail.com"` | Every mailto link. |
| `assetBase` | the template's image folder | Where the nine images load from, ending in `/`. |
| `fontHref` | Google Fonts URL | `""` skips the fetch. |
| `preloader` | `true` | The counting sheet that peels off on arrival, once per visit (`sessionStorage` key `pb-folio-seen`). |
| `className`, `style` | | Passed to the root. |

Dependencies: React and `gsap` (for the nav).

## Licence

Peelback Folio Template is a paid template by Kedhareswer. One purchase lets one person or team use it in unlimited personal and client projects. You may change it freely. You may not resell or redistribute it, or its images, as a template, kit or component, on its own or as part of a bundle. The images were generated for this template and come under the same licence.
