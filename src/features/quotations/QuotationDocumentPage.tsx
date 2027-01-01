import { useRef, useState, type TouchEvent } from 'react'
import { ChevronLeft, FileDown, Minus, Plus, Share2 } from 'lucide-react'
import { CircleButton, CircleLink } from '../../components/Ui'
import type { QuotationSnapshot } from '../../domain/types'
import { ScaledDocumentPreview } from './ScaledDocumentPreview'
import { useQuotationExport } from './useQuotationExport'

export function QuotationDocumentPage({ snapshot }: { snapshot: QuotationSnapshot }) {
  const [zoom, setZoom] = useState(1)
  const pinch = useRef<{ distance: number; zoom: number } | null>(null)
  const actions = useQuotationExport(snapshot)
  const clamp = (value: number) => Math.max(.75, Math.min(3, value))
  const startPinch = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 2) { pinch.current = null; return }
    const [a, b] = [event.touches[0], event.touches[1]]
    pinch.current = { distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), zoom }
  }
  const movePinch = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 2 || !pinch.current) return
    if (event.cancelable) event.preventDefault()
    const [a, b] = [event.touches[0], event.touches[1]]
    setZoom(clamp(pinch.current.zoom * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / Math.max(1, pinch.current.distance)))
  }
  return <div className="quotation-document-page" aria-busy={Boolean(actions.exporting)}>
    {actions.overlay}
    <div className="quotation-topbar">
      <CircleLink label="Volver a la cotización" to={`/cotizaciones/${snapshot.quotation.id}`}><ChevronLeft /></CircleLink>
      <strong>{snapshot.quotation.number}</strong>
      <div className="document-page-actions">
        <div className="document-toolbar__zoom">
          <CircleButton label="Alejar" onClick={() => setZoom((value) => clamp(value - .25))} disabled={zoom <= .75}><Minus /></CircleButton>
          <CircleButton label="Acercar" onClick={() => setZoom((value) => clamp(value + .25))} disabled={zoom >= 3}><Plus /></CircleButton>
        </div>
        <CircleButton label="Compartir" disabled={Boolean(actions.exporting)} onClick={() => void actions.shareQuotation()}><Share2 /></CircleButton>
        <CircleButton className="circle-button--primary" label="Exportar PDF" disabled={Boolean(actions.exporting)} onClick={() => void actions.exportPdf()}><FileDown /></CircleButton>
      </div>
    </div>
    <span className="sr-only" role="status">Zoom {Math.round(zoom * 100)}%</span>
    <div className="document-viewport" data-document-zoom onTouchStart={startPinch} onTouchMove={movePinch} onTouchEnd={() => { pinch.current = null }} onTouchCancel={() => { pinch.current = null }} onDoubleClick={() => setZoom((value) => value > 1 ? 1 : 2)}>
      <ScaledDocumentPreview snapshot={snapshot} zoom={zoom} />
    </div>
    {actions.exportMessage && <p className="quotation-export-message" role="status">{actions.exportMessage}</p>}
    {actions.stage}
  </div>
}
