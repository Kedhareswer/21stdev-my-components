# Ruled Light Résumé Template

A one-page résumé for Kedhareswer on a white sheet, ruled by hairlines into a narrow left column and a wide right one. It stays a résumé: one grid, three type roles (an italic serif name, small mono labels, grey sans body) and nothing in the way of the words. What makes it more than a sheet is how it reads.

- **Intro:** a thin line of light draws across the blank sheet while a count runs to 100. The light then opens out of that line into the whole page, the rules draw themselves, the name rises letter by letter and the text sets top to bottom. Plays on every load, about 3 s.
- **Skim reading:** every section, from the profile to the certificates, falls back to a light grey while a highlighter in the sheet's own colours draws under the phrases that matter as each block comes into view. Mark a phrase by wrapping it in an array: `["Built ", ["this part"], "."]`. Profile, education lines, skill items and certificate names take plain strings or the same marked form.
- **Light:** the gradient is the paper itself. It flows across the sheet from left to right, and quickens and brightens while the pointer is on the page (it does not follow the pointer). It settles a little once you scroll into the body.
- **Scroll:** rules draw and text sets as each row comes into view.
- **Save PDF:** a floating button that travels with the reader; its outline fills as they read, and it opens into its label on hover. It prints the full sheet (in full ink, no highlights) as one clean A4 page, from a private frame, so the host page needs no print styles and nothing else on it is printed.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height; the sheet scrolls inside it. |
| `name` | `"Kedhareswer"` | Set big in the header, one letter at a time. |
| `email` | his address | Header, footer and `mailto:` links. |
| `content` | Kedhareswer's résumé | Any part of the copy: `role`, `roleAside`, `profile`, `contacts`, `education`, `skills`, `certs`, `sections` (Experience, Projects, …), `closing` (the footer status line). See `ResumeContent`. |
| `className` | | Extra class on the root. |

Paragraphs are written as `Rich`: plain strings with `["marked phrases"]` in between. The marked phrases are what the highlighter draws under.

```tsx
body: ["Built ", ["a hybrid malware-detection system"], " with Yara rules and machine learning."]
```

## Dependencies

`react` only. Fonts (Zodiak and Satoshi from Fontshare, JetBrains Mono from Google Fonts, all free for commercial use) load through `<link>` tags; without them it falls back to system serif, sans and mono stacks. The palette is fixed on the template's own root, so it looks the same on light and dark hosts.

## Notes

- The copy is Kedhareswer's own résumé, taken from kedhar.pages.dev. Replace it through `content`.
- It lays out from its own width (container queries), not the viewport's: two columns from 760 px, one column below, with Experience first.
- **Reduced motion:** no intro and no flowing light; the gradient stands still and everything is on the sheet at once.
- The flowing light runs on one animation frame loop that pauses while the template is off screen.
- If your résumé is much longer than this one the PDF will run to a second page.
