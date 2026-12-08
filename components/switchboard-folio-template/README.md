# Switchboard Folio Template

A one-page landing template for Kedhareswer, design engineer. The hero is the work itself: a cobalt field of live toggle switches, edge to edge, and the name is spelled by the switches that are on.

- **Hero: the switchboard.** Thousands of real toggles drawn on a canvas, one per cell, in hand-drawn letters (7 × 11 switches each, two-switch strokes). The field powers up in a diagonal sweep, then the name flips on in a wave from left to right, and only then does the copy rise in, in staggered beats. Switches lean towards a mouse. Press and drag flips them like a paint tool: start on an off switch and you draw, start on an on switch and you erase. On touch, a tap flips a small cross. *Its job: in the first second the visitor touches the thing a design engineer makes, small controls that feel right, instead of reading a claim about it.* What you flip stays flipped, so the board becomes yours. A slow diagonal front leans across it every 9 s so it never sits dead.
- **Quiet zones.** The board leaves every cell under the copy empty (measured from the real boxes, plus most of a cell of padding). So no text ever sits over a moving switch, and contrast is the flat cobalt. On phones the zones run edge to edge, and the name stacks on two lines.
- **Header.** The logo plus three links, nothing else. In short frames such as 21st's preview, the logo moves to the right with the links, so nothing sits under the preview toolbar.
- **Work.** Two projects shown as live interfaces, not screenshots. Project 01 is a checkout whose pay button collapses into its own spinner and comes back as the receipt (*its job: shows one-press feedback that a still can't*). Project 02 is a dashboard line with a scrubber that follows the pointer, eased, and also works with the arrow keys as a real slider (*its job: proves the "read at a glance" claim in your hand*).
- **How a project runs.** Three rows. As you scroll, each one unfolds its detail and switches its own toggle on, with damping (frame-rate independent, τ 0.45 s).
- **Contact.** The address, large, and a row of switches that flips on in a wave when it arrives.
- **Footer.** Name, links and back to top.

Four type sizes on the whole page: 13 px mono meta, 17 px body, a heading size and the closing address. The fonts are Funnel Display, Funnel Sans and Martian Mono, loaded from Google Fonts; pass `fontHref=""` to use the system fallbacks. The board waits up to 1.6 s for the fonts, so it is laid out once around the real type. `prefers-reduced-motion` shows the board and the copy at once and turns off the lean and the sweep.

```tsx
import SwitchboardFolioTemplate from "@/components/ui/switchboard-folio-template"

export default function Page() {
  return <SwitchboardFolioTemplate />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Minimum height of the hero. A definite length, never a percentage. |
| `word` | `"KEDHAR"` | What the board spells, using the letters it knows: K E D H A R. |
| `name` | `"Kedhareswer"` | Logo, the h1's text name and the footer. |
| `email` | `"hello@example.com"` | Every mailto link. |
| `fontHref` | Google Fonts URL | `""` skips the fetch. |
| `className`, `style` | | Passed to the root. |

No dependencies beyond React. Nothing is fetched except the font stylesheet.
