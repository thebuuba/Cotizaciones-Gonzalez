import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { calculateMaterialTotal, calculateQuotationTotals, formatMoney } from '../../domain/money'
import type { QuotationSnapshot } from '../../domain/types'
import { QuotationDocument } from '../export/QuotationDocument'
import { createExportDiagnostics } from '../export/exportDiagnostics'
import { exportQuotationImages, exportQuotationPdf, shareOrDownload } from '../export/exportService'
import { formatDate, formatQuantity } from './presentation'
const nextPaint = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
async function letLoadingScreenPaint(): Promise<void> { await nextPaint(); await nextPaint() }

export function buildQuotationShareText(snapshot: QuotationSnapshot): string { const totals = calculateQuotationTotals(snapshot.materialItems, snapshot.quotation.laborMinor); const materials = snapshot.materialItems.length ? snapshot.materialItems.map((item, index) => `${index + 1}. ${item.description} — ${formatQuantity(item.quantityMilli)} ${item.unit} × ${formatMoney(item.unitPriceMinor)} = ${formatMoney(calculateMaterialTotal(item))}`) : ['Sin materiales registrados.']; return [snapshot.business.businessName, `Cotización ${snapshot.quotation.number}`, `Cliente: ${snapshot.quotation.clientName}`, snapshot.quotation.clientAddress ? `Dirección: ${snapshot.quotation.clientAddress}` : '', `Fecha: ${formatDate(snapshot.quotation.issueDate)}`, '', 'Materiales:', ...materials, '', `Total de materiales: ${formatMoney(totals.materialsMinor)}`, `Mano de obra: ${formatMoney(totals.laborMinor)}`, `Total general: ${formatMoney(totals.totalMinor)}`, snapshot.quotation.observations ? `\nObservaciones: ${snapshot.quotation.observations}` : ''].filter((line) => line !== '').join('\n') }

export function useQuotationExport(snapshot: QuotationSnapshot) {
  const exportDocumentRef = useRef<HTMLDivElement>(null)
  const [exporting, setExporting] = useState<'pdf' | 'image' | 'share' | null>(null)
  const [exportReady, setExportReady] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const baseName = `${snapshot.quotation.number} ${snapshot.quotation.clientName}`
  const exportPages = () => Array.from(exportDocumentRef.current?.querySelectorAll<HTMLElement>('[data-export-page]') ?? [])
  const showReadyState = async () => { setExportReady(true); await nextPaint() }
  const beginExport = async (type: 'pdf' | 'image' | 'share') => { setExportReady(false); setExporting(type); setExportMessage(''); await letLoadingScreenPaint() }
  const shareQuotation = async () => {
    if (exporting) return
    await beginExport('share')
    const text = buildQuotationShareText(snapshot)
    try {
      if ('share' in navigator && typeof navigator.share === 'function') { await showReadyState(); await navigator.share({ title: `Cotización ${snapshot.quotation.number}`, text }); setExportMessage('Cotización compartida') }
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); setExportMessage('Resumen copiado al portapapeles') }
      else throw new Error('Compartir no disponible')
    } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) setExportMessage('No se pudo compartir la cotización. Intenta nuevamente.') }
    finally { setExportReady(false); setExporting(null) }
  }
  const exportPdf = async () => {
    if (exporting) return
    await beginExport('pdf')
    const pages = exportPages()
    const diagnostics = createExportDiagnostics('pdf', snapshot.quotation.id, pages.length)
    await diagnostics.start()
    try { const file = await exportQuotationPdf(pages, baseName, diagnostics.progress); const result = await shareOrDownload([file], showReadyState, diagnostics.progress); await diagnostics.success({ bytes: file.size, result }); setExportMessage('PDF preparado') }
    catch (error) { await diagnostics.error(error); setExportMessage('No se pudo exportar el PDF. Intenta nuevamente.') }
    finally { setExportReady(false); setExporting(null) }
  }
  const exportImages = async () => {
    if (exporting) return
    await beginExport('image')
    const pages = exportPages()
    const diagnostics = createExportDiagnostics('image', snapshot.quotation.id, pages.length)
    await diagnostics.start()
    try { const files = await exportQuotationImages(pages, baseName, diagnostics.progress); const result = await shareOrDownload(files, showReadyState, diagnostics.progress); await diagnostics.success({ files: files.length, bytes: files.reduce((sum, file) => sum + file.size, 0), result }); setExportMessage('Imagen preparada') }
    catch (error) { await diagnostics.error(error); setExportMessage('No se pudo exportar la imagen. Intenta nuevamente.') }
    finally { setExportReady(false); setExporting(null) }
  }
  const copy = exportReady ? ['Listo para compartir', 'Selecciona dónde deseas enviar o guardar el archivo.'] : exporting === 'pdf' ? ['Preparando PDF…', 'Generando el documento.'] : exporting === 'image' ? ['Preparando imagen…', 'Renderizando la cotización.'] : ['Abriendo opciones…', 'Preparando la cotización para compartir.']
  const overlay = exporting ? createPortal(<div className="quotation-export-loading" role="status" aria-live="assertive"><div className="quotation-export-loading__card">{exportReady ? <CheckCircle2 className="quotation-export-loading__check" aria-hidden="true" /> : <Loader2 className="quotation-export-loading__spinner" aria-hidden="true" />}<strong>{copy[0]}</strong><span>{copy[1]}</span></div></div>, document.body) : null
  const stage = <div className="quotation-export-stage" aria-hidden="true"><div ref={exportDocumentRef}><QuotationDocument snapshot={snapshot} /></div></div>
  return { exporting, exportMessage, shareQuotation, exportPdf, exportImages, overlay, stage }
}
