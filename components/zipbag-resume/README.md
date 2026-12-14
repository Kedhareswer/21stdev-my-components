# Zipbag Resume

A CV packed into a clear press-seal bag on a dark desk. The intro drops every
piece into the open bag (ID card, education ticket, work sheet, toolkit panel,
holographic mark, labels) and runs the slider shut. Then it is a toy:

- **Unzip it.** Drag the zip pull across, press the button, or tap the bag. The
  plastic slackens, the pieces lift out and, on wide frames, spread across the
  desk either side of the empty bag while the camera pulls back.
- **Move things.** Every piece can be dragged and stays where you drop it.
- **Read things.** Tap a piece (or focus it and press Enter) to bring it up
  close, upright, never past 1:1. Tap anywhere or press Escape to put it back.
- **Pack it up.** Zip it back: the pieces travel home, slip under the plastic,
  and the slider seals the bag.

The creases in the plastic are painted once into a canvas and catch a soft light
that follows the pointer; the holographic card and sticker shift hue with it.
On touch screens the bag opens itself a few seconds after the intro if nobody
has touched it. Under `prefers-reduced-motion` it starts sealed, with no intro,
and every move is instant.

The QR on the ID card is real and scannable (the encoder from
`flatlay-resume-board`). No image files, no icon set, no dependency beyond React.
Type is Rubik, Montserrat, Chakra Petch and Caveat from Google Fonts.

## Usage

```tsx
import ZipbagResume from "@/components/ui/zipbag-resume"

<ZipbagResume />
<ZipbagResume photo={headshotUrl} height="720px" />
<ZipbagResume name="YOUR NAME" role="PRODUCT DESIGNER" portfolioUrl="https://you.dev" email="you@you.dev" />
<ZipbagResume defaultOpen />
```

Every rule is scoped to `.zb-*` inside the component's own `<style>`; no
Tailwind utilities are needed.

## Props

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the piece. Must be a definite length. |
| `name` / `role` | `KEDHARESWER` / `DESIGN ENGINEER` | The ID card's name and spaced subtitle. |
| `bio` | three lines | Three short upper-case lines on the card. |
| `photo` | — | Portrait for the card. Omit it for a monogram block. |
| `portfolioUrl` | `https://kedhar.pages.dev` | Encoded into the QR and linked. |
| `profileUrl` | `https://21st.dev/@kedhareswer` | The first contact row. |
| `email` | his address | Used only in the "Say hello" mailto link. |
| `clients` | Client 1/2/3 | Three rows: `name`, `from`, `to`, `role` (two lines), `notes`. |
| `defaultOpen` | `false` | Skip the packing intro and open straight away. |
| `className` | — | Extra class on the root. |

The demo's portrait is the same 7 KB data-URI headshot as `flatlay-resume-board`'s demo.
