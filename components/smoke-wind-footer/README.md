# Smoke Wind Footer

A black closing section whose one device is a giant KEDHAR wordmark written in smoke. The letters are the smoke itself: billowing, slowly curling upward and thinning at their tops. Move the pointer through them and it blows like wind: the smoke tears and drifts off in the direction you moved, then gathers back into the word. Above it sits one clean row (a line, the one filled CTA, the subscribe field). Below it are the link columns and the copyright.

**What the interaction is for:** the footer is the last thing a visitor sees, so the name is the thing they can touch. The first time the footer scrolls into view, the word gathers out of nothing.

**No assets, no dependencies.** React is the only import. The word is drawn once into an offscreen canvas and used as the smoke's source. A small WebGL smoke simulation (8-bit textures, so it runs on WebGL 1 everywhere) does the rest in three passes:

1. **Wind:** a velocity field carries itself and fades, and the pointer splats its own speed along the path it moved through.
2. **Smoke:** density is carried by that wind plus a curling updraft, thins out, and is fed back into the letter shapes so the word re-forms.
3. **Picture:** density turns into light, with fine moving grain.

Without WebGL it shows the still, soft lettering. Rendering pauses when the footer is off screen.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `760` | Minimum height (number = px, or any CSS length). Content that needs more grows. |
| `heading` | `"Got a project? Let's make it."` | The line beside the CTA. |
| `email` | his address | Address for the one CTA (`mailto:`). |
| `columns` | Work / Clients / Elsewhere placeholders | Link columns. Pass `[]` to hide them. |
| `onSubscribe` | none | Called with the email once the field validates. |
| `className` | none | Extra class on the root. |

## Notes

- Palette is fixed on the component (a black footer on light and dark pages alike); it uses no host colour tokens.
- `prefers-reduced-motion` runs the smoke for two seconds off screen and shows that still frame; the pointer does nothing.
- The wordmark font is a system stack (`Arial Black`, falling back to Helvetica Neue / Impact / Arial). The word is always fitted to 84% of the stage width.
- Field validation: empty and malformed addresses get an inline message (`aria-invalid` + `aria-describedby`); success is announced through a status region.
