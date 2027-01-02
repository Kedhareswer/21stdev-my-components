"use client"

import VoiceNoteChatInput from "@/components/ui/voice-note-chat-input"

export default function Demo() {
  return (
    <div style={{ width: "100%", minHeight: "100svh", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", placeItems: "center", padding: 12, boxSizing: "border-box" }}>
      <VoiceNoteChatInput height="min(560px, calc(100svh - 24px))" />
    </div>
  )
}
