# Abenor Agent Crew Template

A landing page for **Abenor**, a company that builds AI agents. The page is told through its crew: six sprout-headed agents, one for each letter of a·b·e·n·o·r. Each agent's sprout shows how it's doing:

- tall when it's **Delighted**;
- curled into a question mark when it's **Pondering**;
- glowing when it's **On it**;
- drooping when it's **Recharging**;
- knotted when it's **Snagged**.

| Agent | Role | Colour |
|---|---|---|
| Scout | Research | sky blue |
| Scribe | Writing | lilac |
| Keeper | Guardian (security and oversight) | deep teal |
| Tally | Data | butter yellow |
| Patch | Engineering | coral |
| Relay | Support | mint |

**Sections**

- **Hero.** A giant marigold "Good agents." headline, with a sprout for its full stop. The crew stands in front of its lower half, each agent on a contact shadow, in the warm glow of Keeper's lantern. The letters rise in with a tilt, the agents hop in one by one, then bob gently. Hover or focus an agent and it jumps up delighted. Click it to meet it in the spotlight.
- **The crew.** Six tabs (← → move between them) open a spotlight board:
  - the agent's name, role and letter;
  - a giant ghost word behind it;
  - a handwritten "agent role!" tag;
  - what it's good at;
  - its five expression states.
  
  Clicking a state swaps the big figure and its speech line, outgoing first and then incoming. While the board is on screen and nobody is touching it, the states play through on their own.
- **How it works.** Brief → Build → Babysit, each step with two agents at work.
- **Live status.** A crew board where one agent changes state every few seconds, plus three client quotes (Client 1–3, placeholders).
- **Sign-off.** "Hire the crew." with a mail CTA. The crew peeks over a full-width wordmark, whose o is a face with a sprout.

```tsx
import AbenorAgentCrewTemplate from "@/components/ui/abenor-agent-crew-template"

export default function Page() {
  return <AbenorAgentCrewTemplate email="hello@abenor.ai" />
}
```

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Minimum hero height. Use a definite length. |
| `theme` | `"system"` | `"system"` follows the page's `.dark` class, then the OS setting. `"light"` / `"dark"` force a palette. |
| `email` | `"hello@abenor.ai"` | Used by every contact link. |
| `assetBase` | the deployed site | Folder holding the 36 crew cut-outs (`scout.webp`, `scout-delighted.webp`, …). |
| `fontHref` | Google Fonts | Bricolage Grotesque + Gochi Hand. Pass `null` if your app already loads them. |
| `className`, `style` | | On the root. |

**Palette.** Ink `#16131d` / cream `#fff4e2` with marigold `#ffb62e` in dark. Cream `#fff3e0` / ink `#211b2c` with marigold `#d97706` in light. Each agent's colour is its accent; in light mode text uses a deeper shade of it.

**Type.** Bricolage Grotesque, using its width axis down to 75 for the condensed display and ghost words, plus Gochi Hand for the handwritten tags. Both are OFL.

**Art.** The characters were generated with ChatGPT and cut out by connected component, so each cut-out is a single figure plus its own floating marks (sparkles, thought bubble, z). They're served from the deployed site because 21st caps a component file at 200 kB.

**Reduced motion.** No hops, bobs, reveals, autoplay or live ticking. Every state and agent is still one click away.

No dependencies beyond React.
