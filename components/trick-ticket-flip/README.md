# Trick Ticket Flip

A holographic Halloween ticket on a dark drafting grid. Like a stop-motion reel, it flips through seven hand-drawn scenes:

1. Night clouds, where a ghost peeks in.
2. A jack-o'-lantern that hops.
3. A web, with a spider dropping on its thread.
4. A graveyard at dusk, with bats.
5. A black cat whose eyes follow you.
6. A dark window, with a ghost drifting past.
7. An orange close-up with a spinning swirl.

Each ticket holds for a beat and plays a two-frame gag, then hard-cuts to the next. The whole ticket sways on a slow 3D wobble, with its right side swinging toward you. The foil sheen slides across the paper with the tilt, the way real foil catches the light. The art is chalky: wobbly edges, mottled colour and paper grain. It sits in a perforated stamp window with a thin ink outline.

Point at the ticket to stop the reel and tilt the foil under your pointer. Move away and it carries on. The ticket is one link: by default, an RSVP by email.

## Usage

```tsx
import TrickTicketFlip from "@/components/ui/trick-ticket-flip"

export default function Page() {
  return <TrickTicketFlip height="720px" />
}
```

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `scenes` | `TicketScene[]` | all seven: `night`, `pumpkin`, `web`, `graves`, `cat`, `window`, `glow` |
| `lockup` | `[string, string, string]` | `["After", "open studio", "Dark"]` |
| `name` | `string` | `"Kedhareswer"` |
| `date` | `string` | `"Oct 31 · 9 pm"` |
| `guests` | `string[]` | `["Client 1", "Client 2", "Client 3"]`, printed on the stub one ticket at a time |
| `href` | `string` | a mailto link to Kedhareswer |
| `interval` | `number` | `0.2`: seconds per ticket, each with two sub-frames |
| `height` | `string` | `"100svh"`: give it a definite length |
| `className`, `style` | | passed to the root |

## Notes

- **Timing.**
  - Tickets are numbered by their position. The sway runs one full swing per reel (`interval × scenes`), so the loop closes on itself.
  - The default timing is the reference's: 0.2 s cuts, which is a fast flicker between dark and bright scenes.
  - Under `prefers-reduced-motion` it holds one still ticket. It also pauses when it's off screen or the tab is hidden.
- **Layout.** Below 640 px wide, the ticket fills the width and the foil bar lies under it.
- **Art.** Every scene is inline SVG, so the component loads no image files.
- **Palette.** The palette is fixed on the component's root, so it looks the same on light and dark pages.
- **Fonts.** Archivo Black, Fraunces and Space Mono, from Google Fonts.
- **Dependencies.** None beyond React.
