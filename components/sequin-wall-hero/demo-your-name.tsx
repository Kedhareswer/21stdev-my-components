"use client"

import * as React from "react"
import SequinWallHero from "@/components/ui/sequin-wall-hero"

/** Type a name: the curtain smooths the old one away and writes yours. */
export default function SequinWallHeroYourName() {
  const [text, setText] = React.useState("Kedhar")
  const [name, setName] = React.useState("Kedhar")

  React.useEffect(() => {
    const wait = window.setTimeout(() => setName(text.trim() || "Kedhar"), 700)
    return () => window.clearTimeout(wait)
  }, [text])

  return (
    <SequinWallHero
      height={720}
      name={name}
      front="#123fd6"
      back="#ffd35c"
      wall="#c9d6f2"
      ink="#0b1838"
      button="#0b1838"
      line={
        <label>
          Now write yours
          <input
            value={text}
            maxLength={14}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            style={{ display: "block", width: "100%", minWidth: 0, maxWidth: 300, marginTop: 4, padding: "4px 0", border: 0, borderBottom: "2px solid currentColor", borderRadius: 0, background: "none", color: "inherit", font: "inherit" }}
          />
        </label>
      }
    />
  )
}
