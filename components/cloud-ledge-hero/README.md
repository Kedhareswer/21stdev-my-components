# Cloud Ledge Hero

A full-viewport landing hero for an independent designer. The whole hero is one painted night scene, edge to edge: a grassy clifftop with a dirt path, a shed and a leaning utility pole, a lone designer on the path whose laptop throws a warm pool of light, and a moonlit sea of clouds past the rock ledge.

The bold device is one huge italic word ("elsewhere") set in the sky **between** the painted layers. The cloud sea is behind it. The pole and its wires stand in front of it, crossing the word's lower half. A small line sits above the word, the logo mark top right, a short line and one button on the right, and a footer row (globe and name, a centre note, three services) along the bottom.

The copy is about Kedhareswer.

**No dependencies.** React is the only import. The two paintings (`sky.webp`, `cliff.webp`) load from `https://kedhar-components.pages.dev/cloud-ledge-hero/`. Fraunces and Manrope load from Google Fonts. Pass `fontHref={null}` to bring your own.

## Motion

| What | How |
|---|---|
| Build-in | Beats 0.35 s apart: sky, clifftop (it rises, its wires draw on), the small line, the word letter by letter (60 ms apart), the laptop glow ignites, the line, the button, then the logo and footer. Nothing shows until the fonts, the paintings and the layout are ready. |
| Clouds | The sky plate drifts sideways (26 s, eased, alternating). Two soft mist bands drift over the cloud sea at their own pace. |
| Laptop | The glow breathes, 3.8 s per breath. |
| Pointer | The three layers separate: sky 6 px, word 11 px, clifftop 20 px. All of it is lerped and frame-rate independent. |
| The word | Letters near the pointer lift, tilt towards it, soften (Fraunces `SOFT` axis, so widths never change) and catch the laptop's warm light. With no pointer (touch, or idle), a slow light sweep crosses the word every 9 s. |
| Wires and globe | The wires sway a fraction of a degree. The footer globe turns. |
| Reduced motion | Nothing moves. Everything is in place on the first frame. |

The loop idles when the hero is off screen or the tab is hidden.

## Layout

- The clifftop is a cut-out (one connected component) over a clean sky-and-clouds plate. Both are 1536 × 1024. They are laid out at their on-screen size (never `transform: scale`) and overhang the card by 28 px on every side, so drift and parallax never open an edge.
- The component knows the land's top edge in 48 columns (`LAND`) and measures the copy's real boxes. If land would sit under any text, the art drops (and grows, so it still covers the top) until every column under the copy clears it by 14 px. The one exception is the pole, which may rise to the word's mid-line: that crossing is the depth device. The designer never drops below the footer's centre line.
- The word's size comes from the hero's width and height. On ordinary desktops its ink is about 55% of the width. Very wide, short heroes shrink it so the word, the pole crossing and the designer all fit.
- Below 760 px of width the centre note hides and the services move to the centre. That keeps 21st's preview corners clear. Below 600 px the line and button stack under the word, and the art crops towards the designer.
- The palette is fixed. Nothing inherits colour from the host page.

## Usage

```tsx
import CloudLedgeHero from "@/components/ui/cloud-ledge-hero"

<CloudLedgeHero />
<CloudLedgeHero height="min(100svh, 900px)" word="nowhere" ctaHref="mailto:you@example.com" />
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `eyebrow` | "Kedhareswer, designing from" | Small line above the word. |
| `word` | "elsewhere" | The huge italic word. One word reads best. |
| `blurb` | about Kedhareswer | Line beside the button. |
| `ctaLabel` / `ctaHref` | "Start a project" / mailto | The one button. |
| `name` | "Kedhareswer" | Footer wordmark and the logo's label. |
| `note` | "Booking projects for early 2027" | Footer centre, hidden below 760 px. |
| `services` | interfaces, motion, identity | Footer right. |
| `height` | `"100svh"` | Must be a definite length. |
| `imageBase` | catalog URL | Folder holding `sky.webp` and `cliff.webp`. |
| `fontHref` | Google Fonts URL | `null` to load Fraunces and Manrope yourself. |
| `className` | | On the root. |

The paintings were generated with ChatGPT as an original scene.
