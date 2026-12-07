# Tessel Desk Template

A one-page landing template for Kedhareswer, design engineer. It is a warm cream page inside a thick vermilion frame, and every section moves.

- **Preloader.** The four Tessel tiles fly in and lock together on a vermilion field. A tile bar fills and a mono counter runs 000 to 100 (it holds at 86 until the page and its fonts are ready, and shows for at least 2.4 s). At 100 the mark flies into the nav logo. The field then opens from the centre until only the page's own frame is left, and the hero plays its entrance. Reduced motion skips it.
- **Strip and nav.** A mint booking strip, then the Tessel mark, four mono-caps section links and one filled *Book a call* button. The nav sticks to the top, and one red marker slides between the links to the section you are reading (`aria-current`, mirrored in the phone menu). *Its job: you always know where you are on a long page.* On phones the links fold into a menu: Escape closes it and focus goes back to the button.
- **Hero.** The headline arrives in staggered beats. A perspective room draws itself behind it. Four ghost panels float and drift with the pointer at two depths. A live work queue slides up row by row, and its flagged item cycles from *waiting on your sign-off* to *applying your note* to *shipped*, while the next item starts. The flagged row carries a real **Sign off** button. Press it and the row moves on at once, ships as *signed off by you*, and stays that way. *Its job: the visitor feels how a project moves in one click, which a static screenshot can't show.* The queue never changes under a resting pointer or a focused key, and rows keep their height in every state.
- **Clients.** A masked marquee of Client 1/2/3 and Project 01/02 placeholders. It pauses on hover.
- **Statement.** A large paragraph that inks in word by word as you scroll, with damped (frame-rate independent) easing.
- **Flow diagram.** Three briefs feed the Tessel hub, which branches to four results: Design, Build, Motion, Ship. The connectors are measured from the real card edges and draw themselves in order. The hub pops in, pulses travel along every wire, the results tick off, and hovering a card lights its wire. On phones the diagram stacks vertically and the wires follow.
- **Steps.** Four columns with thin-line icons that draw on arrival. A red rail fills across their tops as you scroll (damped, not tied to the frame rate), and each step's label lights with a red tile when the rail reaches it. *Its job: the four moves read as a sequence, not four equal boxes.* The *Read* ring turns slowly, and the *Build* layers part on hover.
- **Numbers.** 71%, 4 min and 38 count up as a hatched vermilion curve wipes in behind them.
- **Questions.** An accessible accordion (`aria-expanded`, regions) with eased height and a staggered answer fade.
- **Closing call.** A peach glow that follows the pointer over a dotted field.
- **Footer.** Four link columns, the contact email and a base line.

Every button presses in slightly on tap. Everything is inline SVG and CSS, and nothing is fetched. `prefers-reduced-motion` stops the loops, the pulses and the parallax, and shows every reveal at once.

```tsx
import TesselDeskTemplate from "@/components/ui/tessel-desk-template"

export default function Page() {
  return <TesselDeskTemplate />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Minimum height of the hero. Use a definite length, never a percentage. |
| `brand` | `"Tessel"` | Wordmark in the nav and footer. |
| `name` | `"Kedhareswer"` | Used in the hero line, the statement and the footer. |
| `email` | `"hello@example.com"` | Every *Book a call* button and the footer link use it (as `mailto:`). |
| `preloader` | `true` | Play the opening preloader. Set `false` to show the page at once. |
| `className`, `style` | | Passed to the root. |

The palette is fixed on the root as `--td-*` custom properties, with a dark set under `.dark`. Nothing inherits colour from the host page.

## Dependencies

`react` only.
