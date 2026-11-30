# plush-thanks-contact

A closing "THANKS!" slide. At rest it is plain flat lavender type on deep navy. **Every letter is its own hover target**: point at the T and only the T deflates and comes back as a puffy quilted plush T; point at the A and only the A does. Sweep across the word and the letters puff up one after another, each settling back to flat type a moment after the pointer leaves it.

Some letters bring a friend: a peel-back starburst on the T, an "Awe Some" sticker and a padded charm on a chain on the H, a googly-eye sticker on the "!" that follows the pointer, and floating plush stars, a fuzzy bolt and an inflatable cursor with the A, N, K and S. Press a plush letter and it boings; sticker corners peel back on hover.

Touch: tap a letter to puff it. Keyboard: focus the word and press Enter / Space to puff every letter.

```tsx
import PlushThanksContact from "@/components/ui/plush-thanks-contact"

export default function Page() {
  return <PlushThanksContact height={760} />
}
```

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `height` | `number \| string` | `"100svh"` | Definite height of the slide (px number or any CSS length). |
| `items` | `{ label, value, href? }[]` | Studio: Kedhareswer | Small lines in the bottom-left corner (bottom-centre on a phone). |
| `email` | `string` | `""` | Adds an "E-mail" item with a `mailto:` link. |
| `linger` | `number` | `900` | How long (ms) a letter stays plush after the pointer leaves it. Use a large number to keep them plush. |
| `puffed` | `boolean` | uncontrolled | `true` forces every letter plush (e.g. for a cover), `false` keeps them flat. |
| `className` | `string` | | Extra classes on the root. |

## Notes

- **No dependencies** beyond React. The plush art is inline WebP (generated, cut out on alpha), the stickers are SVG, and the palette is CSS variables set on the component's own root, so it looks the same on a light or dark host page and fetches nothing.
- **Layout** fits a 16:9 composition inside any landscape frame and switches to a stacked phone layout when the frame is taller than it is wide (container queries).
- Each plush letter is a bit bigger than its glyph, so a puffed letter leans on its neighbours, as in the print it is based on.
- **Reduced motion**: a letter swaps with a quick fade (flat glyph out, then plush in, never both at once), with no bobbing, parallax, springs or blinking.
- Pauses its idle animation when scrolled off screen.
