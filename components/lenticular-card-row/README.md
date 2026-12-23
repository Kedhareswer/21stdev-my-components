# Lenticular Card Row

A sliding row of flat, ribbed cards. Each card holds two pictures and turns from one to the other, rib by rib, as it passes the middle: a lamp switches on, a snowy peak turns to sunset. The cards stay flat; nothing tilts.

- **Drag, click or slide.** Drag the row, click a side card to bring it in, use the arrow keys, or let it advance on its own. Autoplay waits while someone is using it.
- **Clean at rest.** The ribs only mix two pictures while the row is moving. A resting card shows one picture.
- **Reduced motion:** no autoplay, and cards change at once.
- **Without WebGL2** it shows a plain row of the second pictures.

```tsx
import LenticularCardRow from "@/components/ui/lenticular-card-row"

<LenticularCardRow height={720} />

<LenticularCardRow
  heading="Selected work"
  cards={[
    { image: "/lamp-off.webp", altImage: "/lamp-on.webp", title: "Project 01", note: "Client 1", href: "/work/one" },
    { image: "/day.webp", altImage: "/dusk.webp", title: "Project 02", note: "Client 2" },
  ]}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `cards` | five cards | Up to eight; the row loops |
| `heading` | "Kedhareswer, selected work" | An empty string hides it |
| `interval` | `2.6` | Seconds between slides; `0` turns autoplay off |
| `background`, `ink` | `#edf0f2`, `#16171b` | Page and text colour (hex) |
| `height` | `"100svh"` | |

Each card takes `image`, `altImage` and `title`, plus optional `note` and `href` (makes the caption a link). Use portrait 3:4 pictures; others are cropped to fit. Pairs with the same framing, such as a lamp off and on, look best. Images from another domain must send CORS headers, because they are drawn with WebGL2.

React only. Font: Archivo, from Google Fonts.
