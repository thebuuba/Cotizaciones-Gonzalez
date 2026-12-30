import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Copy, EllipsisVertical, Eye, FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader'
import { EmptyState } from '../../components/EmptyState'
import { SwipeButton } from '../../components/SwipeButton'
import { Menu, SegmentBar, statuses } from '../../components/Ui'
import { formatMoney } from '../../domain/money'
import type { QuotationSnapshot, QuotationStatus } from '../../domain/types'
import { formatDate, totalOf } from './presentation'

function normalizeSearchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim()
}
function matchesQuotationSearch(snapshot: QuotationSnapshot, tokens: string[]): boolean {
  const { quotation, materialItems } = snapshot
  const haystack = normalizeSearchText([quotation.clientName, quotation.clientAddress, quotation.number, quotation.observations, ...materialItems.map((item) => item.description)].join(' '))
  return tokens.every((token) => haystack.includes(token))
}
export function QuotationsPage({ quotations, loading = false, onDuplicate, onDelete }: { quotations: QuotationSnapshot[]; loading?: boolean; onDuplicate?: (snapshot: QuotationSnapshot) => Promise<void>; onDelete?: (id: string) => Promise<void> }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<QuotationStatus | 'all'>('all')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const deferredSearch = useDeferredValue(search)
  useEffect(() => { if (params.get('buscar') === '1') inputRef.current?.focus() }, [params])
  const searchTokens = useMemo(() => normalizeSearchText(deferredSearch).split(/\s+/).filter(Boolean), [deferredSearch])
  const scoped = useMemo(() => quotations.filter((snapshot) => matchesQuotationSearch(snapshot, searchTokens)), [quotations, searchTokens])
  const filtered = status === 'all' ? scoped : scoped.filter(({ quotation }) => quotation.status === status)
  const total = filtered.reduce((sum, item) => sum + totalOf(item), 0)
  const clearSearch = () => { setSearch(''); inputRef.current?.focus() }
  const action = async (run: () => Promise<void>, success: string) => {
    if (busy) return
    setBusy(true); setMessage('')
    try { await run(); setMessage(success) } catch { setMessage('No se pudo completar la acción. Inténtalo de nuevo.') } finally { setBusy(false) }
  }
  return <div className="quotations-page" aria-busy={busy}>
    <AppHeader /><h1>Cotizaciones</h1>
    <div className="quotation-search" role="search"><Search aria-hidden="true" /><label className="sr-only" htmlFor="quotations-search">Buscar cotizaciones</label><input id="quotations-search" ref={inputRef} type="search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') clearSearch() }} placeholder="Buscar cliente, lugar o número" autoComplete="off" spellCheck={false} disabled={loading} />{search && <button className="quotation-search__clear" type="button" onClick={clearSearch} aria-label="Limpiar búsqueda"><X aria-hidden="true" /></button>}</div>
    <section className="quotation-list-total" aria-label="Total cotizado"><span>Total cotizado</span><strong className="numeric">{formatMoney(total).replace(/^RD\$\s*/, '')}<span className="currency-unit">RD$</span></strong><SegmentBar label="Distribución por estado" segments={statuses.map((item) => ({ value: filtered.filter(({ quotation }) => quotation.status === item.value).reduce((sum, quote) => sum + totalOf(quote), 0), color: `var(--pastel-${({ approved: 'green', sent: 'blue', draft: 'yellow', rejected: 'peach' } as const)[item.value]})` }))} /></section>
    <div className="status-filters" role="group" aria-label="Filtrar por estado"><button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')}>Todas {scoped.length}</button>{statuses.map((item) => <button type="button" key={item.value} aria-pressed={status === item.value} onClick={() => setStatus(item.value)}><span className={`status-dot status-dot--${item.value}`} />{item.label} {scoped.filter(({ quotation }) => quotation.status === item.value).length}</button>)}</div>
    {searchTokens.length > 0 && filtered.length > 0 && <p className="quotation-search-summary" role="status">{filtered.length === 1 ? '1 resultado' : `${filtered.length} resultados`}</p>}
    {message && <p className="form-message" role="status">{message}</p>}
    {loading ? <p className="loading-state" role="status">Cargando cotizaciones…</p> : !quotations.length ? <EmptyState Icon={FileText} title="No hay cotizaciones" description="Crea tu primera cotización y aparecerá en esta lista." action={<Link className="button button--primary" to="/cotizaciones/nueva">Crear cotización</Link>} /> : filtered.length ? <ul className="quotation-list" aria-label="Lista de cotizaciones">{filtered.map((snapshot) => {
      const { quotation } = snapshot
      return <li className={`quotation-list-card quotation-list-card--${quotation.status}`} key={quotation.id}>
        <Link className="quotation-card-main" to={`/cotizaciones/${quotation.id}`} aria-label={`${quotation.clientName}, ${formatMoney(totalOf(snapshot))}`}><strong>{quotation.clientName}</strong><small>{quotation.clientAddress}</small></Link>
        <Menu label={`Opciones de ${quotation.number}`} icon={<EllipsisVertical />}><Link role="menuitem" to={`/cotizaciones/${quotation.id}`}><Eye />Ver</Link><Link role="menuitem" to={`/cotizaciones/${quotation.id}/editar`}><Pencil />Editar</Link><button role="menuitem" type="button" disabled={!onDuplicate || busy} onClick={() => void action(() => onDuplicate!(snapshot), 'Cotización duplicada')}><Copy />Duplicar</button><button role="menuitem" type="button" className="danger" disabled={!onDelete || busy} onClick={() => { if (window.confirm('¿Seguro que deseas eliminar esta cotización?')) void action(() => onDelete!(quotation.id), 'Cotización eliminada') }}><Trash2 />Eliminar</button></Menu>
        <Link className="quotation-card-metric" to={`/cotizaciones/${quotation.id}`}><strong>{formatMoney(totalOf(snapshot))}</strong><small>Total</small></Link><div className="quotation-card-metric"><strong>{statuses.find((item) => item.value === quotation.status)?.label}</strong><small>{formatDate(quotation.issueDate)}</small></div>
      </li>
    })}</ul> : <EmptyState Icon={Search} title="Sin resultados" description={search ? `No encontramos cotizaciones para “${search.trim()}”.` : 'No hay cotizaciones con estos filtros.'} action={<button className="button button--primary" type="button" onClick={() => { clearSearch(); setStatus('all') }}>Limpiar filtros</button>} />}
    <div className="floating-action floating-action--above-tabs"><SwipeButton icon={<Plus />} onActivate={() => navigate('/cotizaciones/nueva')}>Nueva cotización</SwipeButton></div>
  </div>
}
