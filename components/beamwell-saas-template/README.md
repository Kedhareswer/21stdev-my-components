# Beamwell SaaS template

A one-page landing template for a made-up SaaS product, **Beamwell**, a customer-mood platform for support teams. It is illustrated throughout in one painted, sepia-lit caricature style.

```tsx
import BeamwellSaasTemplate from "@/components/ui/beamwell-saas-template"

<BeamwellSaasTemplate height={760} />
```

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Minimum hero height. Always a definite length. |
| `brand` | `"Beamwell"` | Product name in the logo, copy and footer. |
| `email` | `"hello@example.com"` | Address for every contact link. |
| `intro` | `"once"` | `"once"` per visit (sessionStorage), `"always"`, or `"off"`. |
| `fontHref` | Google Fonts URL | Pass `""` to use the system fallbacks. |
| `imageBase` | `https://kedhar-components.pages.dev/beamwell-saas-template/` | Folder the pictures load from. |

React is the only dependency. Pictures and the three web fonts are the only network requests.

## Sections and the job of each interaction

1. **Preloader.** The brand mark (a ring with a mouth) draws itself in while a counter runs from 000 to 100. The mouth morphs flat → frown → flat → grin, as one cubic with the same command structure throughout. On the frame the counter reads 100, the ring flies into the nav logo and the grin shrinks into the smile at the centre of the hero's round badge. The loader's field is the hero's field, sized to the hero, so its last frame is the hero's first. The hero then builds in staggered beats of about 0.35 s. It plays once per visit; Esc or "Skip intro" ends it, and reduced motion gets a plain fade. *Its job: brand the wait and hand off into the page through the mark itself, not a cut.*
2. **Hero.** A three-line condensed serif headline, "Every ticket / ends in a / big grin.", sits on the left, with a painted caricature of a laughing support agent on the right. A small "01 / Support desk" index sits in the left margin and a 01–09 marker in the right one. Under the headline are a two-line mono subline and one wide stone pill CTA. A slowly spinning round badge carries the loader's smile. Blurred travertine spheres and a brass ring float in the foreground. *Its job: pointer parallax and a slight head tilt make the character react to the visitor.*
3. **Clients.** A Client 1–8 marquee with damped speed. *Its job: it slows (never stops) under the pointer, so a name can be read.*
4. **Product tour.** A pinned stage: three painted scene plates wipe up in turn (listen → read → reply). A mood ticket morphs from Frustrated 23 to Curious 61 to Delighted 94: the chip, quote, face and bar change and the number counts. *Its job: show the product turning a sigh into a thank-you as you scroll.*
5. **Features bento.**
   - A mood gauge whose needle follows the pointer (and arrow keys, as a slider). *Its job: make "mood on every ticket" tangible.*
   - A queue that re-sorts by urgency on hover or focus. *Its job: show prioritising at a glance.*
   - Prop cards with a pointer spotlight and a lean; the bell rings on click. *Its job: tactile depth and one small reward.*
6. **How it works.** A path draws with scroll while a travertine stone rolls along it, and the steps light up in turn. *Its job: make three steps feel like one motion.*
7. **Pricing.** A Monthly/Yearly toggle with a sliding thumb; prices roll digit by digit. *Its job: make the saving visible, not just stated.*
8. **Stories.** Three painted busts in arch frames, each with its quote. Stories advance every 7 s while in view and pause under a pointer or focus. The outgoing quote exits before the next one enters, word by word. *Its job: social proof with a face, without a carousel to fight.*
9. **FAQ.** A five-item accordion (grid rows 0fr → 1fr) beside a calm portrait of the agent. *Its job: answers open in place without a page jump.*
10. **Closing CTA and footer.** "Make every reply land." The two lines slide together and the arc draws from the middle as the section arrives. An espresso footer follows.

## Design tokens

These are the taste tokens taken from the mood reference. Its layout, copy and art were not used.

**Type** (four roles; sizes `--bw-f1`…`--bw-f5`)
- Display: **Noto Serif Display** at width 62.5 (condensed, high-contrast didone), uppercase, leading 0.84–0.9.
  - Measured against the reference headline's width/cap-height ratio of 4.6 on a ten-letter word: Noto Serif Display wdth 62.5 scored 6.63, the closest high-contrast match. Runner-up was Instrument Serif at 5.90 (narrower, but too little contrast).
- Sub-heads and logo: Noto Serif Display at width 75, weight 500.
- Body: **Hanken Grotesk**, 17 px.
- Micro caps: **DM Mono**, 12 px, uppercase, tracking 0.16–0.18 em.
- Scale:
  - f1: 12 px
  - f2: 17 px
  - f3: clamp(22, 1.9vw, 30)
  - f4: clamp(44, 6vw, 92)
  - f5: clamp(56, 9.4vw, 170)

**Palette (light)**

| Token | Value |
|---|---|
| Ivory ink on the field | `#fdf0e0` |
| Cream | `#f5e9db` |
| Field ramp | `#7f6d59` → `#8b7764` → `#675748`, with a studio glow `rgba(234,218,202,.92)` |
| Deep field | `#5d4d3f` → `#4a3d32` |
| Floor | `#a08a75` → `#8b7764` |
| Paper | `#f1e7da` |
| Card | `#faf3ea` |
| Espresso ink | `#2f231f` |
| Soft text | `#6b5a4b` |
| Brass accent | `#c9a06a` |
| Mood colours | `#a8553f` / `#c08b45` / `#8e9a6a` |
| Stone CTA | `#ecd4b7` → `#c6a27c` → `#83674a`, label `#3a2a1f` |

**Palette (dark).** The studio after hours:
- field `#4b3d32` → `#3a2e26`, with a brass glow;
- paper `#1a1410`, card `#251d18`;
- ink `#f5e9db`, soft text `#b8a693`.

**Buttons**
- Primary stone pill:
  - full radius, 60 px tall;
  - display-serif label;
  - textured stone gradient with a top highlight, an inner shadow and a soft drop shadow;
  - press `scale(.97)`.
- Secondary: a 1 px hairline pill in mono caps, 42 px.
- Arrows nudge 4 px on hover (fine pointers only).

**Radii**
- 999 px on pills, chips and the toggle;
- 28 px on cards and plates;
- 20 px on the ticket;
- 14–16 px on list rows.

**Borders**
- 1 px `rgba(47,35,31,.14)` on paper;
- 1 px `rgba(253,240,224,.22)` on the field.

**Shadows**
- Long and soft, low opacity, in espresso (`0 40px 80px -40px`).
- Painted cut-outs carry a drop shadow matched to the scene's top-left key light.

**Spacing**
- Page gutter `clamp(26px, 6.2vw, 120px)`, aligned to a 1440 column on wide screens.
- Section padding `clamp(88px, 11vw, 160px)`.
- Card padding 28–30 px; grid gaps 18 px.

**Motion**
- Easings: ease-out `cubic-bezier(.23,1,.32,1)`, in-out `cubic-bezier(.77,0,.175,1)`.
- Scroll and pointer are damped (time constant 0.45–0.6 s).
- Staggers are 40–120 ms; only transform, opacity and clip-path animate.

**Illustration style.** Painted 3D caricature characters with soft rim light; travertine, walnut and aged brass props; warm sepia studio light from the top left; seamless taupe backdrops.

**Mood.** Warm, cinematic, quietly luxurious, kind.

## Notes
- Install-safe: no `h-full`, scoped CSS under `.bw-root`, a dark palette under `:where(.dark)`, and `maxWidth: none` on media.
- Copy is generic product copy, with Client 1–8 placeholders and no named people.
- The footer credit reads "Template by Kedhareswer".
