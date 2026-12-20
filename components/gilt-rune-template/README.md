# Gilt Rune Template

A one-page portfolio for Kedhareswer, grown out of `gilt-rune-preloader`. It opens on live WebGL ink (black, ash, oxblood and bone clouds) where a dashed gold crosshair draws out and a single spark inscribes KEDHAR in worn rune lettering while a counter runs to 100. Then the preloader becomes the hero: the counter leaves, the wordmark grows to span the page, the crosshair's horizontal arm settles into the hero's baseline and its vertical arm shrinks to a tick above the lede, and the nav and copy arrive in staggered beats. There is no cut and no second screen.

The same material carries down the page:

- **About:** as you scroll, the spark runs along dash-dot gold rules under the statement and gilds each word from ash to gold. A finished line's rule steps back, so only the line being written stays bright.
- **Work:** each project is a plate of the same ink in its own weather (oxblood smoke, ash and bone, embers in the dark), with its title inscribed in rune letters as it comes into view. The ink sits deeper than the gold and drifts against the scroll. Hover or focus burns the inscription away and writes it again, then a light under the gold follows the pointer along the line. Each project carries one line of copy (`note`).
- **Contact:** a two-line close whose gold second line is the link to write to him, link columns, and a giant KEDHAR wordmark that writes itself when reached. The pointer burns its strokes, and they re-gild behind it.

One spark lights the shared ink everywhere: the hero's writing spark, then the pointer, then whatever is being inscribed.

```tsx
import GiltRuneTemplate from "@/components/ui/gilt-rune-template"

<div className="w-full">
  <GiltRuneTemplate height="720px" />
</div>
```

- **No dependencies beyond React.** The ink is a WebGL fragment shader in the file. The lettering is drawn on 2D canvases from hand-built stroke data and worn with a baked noise tile. Type is system Palatino and system monospace. No fonts, images or network requests.
- **Props:** `height` (hero height, default `100svh`; pass a px length inside a fixed frame), `intro` (play the preloader, default `true`), `wordmark` (A to Z, 0 to 9 and spaces, default `KEDHAR`), `name`, `email`, `lede`, `statement`, `projects` (`{ title, client, kind, note?, year, href? }[]`), `className`.
- **Reduced motion** skips the intro and every animation, and shows each section finished.
- **Colours** are set on the component's own root, so a light or dark host page makes no difference.
- **Phones:** the nav collapses to a Menu button that opens a full-screen dialog (Escape closes it and focus returns to the button).
