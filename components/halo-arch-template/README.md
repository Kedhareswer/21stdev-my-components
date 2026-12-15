# Halo Arch Template

A one-page portfolio for Kedhareswer that opens with the Halo Arch intro as its preloader. While a loading count rolls in like an odometer, the work flies up card by card into an arch; a sunset sky fades in, the arch tilts back and opens into a wide arc, and the page frames itself around it. The wordmark that loaded the page shrinks into the nav and stays there, so the preloader, the hero and the page are one move on one clock.

- **Preloader → hero:** odometer 000 → 100, cards fly into the arch, sky, arc opens, nav and headline arrive, stats count up. Plays on every load; **Skip intro** jumps to the end; the page scrolls once the frame is in. Drag the arc to spin it.
- **Nav:** links and "Say hello" while you're on the hero; once you scroll they fold into a menu button on a frosted band. The menu also replays the intro.
- **Work:** four projects (Project 01–04 for Client 1/2/3). The card follows the row you point at, tilts toward the pointer and wipes in its picture. On touch it cycles by itself until tapped.
- **About:** one statement with small pictures between the words; it lights up word by word as it scrolls into place.
- **Process:** the arc again, on the sky. Drag it, tap a card or use the arrows; the step text leaves before the next arrives.
- **Words:** a fan of three client notes. Deal the front one away (drag or arrows) to bring the next up.
- **Contact + footer:** the sunset flows up from the page, a two-line headline, one email pill with the button inside it (inline error and success states), a quiet link row with back-to-top, and the full name fitted edge to edge.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height; the page scrolls inside it. |
| `name` | `"Kedhar"` | Short wordmark shown big while loading. |
| `nameSuffix` | `"eswer"` | Written in after the short name once it reaches the nav (here they make "Kedhareswer"). |
| `email` | `"hello@kedhareswer.com"` | Named in the contact form's label. |
| `imageBase` | `"https://kedhar-components.pages.dev/halo-arch-hero/"` | Folder holding `card-01.webp` … `card-40.webp` (432 × 768) and `sky.webp`. Copy them to your own host and point this at it; the host must allow cross-origin loading (the cards become WebGL textures). |
| `className` | | Extra class on the root. |

## Dependencies

`react` and `three`. No web fonts (system serif and mono stacks). The palette is fixed on the template's own root, so it looks the same on light and dark hosts.

## Notes

- The intro clock starts when the pictures are ready, or after 5 s; until then the count shows 000.
- **Reduced motion:** the opened arc is shown without the intro, sections appear without motion, the statement is fully lit.
- Every loop (WebGL arc, card follow, statement fill, process arc) runs only while its section is on screen.
- Section links scroll the template's own scroller and never change the page URL.
