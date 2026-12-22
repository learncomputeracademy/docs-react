'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'
import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import { cldUrl } from '@/lib/cloudinary'
import { localeFromPathname, t } from '@/lib/i18n'

const MAX_SCALE = 6
const BUTTON =
  'flex size-10 items-center justify-center rounded-full transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40'

// Full-screen image viewer: pinch, wheel, double-click or +/- to zoom, drag to
// move. A native <dialog> gives the focus trap, Esc and Android's back button.
// It uses the page background, so transparent PNGs look as they do in the lesson.
export default function ImageViewer({
  src,
  alt,
  width,
  height,
  preview,
  onClose,
}: {
  src: string
  alt: string
  width: number
  height: number
  preview: string
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const zoom = useRef<ReactZoomPanPinchRef>(null)
  const [scale, setScale] = useState(1)
  const [loaded, setLoaded] = useState(false)
  const s = t(localeFromPathname(usePathname()))

  useEffect(() => {
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    dialog.current?.showModal()
    return () => {
      root.style.overflow = overflow
    }
  }, [])

  const close = () => dialog.current?.close()

  return createPortal(
    <dialog
      ref={dialog}
      aria-label={alt || s.zoomImage}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === '+' || e.key === '=') zoom.current?.zoomIn()
        else if (e.key === '-') zoom.current?.zoomOut()
        else if (e.key === '0') zoom.current?.resetTransform()
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none animate-fade-in overflow-hidden bg-background/95 p-0 text-foreground backdrop:bg-transparent"
    >
      <div className="flex h-14 items-center justify-between border-b bg-background px-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label={s.zoomOut} disabled={scale <= 1.01} onClick={() => zoom.current?.zoomOut()} className={BUTTON}>
            <Minus className="size-4" />
          </button>
          <span className="w-12 text-center text-sm tabular-nums">{Math.round(scale * 100)}%</span>
          <button type="button" aria-label={s.zoomIn} disabled={scale >= MAX_SCALE - 0.01} onClick={() => zoom.current?.zoomIn()} className={BUTTON}>
            <Plus className="size-4" />
          </button>
          <button type="button" aria-label={s.zoomReset} disabled={scale <= 1.01} onClick={() => zoom.current?.resetTransform()} className={BUTTON}>
            <RotateCcw className="size-4" />
          </button>
        </div>
        <button type="button" aria-label={s.close} onClick={close} className={BUTTON}>
          <X className="size-5" />
        </button>
      </div>
      <TransformWrapper
        ref={zoom}
        minScale={1}
        maxScale={MAX_SCALE}
        centerOnInit
        wheel={{ step: 0.007 }}
        doubleClick={{ mode: 'toggle', step: 1 }}
        onTransform={(_, state) => setScale(state.scale)}
      >
        <TransformComponent
          wrapperStyle={{ width: '100%', height: 'calc(100dvh - 3.5rem)' }}
          contentStyle={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
          // A click on the empty area around the picture closes the viewer.
          contentProps={{ onClick: (e) => e.target === e.currentTarget && close() }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- one full-size file, no srcset wanted */}
          <img
            src={cldUrl(src, 'f_auto,q_auto,c_limit,w_2560')}
            alt={alt}
            width={width}
            height={height}
            draggable={false}
            onLoad={() => setLoaded(true)}
            style={{
              // The library turns this off for images, which would make every
              // click on the picture count as a click outside it.
              pointerEvents: 'auto',
              width: `min(${width}px, 100vw - 1rem, (100dvh - 4.5rem) * ${width / height})`,
              aspectRatio: `${width} / ${height}`,
              backgroundImage: !loaded && preview ? `url("${preview}")` : undefined,
            }}
            className={`h-auto max-w-none select-none rounded-lg bg-[length:100%_100%] ${scale > 1.01 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
          />
        </TransformComponent>
      </TransformWrapper>

      {/* Fades out by itself so it never hides part of the picture for long. */}
      <p className="pointer-events-none absolute inset-x-4 bottom-4 mx-auto w-fit animate-zoom-hint rounded-full border bg-background px-3 py-1.5 text-center text-xs shadow-md">
        <span className="pointer-coarse:hidden">{s.zoomHintMouse}</span>
        <span className="hidden pointer-coarse:inline">{s.zoomHintTouch}</span>
      </p>
    </dialog>,
    document.body,
  )
}
