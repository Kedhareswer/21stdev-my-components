# Bubble Wire news template

A newsroom landing page for Kedhareswer where everything is drawn in code: no images, no fonts to load. Two glossy
anchors, Folio (a green newspaper) and Ping (a blue broadcast triangle), read the news in a pixel speech bubble while
the issue loads. Then the bubble's outline flies apart into the bitmap headline `[Fresh Press]`, the cloud behind it
floods the screen with the hero's cyan, and the flat sticker anchors gain their gloss on the way to their seat.

```tsx
<BubbleWireNewsTemplate height="100svh" />
```

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the scrolling page. Any definite CSS length. |
| `edition` | `"auto"` | `"auto"` follows a `.dark` ancestor; `"day"` and `"night"` force one. |
| `onSubscribe` | none | Called with a valid email from the footer form. Return `false` or throw to show the error state. |
| `onPitch` | none | Called when a reader files a headline. |
| `className` | none | Extra class on the root. |

What's on the page:

- **Hero:** the anchors stand between `[Fresh` and `Press]`; their eyes follow the pointer, a drawn globe spins, and a
  ticker drifts along the bottom (hover pauses it, drag scrubs it).
- **01 The desk:** four placeholder stories as a tablist. The anchors fly to the reading seat and change pose per story.
- **02 On the wire:** a d3-geo globe you can drag and throw; tap a pin and it turns to that dispatch.
- **03 Pitch a headline:** type a headline and it sets itself in pixels inside a bubble. Filing it adds it to the ticker.
- **Footer:** a subscribe form with inline validation, and the name drawn in pixels.

The anchors travel between sections in an arc as you scroll. The page scrolls inside its own root. The preloader plays
on every load and can be skipped with a click or any key; nothing scrolls underneath it. Under reduced motion it is a
still sticker that fades out before the hero fades in, and the flights become fades. Frames shorter than 520 px get a
compact layout that keeps the anchors in view and leaves the top-left and bottom-right corners clear.

## Dependencies

React, `gsap` (preloader and flights), `d3-geo` (the globes) and the catalogue's `pixel-headline` (the bitmap face and
the footer wordmark). Install them first.
