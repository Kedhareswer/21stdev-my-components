# Marker Wordmark Footer

A black closing footer with one bold idea: a huge hand-lettered, marker-weight
wordmark ("kedhar / eswer") whose letters are tilted and shifted one by one and
interlock like hand lettering. Every letter carries a black knockout outline, so
where letters overlap the later one cuts a clean gap through the earlier one.
Four quiet columns of small uppercase links and a thin copyright strip sit under it.

The job it does: a footer that people play with. The name stays on screen
longer than a row of links would, because you can pick it up.

## Interaction

- **Write-on**: when a quarter of the footer is on screen, each stroke draws
  itself like a marker, letter after letter, then the columns rise.
- **Lean**: letters near the pointer lean toward it and lift a little on damped
  springs, then settle back when it leaves.
- **Grab**: press a letter and drag it. It follows on a stiffer spring, swings
  with your hand's speed and springs home when you let go. Pressing empty space
  in the wordmark knocks the letters near it.
- **Links**: an underline wipes in from the left and the label shifts 4 px.
- **Copy email**: the address copies to the clipboard and quietly swaps to
  "Copied to clipboard" for two seconds (announced to screen readers).
- **Live clock** in the chosen time zone, an availability line, and back to top.
- Keyboard focus rings on every link and button. Under `prefers-reduced-motion`
  the wordmark is drawn at once and the letters stay still.

## Props

| Prop | Default | |
|---|---|---|
| `columns` | Index / Elsewhere / Clients | three link columns `{ title, links: { label, href }[] }[]` |
| `email` | Kedhareswer's address | copied by the contact column |
| `timeZone` / `zoneLabel` | `Asia/Kolkata` / `IST` | live clock |
| `availability` | `Available for work` | empty string hides it |
| `owner`, `year` | `Kedhareswer`, `2026` | copyright strip and wordmark label |
| `height` | `100svh` | a definite min-height |

The lettering is drawn for this name (glyphs k e d h a r s w). On containers
under 640 px it re-stacks as "ked / har / eswer".

No dependencies beyond React. No fonts or images are loaded. The palette
(near-black and bone) is fixed on the footer's own root, so it looks the same
on light and dark pages.
