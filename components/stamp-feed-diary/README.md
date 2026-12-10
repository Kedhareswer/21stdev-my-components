# Stamp Feed Diary

A spiral-bound diary spread that prints its photographs. The left page is cream paper with one handwritten entry. The right page is a dark collage with a silver slot at the top. Out of that slot the diary prints photographs as perforated stamps, one ratchet click at a time. The prints file down the page like a roll. When the roll runs out, the last stamp clicks off the foot of the page and the next roll starts to peek out of the slot.

**Its job:** a personal or portfolio section that shows a body of work as a keepsake rather than a grid. As each stamp prints, the left page counts it (`no. 07 / 19`) and rolls in its date. Hover a stamp and the roll holds: the stamp lifts off the page and its date is written in by hand, with its own note under it. Click the slot (or focus the diary and press Space, Enter or the down arrow) to print the next click yourself.

The printer's clock is measured from a 24-second reference loop at 30 fps, by tracking the stamps row by row:
- the first stamp peeks out of the slot, and at 0.3 s the roll starts clicking;
- it runs fast for 17 short clicks (one every 0.25 s), then settles into longer clicks, one every 0.367 s;
- the strip keeps a near-constant pace either way, so a new stamp shows every second;
- each click is a cosine-eased move of 0.19–0.2 s.
- the roll keeps clicking until the last stamp has left the foot of the page, holds the empty page for a beat, and starts again.

```tsx
import StampFeedDiary from "@/components/ui/stamp-feed-diary"

export default function Page() {
  return <StampFeedDiary />
}
```

## Props

| Prop | Default | |
|---|---|---|
| `stamps` | 19 photographs, each with a date and a note (Project 01–19 for Client 1/2/3) | `{ src, alt, date, note }` |
| `backdrop` | a carved stone facade | The torn photo glued behind the slot |
| `note` | "for Client 1, Client 2 & Client 3" | The line under the date while the roll runs |
| `signature` | "Kedhareswer" | Foot of the cream page |
| `ctaLabel` / `ctaHref` | "write to me" / `mailto:` | The one CTA |
| `autoplay` | `true` | Run the printer on its own clock |
| `height` | `"min(100svh, 900px)"` | Any CSS length |

## Notes

- The photographs are original and generated, shared with `film-ridge-gallery-hero`. They load from `kedhar-components.pages.dev/film-ridge-gallery-hero/`. Pass your own `stamps` and `backdrop` to use yours. Stamps are graded to sepia in CSS, so any photo reads as an old print.
- Type: Nanum Pen Script from Google Fonts, linked by the component.
- Every size comes from one unit, set from the component's own box (`cqh`/`cqw`), never the viewport. On portrait frames the spread stacks: the cream page goes on top, and the binding runs across.
- The perforations are a CSS mask. The slot and the binding coils are inline SVG. There are no extra dependencies.
- Under `prefers-reduced-motion` the printer doesn't run. The diary rests with two stamps out, and Space or a click on the slot prints the next click without easing.
- The clock stops while the diary is off screen, and picks up where it left off when the tab comes back.
