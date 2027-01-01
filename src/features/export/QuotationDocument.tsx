import { Award, CheckCircle2, Grid2X2, Hammer, Heart, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo } from 'react'

import banreservasLogo from '../../assets/bank-logos/banreservas.svg'
import santacruzLogo from '../../assets/bank-logos/santacruz.png'
import scotiabankLogo from '../../assets/bank-logos/scotiabank.svg'
import { calculateMaterialTotal, calculateQuotationTotals, formatMoney } from '../../domain/money'
import type { BusinessProfile, MaterialItem, QuotationSnapshot } from '../../domain/types'
import { paginateDocument } from './documentPagination'
import '../../styles/quotation-document.css'

const A4_USABLE_HEIGHT = 1055

function countWrappedLines(text: string, charsPerLine: number): number {
  const normalized = text.trim()
  if (!normalized) return 1
  return normalized
    .split(/\r?\n/)
    .reduce((total, line) => total + Math.max(1, Math.ceil(line.trim().length / charsPerLine)), 0)
}

export function estimateRowHeight(item: MaterialItem): number {
  const descriptionLines = countWrappedLines(item.description, 26)
  const unitLines = countWrappedLines(item.unit, 9)
  const lines = Math.max(descriptionLines, unitLines)
  return 40 + (lines - 1) * 22
}

export function estimateFirstPageCapacity(snapshot: QuotationSnapshot): number {
  const businessLines = countWrappedLines(snapshot.business.businessName, 21)
  const taglineLines = snapshot.business.tagline.trim() ? countWrappedLines(snapshot.business.tagline, 34) : 0
  const clientNameLines = countWrappedLines(snapshot.quotation.clientName, 22)
  const clientAddressLines = countWrappedLines(snapshot.quotation.clientAddress || 'Sin dirección', 30)
  const headerOverhead = 142 + Math.max(0, businessLines - 2) * 28 + Math.max(0, taglineLines - 1) * 20
  const clientOverhead = 98 + Math.max(0, Math.max(clientNameLines, clientAddressLines) - 1) * 26
  const tableHeaderOverhead = 34
  return Math.max(500, A4_USABLE_HEIGHT - headerOverhead - clientOverhead - tableHeaderOverhead)
}

export function estimateClosingHeight(snapshot: QuotationSnapshot): number {
  const observationsLines = countWrappedLines(snapshot.quotation.observations || 'Sin observaciones.', 76)
  const termsLines = snapshot.business.terms.reduce((sum, term) => sum + countWrappedLines(term, 74), 0)
  const bankRowsHeight = 24 + Math.max(1, snapshot.business.bankAccounts.length) * 50
  const managerLines = countWrappedLines(snapshot.business.managerName, 28)
  const rightColumnHeight = 182 + Math.max(0, managerLines - 1) * 21

  const totalsHeight = 84
  const observationsHeight = 32 + observationsLines * 25
  const termsHeight = snapshot.business.terms.length > 0 ? 42 + termsLines * 23 + snapshot.business.terms.length * 5 : 0
  const businessStripHeight = 42 + Math.max(bankRowsHeight, rightColumnHeight)
  const footerHeight = 66

  return totalsHeight + observationsHeight + termsHeight + businessStripHeight + footerHeight
}

function formatQuantity(quantityMilli: number): string {
  return new Intl.NumberFormat('es-DO', { maximumFractionDigits: 3 }).format(quantityMilli / 1000)
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}

function useBlobUrl(blob?: Blob): string | undefined {
  const url = useMemo(
    () => (!blob || typeof URL.createObjectURL !== 'function' ? undefined : URL.createObjectURL(blob)),
    [blob],
  )
  useEffect(() => () => {
    if (url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
  }, [url])
  return url
}

function Brand({
  business,
  logoUrl,
  compact = false,
  mini = false,
  headerPhone,
}: {
  business: BusinessProfile
  logoUrl?: string
  compact?: boolean
  mini?: boolean
  headerPhone?: string
}) {
  return (
    <div className={`document-brand${compact ? ' document-brand--compact' : ''}${mini ? ' document-brand--mini' : ''}`}>
      {logoUrl ? (
        <img className="document-business-logo" src={logoUrl} alt={business.businessName} />
      ) : (
        <div className="document-mark">
          <Grid2X2 aria-hidden="true" />
          <Hammer aria-hidden="true" />
        </div>
      )}
      <div className="document-brand-copy">
        <strong>{business.businessName}</strong>
        {!compact && !mini && <span>{business.tagline}</span>}
        {!compact && !mini && headerPhone && (
          <div className="document-header-contact">
            <Phone aria-hidden="true" />
            <strong>{headerPhone}</strong>
          </div>
        )}
      </div>
    </div>
  )
}

function MaterialTable({ items, startIndex }: { items: MaterialItem[]; startIndex: number }) {
  const compact = items.length > 0 && items.length < 4
  return (
    <div className={`document-table${compact ? ' document-table--compact' : ''}`} role="table">
      <div role="rowgroup">
        <div className="document-table-row document-table-heading" role="row">
          <div role="columnheader">#</div>
          <div role="columnheader">DESCRIPCIÓN</div>
          <div role="columnheader">CANT.</div>
          <div role="columnheader">UND.</div>
          <div role="columnheader">PRECIO</div>
          <div role="columnheader">TOTAL</div>
        </div>
      </div>
      <div role="rowgroup">
        {items.map((item, index) => (
          <div className="document-table-row" role="row" key={item.id}>
            <div role="cell">{startIndex + index + 1}</div>
            <div role="cell">{item.description}</div>
            <div role="cell">{formatQuantity(item.quantityMilli)}</div>
            <div role="cell">{item.unit}</div>
            <div role="cell">{formatMoney(item.unitPriceMinor)}</div>
            <div role="cell">{formatMoney(calculateMaterialTotal(item))}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

const bankLogos: Record<string, string> = {
  banreservas: banreservasLogo,
  reservas: banreservasLogo,
  'santa cruz': santacruzLogo,
  'banco santa cruz': santacruzLogo,
  scotiabank: scotiabankLogo,
}

function getBankLogo(bankName: string): string | null {
  const lower = bankName.toLowerCase()
  for (const [key, logo] of Object.entries(bankLogos)) if (lower.includes(key)) return logo
  return null
}

function ClosingBlocks({ snapshot, logoUrl, stampUrl }: { snapshot: QuotationSnapshot; logoUrl?: string; stampUrl?: string }) {
  const { business, quotation, materialItems } = snapshot
  const totals = calculateQuotationTotals(materialItems, quotation.laborMinor)

  return (
    <div className="document-closing document-closing--commercial">
      <div className="document-summary-grid">
        <section className="document-totals document-totals--commercial" aria-label="Resumen económico">
          <div>
            <span>Materiales</span>
            <strong>{formatMoney(totals.materialsMinor)}</strong>
          </div>
          <div>
            <span>Mano de obra</span>
            <strong>{formatMoney(totals.laborMinor)}</strong>
          </div>
          <div className="document-grand-total">
            <span>Total general</span>
            <strong>{formatMoney(totals.totalMinor)}</strong>
          </div>
        </section>
        <section className="document-clean-section document-observations-clean">
          <h3>OBSERVACIONES</h3>
          <p>{quotation.observations || 'Sin observaciones.'}</p>
        </section>
      </div>

      {business.terms.length > 0 && (
        <section className="document-clean-section document-terms-clean">
          <h3>TÉRMINOS Y CONDICIONES</h3>
          <div className="document-terms-list">
            {business.terms.map((term, index) => (
              <p key={`${index}-${term}`}>
                <CheckCircle2 aria-hidden="true" />
                <span>{term}</span>
              </p>
            ))}
          </div>
        </section>
      )}

      <section className="document-business-strip document-business-strip--commercial">
        <div className="document-contact-col document-contact-col--accounts">
          <span className="document-contact-label">DATOS PARA PAGO</span>
          {business.bankAccounts.map((account) => {
            const bankLogo = getBankLogo(account.bank)
            return (
              <div className="document-bank-row" key={account.id}>
                {bankLogo && (
                  <span className="document-bank-logo-frame">
                    <img className="document-bank-logo" src={bankLogo} alt={account.bank} />
                  </span>
                )}
                <div className="document-bank-info">
                  <strong>{account.bank}</strong>
                  <span>{account.type} · {account.number}</span>
                </div>
              </div>
            )
          })}
        </div>

        <div className="document-contact-side">
          <div className="document-contact-col document-contact-col--contact">
            <span className="document-contact-label">CONTACTO</span>
            <div className="document-phone-row">
              <Phone aria-hidden="true" />
              <div>
                <strong>{business.directPhone}</strong>
                <small>LLAMADAS DIRECTAS</small>
              </div>
            </div>
            <div className="document-phone-row">
              <MessageCircle aria-hidden="true" />
              <div>
                <strong>{business.whatsappPhone}</strong>
                <small>WHATSAPP</small>
              </div>
            </div>
          </div>

          <div className="document-contact-col document-contact-col--identity">
            <span className="document-contact-label">RESPONSABLE</span>
            <div className="document-identity-row">
              {stampUrl ? (
                <img className="document-stamp" src={stampUrl} alt="Sello del negocio" />
              ) : (
                <Brand business={business} logoUrl={logoUrl} mini />
              )}
              <div className="document-identity-copy">
                <div className="manager-name">{business.managerName}</div>
                <div className="manager-title">{business.managerTitle}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="document-footer document-footer--commercial">
        <div className="document-footer-points">
          <p><ShieldCheck aria-hidden="true" /><span>{business.footerQuality}</span></p>
          <p><Award aria-hidden="true" /><span>{business.footerCommitment}</span></p>
        </div>
        <strong>{business.footerFaith} <Heart aria-hidden="true" /></strong>
      </footer>
    </div>
  )
}

export function QuotationDocument({
  snapshot,
  rowHeight = estimateRowHeight,
}: {
  snapshot: QuotationSnapshot
  rowHeight?: (item: MaterialItem) => number
}) {
  const logoUrl = useBlobUrl(snapshot.business.logoBlob)
  const stampUrl = useBlobUrl(snapshot.business.stampBlob)
  const pages = paginateDocument(snapshot.materialItems, {
    firstPageCapacity: estimateFirstPageCapacity(snapshot),
    continuationPageCapacity: 930,
    closingHeight: estimateClosingHeight(snapshot),
    rowHeight,
  })
  let startIndex = 0

  return (
    <div className="document-preview" aria-label="Vista previa de la cotización">
      {pages.map((page) => {
        const pageStart = startIndex
        startIndex += page.items.length
        return (
          <article
            className="quotation-page quotation-page--commercial"
            data-export-page
            data-testid={`quotation-page-${page.pageNumber}`}
            key={page.pageNumber}
          >
            {page.isFirst ? (
              <>
                <header className="document-header document-header--commercial">
                  <div className="document-header-band">
                    <Brand
                      business={snapshot.business}
                      logoUrl={logoUrl}
                      headerPhone={snapshot.business.headerPhone}
                    />
                    <div className="document-title-copy">
                      <span>PROPUESTA COMERCIAL</span>
                      <h2>COTIZACIÓN</h2>
                      <div className="document-title-meta">
                        <small>{snapshot.quotation.number}</small>
                        <div className="document-date">
                          <span>FECHA</span>
                          <strong>{formatDate(snapshot.quotation.issueDate)}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </header>
                <section className="document-client document-client--commercial">
                  <h3>CLIENTE</h3>
                  <div className="document-client-fields">
                    <p>
                      <strong>Nombre</strong>
                      <span>{snapshot.quotation.clientName}</span>
                    </p>
                    <p>
                      <strong>Dirección</strong>
                      <span>{snapshot.quotation.clientAddress}</span>
                    </p>
                  </div>
                </section>
              </>
            ) : (
              <header className="document-continuation">
                <Brand business={snapshot.business} logoUrl={logoUrl} compact />
                <div>
                  <span>{snapshot.quotation.number}</span>
                  <small>Página {page.pageNumber}</small>
                </div>
              </header>
            )}
            {page.items.length > 0 && <MaterialTable items={page.items} startIndex={pageStart} />}
            {page.includesClosing && <ClosingBlocks snapshot={snapshot} logoUrl={logoUrl} stampUrl={stampUrl} />}
            <div className="document-page-number">
              <span>{snapshot.quotation.number}</span>
              <span>Página {page.pageNumber} de {pages.length}</span>
            </div>
          </article>
        )
      })}
    </div>
  )
}
