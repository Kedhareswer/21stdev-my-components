"use client"

import NatureAiChat from "@/components/ui/nature-ai-chat"

export default function NatureAiChatDemo() {
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <NatureAiChat height="100svh" />
      <a
        href="https://x.com/evancoutre/status/2138096474269655373"
        target="_blank"
        rel="noreferrer"
        style={{
          position: "absolute",
          top: "clamp(8px, calc(100svh - 430px), 16px)",
          right: "clamp(8px, calc(20vw - 64px), 16px)",
          height: 52,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          textAlign: "right",
          fontSize: "clamp(10px, 2.8vw, 12px)",
          lineHeight: "17px",
          color: "rgba(255,255,255,.72)",
          textDecoration: "none",
        }}
      >
        <span>Inspired by</span>
        <span style={{ color: "#fff", textDecoration: "underline", textUnderlineOffset: 3 }}>@evancoutre</span>
      </a>
    </div>
  )
}
