# Glowing Feature Cards

Four tall black feature cards, each holding one large shape made of light. The shape keeps turning into the next picture of its feature:

1. **Motion interfaces:** an ease-in-out ribbon, a loader ring, a spring.
2. **Document answers:** an open book, a page with the answer lit up, a reply.
3. **Paper search:** three sources gathering into one list, the ranked list, a lens.
4. **Data notebooks:** bars, a ring chart, a landscape.

All twelve shapes are made from the same 72 sheets of light, so every change is a real morph, not a crossfade.

- **Input:** pass over a card and its shape changes; move quickly and the sheets are stirred. Click or tap to open it: the card grows, the others make room, and the detail rises above the link. Left alone, each card changes by itself every few seconds.
- **Keyboard:** Tab or the arrow keys to move between cards, Enter to open, Escape to close.
- **Layout:** four across in a wide box, two by two in a square or tall one. The light keeps clear of the words at every size.
- **Reduced motion:** one still shape per card, no morphing. Cards still open and close.
- **No WebGL2:** four plain SVG drawings, one per card.

One WebGL2 canvas sits behind all the cards and stops when they are off screen. No dependencies, images or fonts.

## Props

| Prop | Default | |
|---|---|---|
| `items` | four sample features | `{ title, line, detail, href?, linkLabel?, art? }[]`, one to eight |
| `height` | `100svh` | Any CSS length |
| `label` | `What Kedhareswer builds` | Accessible name of the section |
| `className` | | Added to the root |

`art` picks the family of shapes: `motion`, `answers`, `search` or `data`. Left out, it follows the card's position in that order. Two-word titles sit best. The link at the foot only shows when `href` is set.
