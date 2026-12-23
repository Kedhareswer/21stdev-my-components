# Yarn Unwind Scroll

A ball of wool rolls in, threads itself over and under the letters of the headline, then rolls down the page as you scroll. It curls beside one line, loops into a row under the next, gets smaller as the yarn leaves it, and runs out exactly as it finishes writing the closing word.

- **Really woven.** The headline is ordinary page text. The yarn passes behind some letters and in front of others, with a shadow at each crossing.
- **Tied to the scroll.** Scroll down and the ball lays yarn, scroll up and it winds back on. The ball eases after the page and hurries as it nears an edge, so the whole ball stays on screen however hard you scroll. Jump straight to another part of the page and it picks up from there.
- **Laid yarn stays put.** Nothing wiggles, and the pointer doesn't move it.
- **Any word, any headline.** The path is worked out from the real text boxes, with its own route on phones. The word is one unbroken line, so `t` has no bar and `i` and `j` have no dot.
- **Reduced motion:** the whole length is already laid out, and there is no ball.
- **No WebGL2:** the same twisted wool, shadows and ball, moving the same way, painted on 2D canvases. It also takes over if the browser drops WebGL and doesn't give it back.
- It draws only when something changes and only while on screen.

```tsx
import YarnUnwindScroll from "@/components/ui/yarn-unwind-scroll"

<YarnUnwindScroll />

<YarnUnwindScroll lines={["Made", "by hand"]} word="ada" yarn="#1f6bff" />
```

## Props

| Prop | Default | |
|---|---|---|
| `lines` | `["Everything", "hangs by", "a thread"]` | Headline, one entry per line. Two or three short lines look best |
| `intro` | | One supporting line |
| `steps` | | The two statements on the way down |
| `word` | `"kedhar"` | Written at the end. Letters a to z, three to nine |
| `ctaLabel`, `ctaHref` | "Write to me" | The one CTA |
| `yarn` | `#ee2f6b` | Yarn colour (hex) |
| `height` | `"100svh"` | One screen. The piece is four screens tall |

The colours are the same in light and dark themes. To change them, set `--yus-field`, `--yus-ink` and `--yus-on` in the component.

React only, drawn with WebGL2, or on 2D canvases without it. Fonts: Caprasimo and Figtree, from Google Fonts. Goes with Yarn Signature Footer.
