"use client"

import * as React from "react"
import StickyRevealFooter from "@/components/ui/sticky-reveal-footer"

// The footer with just enough page above it to uncover it. The frame scrolls
// itself to the end once, so the first thing seen is the whole name.
export default function StickyRevealFooterDemo() {
  const frame = React.useRef(null as HTMLDivElement | null)

  React.useEffect(() => {
    const el = frame.current
    if (!el) return
    const end = () => el.scrollHeight - el.clientHeight
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.scrollTop = end()
      return
    }
    let raf = 0
    let start = 0
    let stopped = false
    const DELAY = 450
    const TIME = 1500
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const step = (now: number) => {
      if (stopped) return
      if (!start) start = now
      const t = Math.min(1, Math.max(0, (now - start - DELAY) / TIME))
      el.scrollTop = end() * ease(t)
      if (t < 1) raf = requestAnimationFrame(step)
    }
    const stop = () => {
      stopped = true
      cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(step)
    el.addEventListener("wheel", stop, { passive: true })
    el.addEventListener("touchstart", stop, { passive: true })
    el.addEventListener("pointerdown", stop)
    el.addEventListener("keydown", stop)
    return () => {
      stop()
      el.removeEventListener("wheel", stop)
      el.removeEventListener("touchstart", stop)
      el.removeEventListener("pointerdown", stop)
      el.removeEventListener("keydown", stop)
    }
  }, [])

  return (
    <div
      ref={frame}
      tabIndex={0}
      style={{
        width: "100%",
        height: "min(100svh, 720px)",
        overflowY: "auto",
        overflowX: "hidden",
        background: "#ffffff",
        color: "#121113",
        outline: "none",
      }}
    >
      <section
        style={{
          height: "min(62svh, 446px)",
          display: "flex",
          alignItems: "flex-end",
          padding: "0 clamp(16px, 1.9vw, 40px) clamp(20px, 3vw, 44px)",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        }}
      >
        <p style={{ margin: 0, fontSize: "clamp(22px, 3.2vw, 46px)", fontWeight: 350, lineHeight: 1.05, letterSpacing: "-0.02em" }}>
          Keep scrolling. The name is underneath.
        </p>
      </section>
      <StickyRevealFooter revealHeight="clamp(240px, 40.7cqw, min(66svh, 475px))" />
    </div>
  )
}
