# Redline Review

A portfolio set as a printed magazine about Kedhareswer, in two inks: cream paper,
ink black and one press red. Every photograph is printed live on canvas as a
halftone, a black screen at 45° and a red screen at 15° wherever the picture is
red. The press is the idea, and every section works it:

- **Preloader.** The page opens as the red plate. Crop and registration marks
  draw in and a black plate slides into register under the masthead while the
  count runs 000 → 100. Then the plate pulls in to become the cover's red panel
  and the masthead flies up into the header. It plays once; Skip, Escape, Enter
  or a click ends it; nothing scrolls underneath. Under `prefers-reduced-motion`
  it simply fades.
- **Cover.** The portrait prints in from the face outwards, its own red
  backdrop keyed out so it sits on the red panel. Hover it with a printer's loupe.
- **Selected work.** Two proofs. Hover or focus pulls a finer screen and closes
  the crop marks.
- **From the desk.** A numbered contents column; open a note and its picture is
  printed under a red wipe.
- **Motion.** A red banner hangs in a printed arch and moves like cloth under
  the pointer.
- **Letters.** Client letters marked up in red pen. Hover or tap one, or
  "Accept all edits", and the text resets itself.
- **Subscribe.** A reply card with a perforated stamp; file it and it tears off
  along the perforation.
- **Footer.** The catalogue's `halftone-wordmark-footer`, recoloured to paper.

## Usage

```tsx
import RedlineReviewTemplate from "@/components/ui/redline-review-template"

<RedlineReviewTemplate />
<RedlineReviewTemplate height="720px" issue="27" email="you@you.dev" onSubscribe={(e) => save(e)} />
```

The template is its own scroller: give it a definite `height` (default
`100svh`). Every rule is scoped to `.rr` inside the component's own `<style>`;
no Tailwind utilities are needed.

## Props

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the page. Must be a definite length. |
| `issue` | `"26"` | Issue number on the cover; the reply card asks for the next one. |
| `email` | his address | The footer's "Write in" mailto link. |
| `onSubscribe` | — | Called with the address when the reply card is filed. |
| `className` | — | Extra class on the root. |

## Dependencies

- `@/components/ui/halftone-wordmark-footer` (from this catalogue) for the footer.
- Fonts: Inter Tight, Newsreader and Caveat from Google Fonts, injected once.
- Photos: catalogue images already hosted on `kedhar-components.pages.dev`
  (served with `Access-Control-Allow-Origin: *`, so the canvas can read them).
