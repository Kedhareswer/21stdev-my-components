# Smoke Headline Hero

A full-screen storybook spread. Something small in the picture breathes a ribbon of flat, layered smoke. It crosses the fold, spreads over the paper as a night sky, and the headline is written out of it stroke by stroke. The next story breathes out new smoke: the old line blows away, the picture changes while it is hidden, and the next line is written in new colours.

```tsx
import SmokeHeadlineHero from "@/components/ui/smoke-headline-hero"

export default function Page() {
  return <SmokeHeadlineHero />
}
```

## Props

| Prop | Default | What it does |
|---|---|---|
| `stories` | three samples | The pages of the book, see below |
| `nextLabel` | `"Next story"` | Words on the one control |
| `intro` | `true` | `false` shows the finished spread at once |
| `autoplay` | `14000` | Milliseconds before the next story; `0` turns it off. It waits while the pointer or focus is on the words and stops once the visitor takes over |
| `onChange` | none | `(story, index)` when a new story is in place |
| `height` | `"100svh"` | Any CSS length |

A story is `{ image, alt, source, eye?, headline, text, label, colors }`:

- `image`: a 4:5 portrait with no smoke in it. On another origin it needs CORS headers, or the still version is shown.
- `source`: where the smoke leaves the picture, as `[x, y]` shares of its width and height. The live smoke is tied to that point at every size.
- `eye`: an optional `[x, y, radius]` that glows.
- `headline`: one to three short lines split by a line break. The hand is drawn in the component: Latin letters, digits and `. , ' ! ? - & :`. Accents are dropped.
- `text`: about 230 characters fit at every size.
- `colors`: `sky`, `dusk`, `heat`, `light` for the smoke; `ink` and `glow` for the lettering on paper and on the sky.

## Good to know

- Click the picture, press the control, use the left and right arrow keys, or swipe.
- The headline is a real `h1` for screen readers and search.
- With reduced motion the finished spread is shown and stories change at once. Without WebGL the same spread is drawn as SVG. A slow machine gets fewer pixels, then the finished spread.
- It stops drawing when it is off screen. React is the only dependency.
- The sample pictures are original generated illustrations served from the author's site; host your own before you ship.
