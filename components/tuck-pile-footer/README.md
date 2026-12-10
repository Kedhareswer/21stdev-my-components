# Tuck Pile Footer

A dark closing footer with one physical idea: a loose pile of snapshots, a
handwritten note and a chalk sketch, tucked behind the link panel like prints
pushed into a pocket. Point at one and it slides up out of the pile, straightens
and leans toward the pointer; move away and it drops back in.

The job it does: a footer that feels like someone's desk. A flat link list says
"the page ends here"; a pile of real moments says "come say hi", and people
stay to lift every card.

## Interaction

- **Lift**: hovering a card raises it out of the pile on an eased 0.6 s rise and
  turns it upright. While it is up it leans toward the pointer (a couple of
  degrees and a few px). A dropped card keeps its raised layer until it is back
  in the pile, so it never cuts behind its neighbours mid-fall.
- **Pin**: click or tap a card to keep it up. Clicking another card moves the
  pin; clicking the pinned one drops it. On touch screens this is how cards lift.
- **Hidden sticker**: lifting the note uncovers a small sticker (a chai cup
  holding a letter) that rises from the pocket. It is a `mailto:` link.
- **Arrival**: when a fifth of the footer is on screen the cards rise into the
  pile one after another, then the copy and the link columns fade up.
- **Links**: an underline wipes in from the left and leaves to the right. The
  current page is dimmed and underlined; a count badge is available.
- Keyboard: every card is a button (focus lifts it, Enter pins it); the sticker
  becomes focusable while the note is up. Focus rings on everything.
  Under `prefers-reduced-motion` nothing animates; cards still lift, instantly.

## Props

| Prop | Default | |
|---|---|---|
| `headline` | `["Pull up a chair.", "The kettle is always on."]` | two lines, top left |
| `intro` | a short paragraph about Kedhareswer | top right, muted |
| `photos` | four photos on kedhar-components.pages.dev | `{ src, alt, position? }[]`, in pile order |
| `note` | name, studio line, email | handwritten lines on the note card |
| `email` | Kedhareswer's address | the sticker mails it |
| `columns` | Kedhareswer / Selected / Elsewhere | `{ title, links: { label, href, current?, badge? }[] }[]` |
| `tagline` | three lines, last one muted | bottom left |
| `height` | `100svh` | a definite min-height |

## Notes

- Fonts: Inter Tight and Gochi Hand from Google Fonts (a `<link>` in the
  component). Falls back to Inter / Helvetica and a cursive.
- Photos load from `https://kedhar-components.pages.dev/` and are reused from
  other pieces in this catalogue (work-wall-hero, film-ridge-gallery-hero,
  shutter-roll-template). Pass your own with `photos`.
- The palette (near-black, bone, muted grey) is fixed on the footer's own root,
  so it looks the same on light and dark pages.
- No dependencies beyond React.
