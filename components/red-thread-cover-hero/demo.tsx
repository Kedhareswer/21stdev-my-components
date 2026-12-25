"use client"

import RedThreadCoverHero from "@/components/ui/red-thread-cover-hero"

export default function RedThreadCoverHeroDemo() {
  return (
    <>
      {/* the hero scrolls with the page: hide this frame's scrollbar so it takes no width */}
      <style>{"html{scrollbar-width:none}"}</style>
      <RedThreadCoverHero height="min(100svh, 720px)" />
    </>
  )
}
