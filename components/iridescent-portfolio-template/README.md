# Iridescent Portfolio Template

A complete portfolio site made of one body of liquid film. It pours into the letters
of your name, then turns straight into the next thing you ask for: a project picture,
a word, a sheet with a greeting cut out of it. Nothing cuts and nothing fades to black.

React only, no other packages. The film is one WebGL2 canvas over ordinary HTML.

## The site

- **Loading.** A thin ring grows as the film is prepared, fills, and stretches into
  the letters of the hero.
- **Home.** The name, three projects, what you do, and a way to get in touch. Each
  scroll step turns the current shape into the next one, and shared letters in the
  headings travel to their new place.
- **Work.** Every project in one list. The picture beside it melts into the one you
  reach.
- **Project.** Two pictures, the facts, and a link to the next project.
- **About** and **Contact.** The contact form opens a filled-in message in the
  visitor's own mail app. Nothing is sent from the page.

Pages have their own address (`?page=work`), so Back, Forward and shared links work,
and focus moves to the new page. Drag across the film to stir it. With reduced motion
the shapes change without travelling. Without WebGL2 the site shows plain pictures and
type.

## The liquid

The drops on top of the film are soft bodies, on every page:

- **Drag** to stretch them. Pull far enough and a piece snaps off and stays where you leave it.
- **Flick** a drop to throw it. It bounces off the edges of the view.
- **Touch** two drops together and they merge.
- **Tap** to turn the liquid into its next shape: hook, ring, wave, teardrop, beads.
- **Keyboard:** Tab to "Reshape" in the header, which shows only while focused.

On a phone a quick swipe still scrolls; drag sideways, or hold for a moment, to take hold
of the liquid. Everything gathers again when you scroll or change page.

## Usage

```tsx
import IridescentPortfolioTemplate from "@/components/ui/iridescent-portfolio-template"

export default function Page() {
  return <IridescentPortfolioTemplate name="Maya" fullName="Maya Example" email="maya@example.com" />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `name` | `"Kedhar"` | The hero, drawn in film. A to Z, up to eight letters. |
| `fullName` | `"Kedhareswer"` | Header and footer. |
| `line`, `cta` | sample copy | The hero's sentence and button. |
| `email` | sample address | Used by the form and the contact links. |
| `projects` | six samples | `{ id, title, client, year, role, line, body, more, image, imageAlt, second, secondAlt }`. The first three show on Home. |
| `services` | three samples | `{ title, word, line }`. `word` is drawn in film, two to four letters. |
| `about` | three samples | `{ word, title, line }` |
| `links` | GitHub, 21st.dev | `{ label, href }` |
| `height` | `"100svh"` | Any CSS length. The site scrolls inside it. |
| `className` | `""` | Added to the root. |

**Your own pictures.** Serve them with CORS headers (`Access-Control-Allow-Origin`),
because the film reads their pixels. The sample projects and clients are placeholders.

Fonts are Marcellus and Hanken Grotesk, loaded from Google Fonts.
