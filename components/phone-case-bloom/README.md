# Phone Case Bloom

Six phones in graphic cases, held like a hand of cards on a black field. They bloom open into a six-petal flower, drift, whip round and fold shut into a single stack. The stack holds for a beat with one case on top, rocking so its edge catches the light, then blooms open again. Every fold lands a different case on top, and the corner caption names it.

What it's for: a portfolio or product header that shows a set of pieces as physical objects instead of a grid of thumbnails. The fold gives every piece its moment on top, without a carousel.

```tsx
import PhoneCaseBloom from "@/components/ui/phone-case-bloom"

export default function Page() {
  return <PhoneCaseBloom height="100svh" />
}
```

## Interaction

- **Pointer:** the whole hand tilts toward the pointer, and the phone under it lifts out of the hand.
- **Click, tap or Enter on a phone:** it lands on top at the next fold. If the whip hasn't started yet, that's this fold; otherwise the one after. The caption shows "Next on top" until it lands.
- **Pause button** (top right): stops and restarts the loop.
- **Reduced motion:** the flower stands still, open. Choosing a phone brings it to the top.

## Loop

The loop has two halves of 3.4 s. Each half runs:

1. **Hold, 0.35 s:** a single stack, rocking on its long axis.
2. **Bloom, 0.78 s:** the stack fans open counter-clockwise like a hand of cards, then spreads into a full flower.
3. **Drift:** the flower turns slowly.
4. **Whip:** the flower spins up, counter-clockwise only. Mid-spin the next case moves to the top of the order. Phones that cross pass through each other in depth; nothing is swapped.
5. **Fold, 0.82 s:** the flower closes onto that case and lands upright as the next stack.

The timing is a pure function, `pose(u, from, to)`, so it can be tested without a browser. The loop sleeps when the component is off-screen or the tab is hidden.

## Props

| Prop | Type | Default |
|---|---|---|
| `cases` | `{ title, client }[]` (six) | Project 01–06 for Client 1–3 |
| `name` | `string` | `"Kedhareswer · interfaces"` |
| `headline` | `[string, string]` | `["Six projects,", "one pocket."]` |
| `cta` | `{ label, href }` | "Start a project", a mailto link |
| `height` | CSS length | `"100svh"` |
| `className`, `style` | | |

The case art is fixed: a two-line "Kedhar Studio®" mark with a barcode on black, a big "01" on red, a halftone dot grid on bone, a giant stencilled "07" on black, a red case with a fine dot texture and a dot-matrix "26", and a sideways "Kedhar®" on bone. Wordmarks are SVG text in the system Helvetica/Arial stack, the numerals come from a small stroke alphabet, and every case carries a fixed matte grain. It needs no font files or images.

The ring is one flat layer ordered by z-index, so phones never slice through each other in 3D. In the open flower the overlap runs all the way round, so the phone on top is clipped where the last phone of the ring lies over it.

## Install notes

- React only, no other dependencies. Uses no fonts or images: the text uses the system UI stack.
- The palette is fixed on the component's own root (black field, red, bone and graphite cases), so it looks the same on light and dark host pages.
- Sizes are in container units (`cqmin`), so the hand scales with the component, not the window. Give it a definite `height`.
- The flower sits right of centre on wide frames and above the copy on tall ones. The copy stays bottom-left and the caption top-right.
