# Smoke Wind Footer

A black closing section whose one device is a giant KEDHAR wordmark written in smoke. The letters are the smoke itself: billowing, slowly curling upward and thinning at their tops. Move the pointer through them and it blows like wind: the smoke tears and drifts off in the direction you moved, then gathers back into the word. The footer reads top to bottom: a two-line headline whose second line is the call to action (a `mailto:` link), the subscribe pill with its button inside, and three short link columns beside them; then one hairline row with the copyright and Back to top; then the word, last, sitting on the bottom edge so its smoke rises up into the footer. Any extra height goes into that head room.

**What the interaction is for:** the footer is the last thing a visitor sees, so the name is the thing they can touch. The first time the footer scrolls into view, the word gathers out of nothing.

**No assets, no dependencies.** React is the only import. The word is drawn once into an offscreen canvas and used as the smoke's source. A small stable-fluids solver in WebGL does the rest, every frame:

1. **Swirl:** the curl of the velocity field is fed back (vorticity confinement), so the smoke keeps forming fine curls.
2. **Forces:** loose smoke is buoyant and rises; the letter edges shimmer and release wisps; the inside of the letters stays calm so the word reads; the pointer adds wind along the path it moved through.
3. **Pressure:** a divergence-free projection (20 Jacobi steps), which is what makes the smoke roll and billow instead of smearing.
4. **Advection:** velocity and smoke are carried along the flow and slowly thin out.
5. **Feed:** the letter shapes keep feeding smoke, so the word re-forms after a gust.
6. **Picture:** density turns into light, shaded by its own gradient so the smoke has volume.

It needs half-float render targets (WebGL 2, or WebGL 1 with `OES_texture_half_float`). Without them it shows the still, soft lettering. Rendering pauses when the footer is off screen.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `760` | Minimum height (number = px, or any CSS length). Content that needs more grows. |
| `heading` | `"Need an interface that moves?"` | First line of the headline. |
| `cta` | `"Start a project with me."` | Second, tinted line: the call to action, a `mailto:` link. |
| `email` | his address | Address the call to action writes to. |
| `columns` | Work / Clients / Elsewhere placeholders | Link columns. Pass `[]` to hide them. |
| `onSubscribe` | none | Called with the email once the field validates. |
| `className` | none | Extra class on the root. |

## Notes

- Palette is fixed on the component (a black footer on light and dark pages alike); it uses no host colour tokens.
- `prefers-reduced-motion` runs the smoke for three seconds off screen and shows that still frame; the pointer does nothing.
- The wordmark font is a system stack (`Arial Black`, falling back to Helvetica Neue / Impact / Arial). The word is always fitted to 84% of the stage width.
- Field validation: empty and malformed addresses get an inline message (`aria-invalid` + `aria-describedby`); success is announced through a status region.
