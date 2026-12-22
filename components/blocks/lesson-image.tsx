'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ZoomIn } from 'lucide-react'
import { localeFromPathname, t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

// Downloaded on the first click, so lessons don't pay for the zoom library.
const ImageViewer = dynamic(() => import('./image-viewer'), { ssr: false })

// Icons and other tiny pictures gain nothing from a full-screen viewer.
const MIN_ZOOM_WIDTH = 200

// Lesson image with a shimmer while it downloads. width/height already
// reserve the box, so the shimmer fills the exact final area; it's the
// <img>'s own background, removed on load so transparent PNGs end clean.
// The <img> is still in the server HTML (ISR) — only the shimmer is client state.
// Clicking it opens the full-screen zoom viewer.
export function LessonImage({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) {
  const [loaded, setLoaded] = useState(false)
  // The already-downloaded file, shown in the viewer until the sharp one arrives.
  const [preview, setPreview] = useState<string | null>(null)
  const s = t(localeFromPathname(usePathname()))
  const zoomable = width >= MIN_ZOOM_WIDTH

  const image = (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      // Already decoded before hydration (cached image): onLoad won't fire.
      ref={(img) => {
        if (img?.complete && img.naturalWidth) setLoaded(true)
      }}
      className={cn(
        'rounded-lg',
        zoomable && 'm-0!',
        !loaded &&
          'animate-shimmer-sweep bg-muted bg-[length:200%_100%] bg-[linear-gradient(110deg,transparent_35%,color-mix(in_oklch,var(--foreground)_12%,transparent)_50%,transparent_65%)]',
      )}
    />
  )
  if (!zoomable) return image

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={alt ? `${s.zoomImage}: ${alt}` : s.zoomImage}
        onClick={(e) => setPreview(e.currentTarget.querySelector('img')?.currentSrc ?? '')}
        className="group relative my-[2em] block w-fit max-w-full cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        {image}
        <span
          aria-hidden
          className="absolute bottom-2 right-2 flex size-8 items-center justify-center rounded-full border bg-background/85 text-foreground opacity-80 shadow-sm transition-opacity group-hover:opacity-100"
        >
          <ZoomIn className="size-4" />
        </span>
      </button>
      {preview !== null && (
        <ImageViewer src={src} alt={alt} width={width} height={height} preview={preview} onClose={() => setPreview(null)} />
      )}
    </>
  )
}
