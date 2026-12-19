# Smoke Shard Footer

A black closing section whose one device is a giant KEDHAR wordmark lettered as bright, faceted shards that give off smoke. Thin curling ribbons and a soft veil rise off the letters, short streaks trail sideways from their edges, and a few embers drift up. Above it sits one clean row (a line, the one filled CTA, the subscribe field); below it, the link columns and the copyright.

**What the interaction is for:** the footer is the last thing a visitor sees, so the name is the thing that moves. The first time the footer scrolls into view the smoke gathers and the letters condense out of it. Moving the pointer over the wordmark stirs the smoke around it (speed-scaled, damped on time).

**No assets, no dependencies.** React is the only import. The word is drawn once into an offscreen canvas (red channel: the letters; green channel: a wide soft copy that feeds the smoke) and uploaded as a texture. One WebGL fragment shader does the rest, animating only uniforms. Without WebGL it shows the still lettering. Rendering pauses when the footer is off screen.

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
- `prefers-reduced-motion` shows one still, complete frame.
- The wordmark font is a system stack (`Arial Black`, falling back to Helvetica Neue / Impact / Arial), so letter widths vary slightly by platform; the word is always fitted to 84% of the stage width.
- Field validation: empty and malformed addresses get an inline message (`aria-invalid` + `aria-describedby`); success is announced through a status region.
