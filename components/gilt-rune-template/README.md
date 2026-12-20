# Gilt Rune Template

A one-page portfolio for Kedhareswer, grown out of `gilt-rune-preloader`. It opens on live WebGL ink (black, ash, oxblood and bone clouds) where a dashed gold crosshair draws out and a single spark inscribes KEDHAR in worn rune lettering while a counter runs to 100. Then the preloader becomes the hero: the counter leaves, the wordmark grows to span the page, the crosshair's horizontal arm settles into the hero's baseline and its vertical arm shrinks to a tick above the lede, and the nav and copy arrive in staggered beats. There is no cut and no second screen.

The page has one job: someone hiring a motion UI developer should see three of his pieces moving within seconds of the hero, then write to him. The opening is already one of his pieces. Below it:

- **Work:** comes straight after the hero. Each plate first shows the ink with the project's title inscribed in rune letters. Then the ink burns open from the centre, behind a ragged gold rim, onto the real work playing as a muted loop. The defaults are three of his own published components, recorded from the workshop: a preloader, a landing hero and a footer, in the order the lede names them (how a site opens, greets you and says goodbye). The recordings show only the effect: the pieces' own buttons and small copy were hidden while recording. A loop plays only while its plate is on screen, and loads a screen and a half ahead. Labels stay as placeholders (Project 01, Client 1). A project with no `video` or `poster` keeps its inscription instead of burning open.
- **Closing:** one scene ends the page. Its headline is the offer (`statement`, default "Tell me which moment your site is missing."). When it comes into view, the spark draws a gold rule under the marked phrase (`statementMark`) and those words turn gold as it passes. Then the same spark drops in one arc to the first stroke of WRITE TO ME (`closing`) and inscribes it. The inscription is the mail link, with a quiet line under it that says so. The pointer burns its strokes and they re-gild behind it.
- **Footer row:** last, under the inscription, one hairline row: the address (click to copy), 21st.dev, GitHub, the year and Back to top. On a phone it is two lines.
- **Nav:** over the hero it is a quiet row: the rune K and the name on the left, Work and "Write to me" in gold on the right. Once the hero has scrolled away, the row closes into a dark capsule at the right: its words leave first, then it narrows into a label of what you are looking at (01 Preloader, 02 Landing hero, ...) next to the rune K in a dash-dot gold ring that fills as you read. The capsule resizes to each label as you scroll. It opens a full-screen menu that lists the work with a still of each piece, the current one in gold, and ends in "Write to me".

One spark lights the shared ink everywhere: the hero's writing spark, then the pointer, then whatever is being inscribed.

```tsx
import GiltRuneTemplate from "@/components/ui/gilt-rune-template"

<div className="w-full">
  <GiltRuneTemplate height="720px" />
</div>
```

- **No dependencies beyond React.** The ink is a WebGL fragment shader in the file. The lettering is drawn on 2D canvases from hand-built stroke data and worn with a baked noise tile.
- **Network:** the text face is Newsreader from Google Fonts (SIL Open Font License), with Palatino and Georgia as fallbacks. The work loops (`work-01.mp4` to `work-03.mp4`, 0.8 to 2.5 MB, 1440 × 810, H.264) and their stills (`.webp`) load from `https://kedhar-components.pages.dev/gilt-rune-template/`. Point each project's `video` and `poster` at your own files.
- **Props:** `height` (hero height, default `100svh`; pass a px length inside a fixed frame), `intro` (play the preloader, default `true`), `wordmark` (A to Z, 0 to 9 and spaces, default `KEDHAR`), `name`, `email`, `lede`, `statement`, `statementMark`, `projects` (`{ title, client, kind, note?, year, href?, video?, poster? }[]`), `closing`, `className`.
- **Reduced motion** skips the intro and every animation, shows each section finished, and shows each project's still instead of its loop.
- **Colours** are set on the component's own root, so a light or dark host page makes no difference.
- **Phones:** the nav is the capsule from the start, and it opens the same menu dialog (Escape closes it and focus returns to the capsule).
