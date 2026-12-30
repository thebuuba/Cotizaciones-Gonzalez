import { useEffect, useRef, useState } from 'react'

import type { QuotationSnapshot } from '../../domain/types'
import { QuotationDocument } from '../export/QuotationDocument'

const NATIVE_A4_WIDTH = 794

export function ScaledDocumentPreview({
  snapshot,
  zoom = 1,
}: {
  snapshot: QuotationSnapshot
  zoom?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [nativeHeight, setNativeHeight] = useState(1123)

  useEffect(() => {
    const measure = () => {
      const nextWidth = containerRef.current?.clientWidth ?? 0
      const nextHeight = contentRef.current?.offsetHeight ?? 0
      if (nextWidth > 0) setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth))
      if (nextHeight > 0) setNativeHeight((prev) => (prev === nextHeight ? prev : nextHeight))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    if (containerRef.current) observer.observe(containerRef.current)
    if (contentRef.current) observer.observe(contentRef.current)
    return () => observer.disconnect()
  }, [snapshot])

  const baseScale = containerWidth > 0 ? containerWidth / NATIVE_A4_WIDTH : 0.45
  const effectiveScale = baseScale * zoom
  const scaledWidth = containerWidth > 0 ? containerWidth * zoom : undefined
  const scaledHeight = Math.ceil(nativeHeight * effectiveScale)

  return (
    <div className="scaled-document" ref={containerRef}>
      <div
        className="scaled-document__frame"
        style={{
          width: scaledWidth ?? '100%',
          height: scaledHeight,
        }}
      >
        <div
          ref={contentRef}
          className="scaled-document__native"
          style={{
            width: NATIVE_A4_WIDTH,
            transform: `scale(${effectiveScale})`,
            transformOrigin: 'top left',
          }}
        >
          <QuotationDocument snapshot={snapshot} />
        </div>
      </div>
    </div>
  )
}
