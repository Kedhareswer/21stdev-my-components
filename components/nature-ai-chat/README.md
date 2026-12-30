# Nature AI Chat

A chat whose prompt box carries a living scene. The icon switch at the top changes it: snow, garden, ocean or autumn.

```tsx
import NatureAiChat from "@/components/ui/nature-ai-chat"

<NatureAiChat
  defaultScene="garden"
  onSend={async (prompt, files, history) => {
    const res = await fetch("/api/chat", { method: "POST", body: JSON.stringify({ prompt, history }) })
    return res.text()
  }}
/>
```

| Prop | Default | |
|---|---|---|
| `defaultScene` | `"snow"` | `"snow"`, `"garden"`, `"ocean"` or `"autumn"` |
| `onSceneChange` | | called with the scene picked in the switch |
| `onSend` | sample answers | gets the prompt, attached files and the conversation; return the answer as text |
| `placeholder` | `"Ask anything"` | text in the empty field |
| `height` | `"100svh"` | any CSS length |

- Typing taps the box: snow jumps, each word plants a flower, drops ripple the water, leaves hop.
- Sending sets off one gust, or one wave, that crosses the box and takes loose pieces with it.
- The pointer moves the air or the water, and the pieces follow. Every scene shares one gravity.
- Enter sends, Shift+Enter adds a line, the arrow keys change the scene. Answers can be stopped and copied.
- With reduced motion on, the scenes stand still and answers appear at once.

No dependencies beyond React, and no image files.

Inspired by [@evancoutre](https://x.com/evancoutre/status/2138096474269655373).
