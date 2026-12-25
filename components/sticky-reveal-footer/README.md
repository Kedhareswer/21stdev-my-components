# Sticky Reveal Footer

A two-panel footer. The upper panel is a quiet bone sheet with link columns, a contact block, a newsletter field and one legal row. It slides away as you scroll and uncovers a lavender panel that was sitting still underneath, holding a two-line tagline and a giant drawn wordmark.

**The one device:** while the lower panel is only peeking out, the name is a monogram, `K>`. As the panel is uncovered the chevron travels to the right edge and the rest of the name, KEDHAR, appears in its wake. It is tied to the scroll (and eased), so scrolling back up closes the name again.

**No assets, no dependencies.** React is the only import. The wordmark is seven stroked SVG paths in a 100-unit cap box, so it needs no font and stays sharp at any width. The reveal itself is plain CSS (`position: sticky; bottom: 0` under an opaque panel); a small `requestAnimationFrame` loop, running only while the footer is on screen, reads how much of the lower panel is uncovered and moves the chevron.

## Props

| Prop | Default | |
|---|---|---|
| `tagline` | `["Design engineer for", "interfaces that move"]` | Two short lines at the top of the reveal panel. |
| `columns` | Work / Clients / Follow placeholders | Link columns on the upper panel. |
| `email` | Kedhareswer's address | Shown under "Get in touch"; used for the `mailto:` links. |
| `newsletterNote` | one sentence | Line above the email field. |
| `onSubscribe` | none | Called with the address once the field validates. |
| `copyright` | `"© 2026 Kedhareswer Naidu"` | Left side of the last row. |
| `revealHeight` | `"clamp(260px, 40.7cqw, 66svh)"` | Minimum height of the reveal panel (number = px, or any CSS length). Keep it shorter than the viewport, or its top can never be seen. |
| `className` | none | Extra class on the root. |

## Notes

- Put it last in the page. The reveal needs the footer to scroll inside the page or a scrolling box; an ancestor with `overflow: hidden` between the footer and its scroller stops `position: sticky`.
- The footer sizes itself from its content; it has no height prop and no percentage heights.
- Palette is fixed on the component (bone, ink, lavender, violet), so it looks the same on light and dark pages. It uses no host colour tokens.
- Sizes use container units, so it adapts to the width of its own box: five column groups on wide boxes, three then two below 900px and 560px.
- `prefers-reduced-motion`: the name is shown whole and does not animate; the panel is still uncovered by the scroll.
- Field validation: empty and malformed addresses get an inline message (`aria-invalid` + `aria-describedby`); success is announced through a status region.
- "Back to top" scrolls the nearest scrolling ancestor, or the window.
- To change the name, edit `GLYPHS` in the component: each letter is one path with its advance width.
