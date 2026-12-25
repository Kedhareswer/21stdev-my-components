"use client"

import CurvedWordmarkFooter from "@/components/ui/curved-wordmark-footer"

// The footer alone, filling the frame. The strip above it keeps the headline
// clear of a preview toolbar in the top left corner.
export default function CurvedWordmarkFooterDemo() {
  return (
    <div style={{ width: "100%", background: "#fdfdfd", paddingTop: 56 }}>
      <CurvedWordmarkFooter height="calc(min(100svh, 1080px) - 56px)" />
    </div>
  )
}
