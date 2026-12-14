# Still Point template

A landing page for Kedhareswer, an AI interface designer, built around one image: a lone figure standing still at
the centre of a vast stippled spiral on a cream plain under an ultramarine sky. Everything is drawn in code (WebGL point
sprites for the hatching, a 2D canvas for the ground and sky, SVG for the figure). No images.

```tsx
<StillPointTemplate height="100svh" />
```

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the scrolling page. Any definite CSS length. |

What's on the page:

- **Preloader:** "Finding the still point". Seen from straight above, the spiral unwinds out from a single dot while a
  counter runs to 100. Then the camera tilts down into true perspective, the dot stands up as the figure, and the
  headline, buttons and client row build in over the same disc. It plays once, has a "Skip intro" button (Escape works
  too), and nothing scrolls underneath it.
- **Hero:** the rings keep turning slowly around the still figure. Move the pointer over the plain to stir an eddy in
  the hatching; click it to send a ripple out through the rings.
- **Agent:** a chat card with wires that radiate out to question pills on the left and result pills on the right. Tap a
  question (or type your own) and a pulse runs down its wire into the card, the agent types, answers, and lights the
  matching result pill.
- **Work:** three projects drawn by 2,400 particles on a blue stage. Pick one and the particles swirl and re-form into
  it (a phone, a dashboard, a type specimen). It autoplays until you choose.
- **Footer:** a smaller spiral with the name sunk into its horizon. Drag across it (or use the arrow keys, it is a
  slider) to wind the spiral; wind it all the way and the name rises out of the disc and the inbox opens. Email link
  with copy button and a live IST clock.

Under reduced motion the preloader is a still frame that fades out, the spiral stops turning and the particles settle
without the swirl. Frames shorter than 520 px get a compact hero.

The only dependency is React. The component adds a `<link>` for the Instrument Sans font from Google Fonts.
