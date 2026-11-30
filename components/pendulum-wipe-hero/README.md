# pendulum-wipe-hero

A fashion label's landing hero. A silver hanger charm hangs on a cord from a pivot far above the frame. The cord's line is a hard wipe edge between two faces of the same page, black and bone. As it swings, it inverts everything under it, including the nav, the headline and the button. The black face asks ("NOTHING FITS?") and the bone face answers ("DRESSED."). Each face loads its next line only while the cord fully covers it, so the copy never pops.

It is a working header, not a mock-up:
- real nav links;
- Search and Bag buttons, with the bag count announced;
- one call to action;
- on narrow screens, a menu button that opens a full-height menu dialog. The dialog takes focus and closes on Escape or on a link.

## Motion

- **Physics.** A damped double pendulum: the cord, plus the charm turning on its ring. It runs on fixed 240 Hz steps. The main swing has about a 3 s period and keeps about 0.86 of its amplitude per half swing. The charm lags, overshoots and settles, and a soft stop in the ring keeps a hard fling from spinning it.
- **Interaction.**
  - Drag and fling the charm; release velocity comes from the last 90 ms of pointer movement.
  - Tap it to give it a tug.
  - Brush the cord with a mouse to nudge it.
  - On the focused charm, ← / → swing it and Enter / Space tug it.
  - Only the charm sets `touch-action: none`, so the page still scrolls on phones.
- **Unattended.** An energy pump keeps the swing just wide enough to clear the headline, so the lines keep cycling. It pauses for about 3 s after any touch.
- **Reduced motion.** No pump and no intro. The cord hangs in the left gutter, clear of every word, and dragging still works.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. The demo uses `720`. |
| `brand` | `"Kedhareswer"` | Wordmark, top left. |
| `links` | New in, Women, Men, Lookbook | `{ label, href }[]` |
| `questions` / `answers` | 3 each | Headlines for the black and bone faces. Use `\n` for the line break. |
| `tagline` | `"Tailored pieces, cut to last. Season 01 is in."` | |
| `ctaLabel` / `ctaHref` | `"Shop the edit"` / `"#shop"` | The one call to action. |
| `bagCount`, `onBag`, `onSearch` | `0` | Wire these to your store. |
| `charm` | silver hanger | Transparent image, ring at the top centre, 240 × 292. |
| `autoplay` | `true` | Keep swinging while idle. |

## Notes

- **Dependencies:** none beyond `react`.
- **Fonts:** Archivo (Expanded Black and SemiBold, OFL), subset to Latin and embedded as woff2.
- **Charm image:** `https://kedhar-components.pages.dev/pendulum-wipe-hero/charm-fashion.webp`. It is a single alpha component cut from a generated sheet.
- **Palette:** fixed black `#141414` and bone `#ece7dd`, set as `--color-background` / `--color-foreground` on the root. It never reads the host's colours.
