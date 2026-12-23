# Stepwall Studio Template

A full studio site built from one idea: the page is a wall seven blocks wide. It rises when you arrive, every section breaks along it, and pages change when it closes and opens.

- **Opening:** seven blocks grow with the count from 000 to 100, the camera swings round, the rows behind rise, and the headline slides together from seven slices.
- **The hero answers you:** blocks near the pointer lift and light up, and a press sends a ripple through the wall.
- **Section breaks** step along the same seven columns, tied to scroll.
- **Page change:** the columns cover the screen, the project's own picture travels to its new place, and the columns leave. Escape or "All work" brings you back to the card you left. So does the browser's Back button, and Forward opens the project again. It adds one history entry at the same address and keeps your router's own state.
- **Working parts:** tabs that run themselves until you take over, a row you can drag or throw, project videos that play on hover, three diagrams that read the page they are on, a fork you can choose a path through, and panels that widen.
- **Keyboard and touch:** arrow keys in the tabs, visible focus everywhere, and a phone menu that traps focus and gives it back.
- **Reduced motion:** a still, complete page. Nothing runs by itself, and page changes are instant.

```tsx
import StepwallStudioTemplate from "@/components/ui/stepwall-studio-template"

<StepwallStudioTemplate />

<StepwallStudioTemplate
  name="Ada"
  email="hello@example.com"
  headline={["Slow pages,", "made quick"]}
  lede="Ada finds what holds a site up and fixes it."
  clients={["Client 1", "Client 2"]}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Height of the opening screen. A definite length, never a percentage |
| `intro` | `true` | Play the opening |
| `name`, `email` | Kedhar | The wordmark, and the address in the mail links |
| `headline`, `lede`, `ctaLabel` | text | Two short headline lines work best |
| `clients` | `Client 1` to `3` | Up to six names, pressed into the front blocks |
| `problems` | five | `tab`, `title`, `body`, `image`, `alt` |
| `projects` | four | `id`, `title`, `client`, `kind`, `line`, `poster`, `notes`, and optional `video`, `href` |
| `fields` | five | `name`, `line`, `image`, `alt` |
| `links` | GitHub, 21st.dev, all components | `label`, `href` |
| `className` | | Added to the root |

The first frame of each `video` should match its `poster`, because one takes over from the other. 1280 × 720 suits both.

## Good to know

- The wall is raw WebGL2 and draws only while it is on screen. Without WebGL2 a still picture stands in.
- The project page lives inside the component. It adds nothing to the browser history, so the browser's Back button leaves the site.
- The figures in the three diagrams are measured live from the page being viewed.
- The rest of the copy (method, offers, stages) is written in the component file.

React only. Font: Host Grotesk (SIL Open Font License), from Google Fonts. The pictures are regraded from other pieces in this collection, and the four project videos are recordings of them.
