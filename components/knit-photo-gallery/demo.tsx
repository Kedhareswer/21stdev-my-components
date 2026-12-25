"use client"

import KnitPhotoGallery from "@/components/ui/knit-photo-gallery"

export default function KnitPhotoGalleryDemo() {
  return (
    <>
      {/* the gallery scrolls with the page: hide this frame's scrollbar so it takes no width */}
      <style>{"html{scrollbar-width:none}"}</style>
      <KnitPhotoGallery />
    </>
  )
}
