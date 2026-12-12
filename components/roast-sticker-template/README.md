# Roast Sticker Template

A one-page portfolio for a design engineer who reviews interfaces bluntly. Its mascot is a grumpy owl in an orange scarf.

- The hero is a phone with a task list. Ticking a task changes everything around it.
- Below the hero are a two-phone "story" section, a 12-tile bento of the services, and a footer with a giant wordmark.

```tsx
import RoastStickerTemplate from "@/components/ui/roast-sticker-template"

export default function Page() {
  return <RoastStickerTemplate name="Kedhareswer" email="you@example.com" />
}
```

## Props

| Prop | Default | |
| --- | --- | --- |
| `height` | `"100svh"` | Minimum height of the hero (number = px). Use a px value inside fixed frames. |
| `name` | `"Kedhareswer"` | Used in the nav, the notifications and the footer credit. |
| `email` | his address | Every "Book a roast" and mail link opens a mail to it. |
| `fontHref` | Inter Tight + Gochi Hand | Stylesheet URL; pass `""` to load fonts yourself. |
| `intro` | `true` | Plays the preloader (once per visit). `false` starts on the finished hero. |
| `className`, `style` | | On the root. |

## Preloader

Its job: introduce the brand mark, then hand it to the page.

1. The nav logo (the orange owl tile) is laid out large. It morphs in from a circle to its rounded square.
2. While the hero's images load and decode, the owl runs through its faces: skeptic, furious, proud, then grumpy. Each face changes at the peak of a small squash, so two faces never blend.
3. The name rises letter by letter.
4. The tile and the name then fly into the nav logo and the name in the nav. The tile has the logo's crop and radius ratio, so its last frame is the logo.
5. The cover lifts, and the hero builds in once the name has passed above the headline.

Other behaviour:
- It plays once per visit (`sessionStorage`). A click or any key skips straight to the flight.
- The page doesn't scroll while it runs.
- Under `prefers-reduced-motion`, it is a short fade.
- `intro={false}` turns it off.

## Interactions

- **Tick a task in the phone.** Its job: make the page react to the visitor.
  - The owl changes face (grumpy → proud; furious if you untick).
  - The speech bubble swaps its line.
  - The flames flare.
  - A new roast drops into the review notes, and the widget's dots and the green ring fill.
  - If nobody touches anything, the first task ticks itself once after a few seconds, so the effect is seen.
- **Pointer parallax on the stickers.** Its job: give the hero depth. Each sticker drifts at its own depth, and the phone tilts toward the pointer. This only applies on mouse devices.
- **Scroll scenes.** Its job: walk through the two ways to brief him.
  - The camera's viewfinder brackets close.
  - The found-screen rows stagger in, and the brief types itself out.
  - The bento tiles rise in sequence, and the footer owl rises and turns toward the pointer.
  - All scroll input is lerped.
- **Review moods (radio group), hover lifts and press feedback.** Their job: make the bento feel like real UI. Moods are keyboard-reachable; hovers are gated to mouse devices.

## Motion notes

- Easing is `cubic-bezier(.23,1,.32,1)` throughout. Presses run 160 ms at `scale(.97)`.
- New notes wait 120 ms, so the stack makes room before they drop in.
- Owl faces change at the peak of a squash and never crossfade, because two different faces would blend.
- A fast second tick replaces the running squash rather than stacking on it.
- `prefers-reduced-motion` keeps the opacity changes and drops the movement.

## Notes

- The palette is fixed and always dark, set on the component's own root, so it looks the same on light and dark host pages.
- The small grey line above the headline is kept on purpose: it states availability, and the layout calls for one.
- Images load from `https://kedhar-components.pages.dev/roast-sticker-template/`. They are original art generated for this template.
- No dependencies beyond React.
