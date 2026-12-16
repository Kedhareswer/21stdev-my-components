# Ruled Light Résumé Template

A one-page résumé for Kedhareswer on a warm sheet, ruled by hairlines into a narrow left column and a wide right one. It stays a résumé: one grid, three type roles (an italic serif name, small mono labels, grey sans body) and nothing in the way of the words. What makes it more than a sheet is how it reads.

- **Intro:** a print registration mark sits in the middle of the blank sheet and counts the rules while they draw themselves. It then glides to its corner as the light blooms in the header and the name rises letter by letter; the text sets top to bottom. Plays on every load, about 2.7 s; click the mark to replay it.
- **Reading depth (Gist / Skim / Full):** the one bold device.
  - **Gist** folds every entry to a single line, so the whole career is a ten-second scan.
  - **Skim** keeps the paragraphs but lets them fall back while a highlighter of the header's light draws under the phrases that matter.
  - **Full** is the complete sheet.
  - A live count shows the words left in ink and how long they take to read. In Gist and Skim any entry opens on its own (click its title).
- **Light:** the header wash drifts like daylight, and a soft pool of the same light follows the pointer down the page, tinting the paper and the rules it passes. Rows redraw their top rule in that light on hover.
- **Scroll:** rules draw and text sets as each row comes into view; the bar with the depth control stays on top.
- **Save PDF:** prints the full sheet as one clean A4 page. It is rendered in a private frame, so the host page needs no print styles and nothing else on it is printed.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height; the sheet scrolls inside it. |
| `name` | `"Kedhareswer"` | Set big in the header, one letter at a time. |
| `email` | his address | Header, footer and `mailto:` links. |
| `content` | Kedhareswer's résumé | Any part of the copy: `role`, `roleAside`, `profile`, `contacts`, `education`, `skills`, `certs`, `certsGist`, `sections` (Experience, Projects, …), `closing` (the footer status line). See `ResumeContent`. |
| `initialMode` | `"full"` | `"gist"`, `"skim"` or `"full"`. |
| `className` | | Extra class on the root. |

Paragraphs are written as `Rich`: plain strings with `["marked phrases"]` in between. The marked phrases are what Skim highlights; each entry also has a one-line `gist`.

```tsx
body: ["Built ", ["a hybrid malware-detection system"], " with Yara rules and machine learning."]
```

## Dependencies

`react` only. Fonts (Instrument Serif, Geist, Geist Mono) load from Google Fonts through a `<link>`; without them it falls back to system serif, sans and mono stacks. The palette is fixed on the template's own root, so it looks the same on light and dark hosts.

## Notes

- The copy is Kedhareswer's own résumé, taken from kedhar.pages.dev. Replace it through `content`.
- It lays out from its own width (container queries), not the viewport's: two columns from 760 px, one column below, with Experience first.
- **Reduced motion:** no intro, no drifting light and no pointer light; everything is on the sheet at once and the depth control switches without motion.
- The pointer light, the word count and the intro each run only while something is changing; nothing loops in script.
- If your résumé is much longer than this one the PDF will run to a second page.
