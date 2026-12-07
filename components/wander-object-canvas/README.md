# Wander Object Canvas

A product or object browsing section with two ways of looking at the same things.

**Its job:** a flat grid makes every object equal and asks you to read it. Here you browse by curiosity first, handling a table of objects that is bigger than the frame, and one control turns that same table into a grid you can compare, without losing your place.

- **Wander:** drag the field (mouse, touch or pen) and it carries on with inertia. Nearer objects slide further than far ones, and whatever is under the pointer lifts a little and shows its name and number. The wheel or trackpad pans too, and hands the scroll back to the page at an edge. Arrow keys pan, and every tile is focusable; focusing one pans it into view.
- **Scan:** the same tiles travel into one aligned grid, largest cells that fit the frame, each with its name and number.
- **The morph:** every frame, each tile's rect in both layouts is computed and the tile is laid out between them (real size, never a scaled bitmap). Each tile has its own eased progress, started later the further it is from the toggle, so the change ripples out from the control. Switching back mid-way reverses from wherever each tile is.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"min(100svh, 900px)"` | A definite length. |
| `eyebrow` | `"Kedhareswer, design engineer"` | |
| `title` | `"Things I keep \|on the table"` | Text after `\|` is italic. |
| `objects` | 14 still-life objects | `{ name, image, w, h, foot, alt }`. `w`/`h` are the image's natural size, `foot` the left/right edge of the object where it meets the table (for its contact shadow). All images share one scale: a 310 px wide tile shows them at their natural size. |
| `cta` | `{ label: "Start a project", href: "#contact" }` | The one filled button. |
| `defaultMode` | `"wander"` | `"scan"` opens on the grid. |
| `assets` | `https://kedhar-components.pages.dev/wander-object-canvas/` | Base URL of the images. |

## Notes

- No dependencies beyond React. Fonts: Instrument Serif and Geist from Google Fonts.
- Images are original: one generated still-life sheet, cut out by connected component (one alpha component each), served as transparent WebP at their natural size. On screens above 1× the largest wander tiles draw the pictures slightly above their natural pixel size.
- `prefers-reduced-motion`: no build-in, no inertia or lift, and the mode switch is instant.
