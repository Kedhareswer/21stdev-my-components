# Jelly Glass Footer

A black, film-grain closing section with a giant KEDHAR wordmark lettered like cast jelly glass: wonky chunky capitals, a lumpy translucent body, cream rim light on the lit edge, an orange bounce on the far edge, a deep teal core and a four-point yellow star.

**No assets, no dependencies.** React is the only import. Every texture is drawn in the component file: the letters are stroked SVG paths run through one lighting filter (displacement, blurred height map, diffuse and specular light, rim lights, grain), and the page grain and vignette are inline SVG data URIs and gradients.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `760` | Minimum height (number = px, or any CSS length). Content that needs more grows. |
| `email` | placeholder mailto | Address for the one CTA. |
| `onSubscribe` | none | Called with the email when the field validates. |
| `className` | none | Extra class on the root. |

## Interaction

The wordmark leans toward the pointer (transform only, damped on time; the filter never re-runs), the star twinkles, and the letters rise in the first time the footer is seen. `prefers-reduced-motion` shows the still, complete frame.

Palette is fixed on the component (it is a black footer in light and dark pages alike); it uses no host colour tokens.
