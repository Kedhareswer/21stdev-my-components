# Yarn Signature Footer

A footer signed in wool. When it scrolls into view a ball of yarn rolls in from the right, lays the divider line under the links, turns the corner and writes your name across the footer. The ball shrinks as it goes and runs out on the last letter.

- **Plays once, then rests.** Nothing moves after the last letter, and the pointer doesn't disturb it. Scroll away half-way and it waits.
- **Any name.** Letters a to z; accents are dropped. The yarn's thickness follows the size of the letters. It is one unbroken line, so `t` has no bar and `i` and `j` have no dot.
- **The small print waits** until the signature is finished, so the ball never rolls over it.
- **Reduced motion:** the name is already written.
- **No WebGL2:** the same twisted wool, shadows and ball, moving the same way, painted on 2D canvases. It also takes over if the browser drops WebGL and doesn't give it back.
- **Fits short frames:** in a wide, low window the signature gets lower and a little wider, so the whole footer shows without scrolling.

```tsx
import YarnSignatureFooter from "@/components/ui/yarn-signature-footer"

<YarnSignatureFooter />

<YarnSignatureFooter word="ada" heading="Shall we make something?" yarn="#1f6bff" />
```

## Props

| Prop | Default | |
|---|---|---|
| `heading` | "Pull the thread and see where it goes." | |
| `ctaLabel`, `ctaHref` | "Write to me" | The one CTA |
| `links` | | Two short columns of `{ label, href }` |
| `word` | `"kedhar"` | The signature, three to nine letters |
| `note` | | Small print |
| `yarn` | `#ee2f6b` | Yarn colour (hex) |
| `duration` | `5` | Seconds the yarn takes to run out |
| `height` | `"100svh"` | Minimum height; the footer grows if it needs to |

The colours are the same in light and dark themes. To change them, set `--ysf-field`, `--ysf-ink` and `--ysf-on` in the component.

React only, drawn with WebGL2, or on 2D canvases without it. Fonts: Caprasimo and Figtree, from Google Fonts. Goes with Yarn Unwind Scroll.
