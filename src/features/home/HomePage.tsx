import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BadgeCheck, BarChart2, ChevronDown, ChevronRight, FileText, Hammer, Pencil, Plus, ReceiptText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader'
import { EmptyState } from '../../components/EmptyState'
import { CircleLink, Ring, StatusDropdown } from '../../components/Ui'
import { calculateQuotationTotals, formatMoney } from '../../domain/money'
import type { QuotationSnapshot, QuotationStatus } from '../../domain/types'
import { compactMoney, localDateKey, monthLabel, totalOf } from '../quotations/presentation'

export function HomePage({ businessName, managerName, quotations, loading = false, onStatusChange }: { businessName: string; managerName?: string; quotations: QuotationSnapshot[]; loading?: boolean; onStatusChange?: (snapshot: QuotationSnapshot, status: QuotationStatus) => void | Promise<void> }) {
  const currentMonth = localDateKey(new Date()).slice(0, 7)
  const [month, setMonth] = useState(currentMonth)
  const [monthMenuOpen, setMonthMenuOpen] = useState(false)
  const monthMenuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!monthMenuOpen) return
    const close = (event: PointerEvent) => { if (!monthMenuRef.current?.contains(event.target as Node)) setMonthMenuOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [monthMenuOpen])
  const months = [...new Set([currentMonth, ...quotations.map(({ quotation }) => quotation.issueDate.slice(0, 7))])].sort().reverse()
  const monthly = quotations.filter(({ quotation }) => quotation.issueDate.startsWith(month))
  const total = monthly.reduce((sum, item) => sum + totalOf(item), 0)
  const approved = monthly.filter(({ quotation }) => quotation.status === 'approved')
  const approvedTotal = approved.reduce((sum, item) => sum + totalOf(item), 0)
  const historyTotal = quotations.reduce((sum, item) => sum + totalOf(item), 0)
  const recent = [...quotations].sort((a, b) => b.quotation.updatedAt.localeCompare(a.quotation.updatedAt))
  const featured = recent.find(({ quotation }) => quotation.status === 'draft' || quotation.status === 'sent') ?? recent[0]
  const featuredTotals = featured ? calculateQuotationTotals(featured.materialItems, featured.quotation.laborMinor) : undefined
  const history = [...new Set(quotations.map(({ quotation }) => quotation.issueDate.slice(0, 7)))].sort().slice(-7).map((key) => quotations.filter(({ quotation }) => quotation.issueDate.startsWith(key)).reduce((sum, item) => sum + totalOf(item), 0))
  const max = Math.max(1, ...history), min = Math.min(0, ...history)
  const points = history.length === 0
    ? '0,24 100,24'
    : history.length === 1
      ? '0,15 100,15'
      : history.map((value, index) => `${index / (history.length - 1) * 100},${28 - (value - min) / Math.max(1, max - min) * 25}`).join(' ')
  return <div className="dashboard">
    <AppHeader home managerName={managerName} />
    <div className="page-title-row"><h1>{businessName}</h1><CircleLink className="circle-button--primary" to="/cotizaciones/nueva" label="Nueva cotización"><Plus /></CircleLink></div>
    {loading ? <div className="loading-state" role="status">Cargando resumen…</div> : <>
      <section className="hero-card ticket-top" aria-label="Resumen mensual"><div className="hero-card__content"><div className="hero-card__title"><span className="circle-button circle-button--small"><BarChart2 aria-hidden="true" /></span><span>Cotizado<br />este mes</span></div><strong className="hero-card__value numeric">{compactMoney(total)}</strong><span className="hero-card__exact">{formatMoney(total)}</span><div className="month-select" ref={monthMenuRef} onKeyDown={(event) => { if (event.key === 'Escape') setMonthMenuOpen(false) }}><button type="button" className="month-select__trigger" aria-label="Mes del resumen" aria-haspopup="menu" aria-expanded={monthMenuOpen} onClick={() => setMonthMenuOpen((open) => !open)}><span>{monthLabel(month)}</span><ChevronDown aria-hidden="true" /></button>{monthMenuOpen && <div className="ui-menu__panel month-select__panel" role="menu" aria-label="Mes del resumen">{months.map((key) => <button key={key} type="button" role="menuitemradio" aria-checked={month === key} onClick={() => { setMonth(key); setMonthMenuOpen(false) }}>{monthLabel(key)}</button>)}</div>}</div></div><Ring value={total ? approvedTotal / total : 0} size={124} color="#ffffff"><strong>{Math.round(total ? approvedTotal / total * 100 : 0)}%</strong><small>aprobado</small></Ring></section>
      <div className="stats-grid"><Link className="stat-card" to="/cotizaciones"><div className="stat-card__heading"><span>Total<br />aprobado</span><span className="circle-button circle-button--small"><BadgeCheck aria-hidden="true" /></span></div><strong className="stat-card__value numeric">{compactMoney(approvedTotal)}<span className="currency-unit">RD$</span></strong><small>{approved.length} de {monthly.length} cotizaciones</small></Link><Link className="stat-card" to="/cotizaciones"><div className="stat-card__heading"><span>Historial<br />total</span><span className="circle-button circle-button--small"><ArrowUpRight aria-hidden="true" /></span></div><strong className="stat-card__value numeric">{compactMoney(historyTotal)}<span className="currency-unit">RD$</span></strong><svg className="sparkline" viewBox="0 0 100 30" preserveAspectRatio="none" role="img" aria-label="Historial mensual de cotizaciones"><polyline points={points} stroke="#7fc6da" strokeWidth="1.5" fill="none" /></svg></Link></div>
      {featured && featuredTotals ? <section className="featured-quote ticket-bottom" aria-label="Cotización destacada"><div className="featured-quote__header"><span className="circle-button circle-button--small"><Hammer aria-hidden="true" /></span><Link to={`/cotizaciones/${featured.quotation.id}`}><strong>{featured.quotation.clientName}</strong><small className="numeric">{formatMoney(featuredTotals.totalMinor)}</small></Link><CircleLink className="circle-button--small" to="/cotizaciones/nueva" label="Nueva cotización"><Plus /></CircleLink></div><dl className="featured-quote__metrics"><div><dt>Materiales</dt><dd className="numeric">{compactMoney(featuredTotals.materialsMinor)}</dd></div><div><dt>Mano de obra</dt><dd className="numeric">{compactMoney(featuredTotals.laborMinor)}</dd></div><div><dt>Artículos</dt><dd className="numeric">{featured.materialItems.length}</dd></div></dl><div className="featured-quote__footer"><StatusDropdown status={featured.quotation.status} onChange={(status) => onStatusChange?.(featured, status)} /><div><CircleLink className="circle-button--small" to={`/cotizaciones/${featured.quotation.id}/documento`} label="Ver documento"><ReceiptText /></CircleLink><CircleLink className="circle-button--small" to={`/cotizaciones/${featured.quotation.id}/editar`} label="Editar"><Pencil /></CircleLink></div></div></section> : <EmptyState Icon={FileText} title="Aún no hay cotizaciones" description="Crea la primera para comenzar a medir tu trabajo." action={<Link className="button button--primary" to="/cotizaciones/nueva">Crear cotización</Link>} />}
      {recent.length > 0 && <section className="recent-section"><div className="section-heading"><h2>Recientes</h2><Link to="/cotizaciones">Ver todas</Link></div><ul className="recent-list" aria-label="Cotizaciones recientes">{recent.slice(0, 4).map((snapshot) => <li key={snapshot.quotation.id}><Link className="recent-row" to={`/cotizaciones/${snapshot.quotation.id}`}><span className={`recent-row__icon tone-${snapshot.quotation.status}`}><FileText aria-hidden="true" /></span><span className="recent-row__copy"><strong>{snapshot.quotation.clientName}</strong><small>{snapshot.quotation.clientAddress}</small></span><strong className="numeric">{formatMoney(totalOf(snapshot))}</strong><ChevronRight aria-hidden="true" /></Link></li>)}</ul></section>}
    </>}
  </div>
}
