# Isometric Portfolio Template

A one-page portfolio for a design engineer, drawn like a technical drawing. Your
name is an isometric solid built from hatched line work. Visitors pull its letters
up, it folds flat into the header as they scroll, and it stands up again at the end.

React only, no other packages. The name is drawn on Canvas 2D and the project
drawings are a small WebGL2 pass. Without WebGL2 the projects show as plain media.

## The page

- **Opening.** Construction lines run out, each letter is traced on the plan, the
  plan tips into an isometric view, and the walls rise. One letter is pulled up and
  dimensioned.
- **The name.** Drag any letter up or down and its dimension follows. Letting go
  sends a dip through its neighbours. On touch, a tap steps a letter up. Every letter
  also has a keyboard slider. Sound is off until the visitor turns it on, and then a
  taller letter plays a higher note.
- **Work.** Each project is cut by a section line: the finished clip on one side, the
  same frames redrawn as outlines on the other. Scrolling moves the line, and it can
  be dragged or moved with the arrow keys.
- **Layers.** One screen pulled apart into grid, type, parts and motion.
- **Year.** A year of activity in five hatch tones. Drag the caliper to add up any
  stretch of weeks.
- **Title block.** Contact, roles and links. *Save this drawing* downloads the name
  as an SVG, at the heights the visitor left it.

There are two themes, ink on paper and blueprint. By default the page follows a
`.dark` class on the document until the visitor uses the switch. With reduced motion
the opening, the folding and the clips are skipped.

## Usage

```tsx
import IsometricPortfolioTemplate from "@/components/ui/isometric-portfolio-template"

export default function Page() {
  return <IsometricPortfolioTemplate word="MAYA" name="Maya Example" email="maya@example.com" />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `word` | `"KEDHAR"` | The solid. A to Z and digits; 3 to 8 characters read best. |
| `name` | `"Kedhareswer Naidu"` | Header and title block. |
| `headline` | two lines | `[string, string]` |
| `intro`, `email` | sample copy | The email is used for both contact links. |
| `projects` | three samples | `{ title, client, line, poster, video?, href?, alt }` |
| `layers` | four samples | `{ name, line }`, in the order grid, type, parts, motion. |
| `activity` | generated sample | One number per day, oldest first, in whole weeks. |
| `activityUnit`, `activityNote` | `"commits"`, a "Sample data" caption | Change the caption when you pass your own data. |
| `roles` | three placeholders | `{ role, client, time }`, newest first. |
| `links` | GitHub, 21st.dev | `{ label, href }` |
| `theme` | `"auto"` | `"auto"`, `"light"` or `"dark"`. |
| `drawIn` | `true` | Play the opening. |
| `height` | `"100svh"` | Any CSS length. The page scrolls inside it. |
| `fontHref` | Spline Sans and Spline Sans Mono | `null` loads no font. |
| `className` | `""` | Added to the root. |

**Your own media.** Serve posters and clips with CORS headers
(`Access-Control-Allow-Origin`), because their pixels are read to make the drawing.
The sample projects, roles, dates and activity are placeholders.
