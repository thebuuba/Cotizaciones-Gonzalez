import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { FileText, Plus, Search, Send, ShieldCheck, X, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { calculateQuotationTotals, formatMoney } from '../../domain/money'
import type { QuotationSnapshot } from '../../domain/types'

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

function matchesQuotationSearch(snapshot: QuotationSnapshot, tokens: string[]): boolean {
  const { quotation, materialItems } = snapshot
  const haystack = normalizeSearchText([
    quotation.clientName,
    quotation.clientAddress,
    quotation.number,
    quotation.observations,
    ...materialItems.map((item) => item.description),
  ].join(' '))
  return tokens.every((token) => haystack.includes(token))
}

export function QuotationsPage({ quotations, loading = false }: { quotations: QuotationSnapshot[]; loading?: boolean }) {
  const [search, setSearch] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const deferredSearch = useDeferredValue(search)
  const trimmedSearch = search.trim()

  const searchTokens = useMemo(
    () => normalizeSearchText(deferredSearch).split(/\s+/).filter(Boolean),
    [deferredSearch],
  )

  const filtered = useMemo(
    () => (searchTokens.length ? quotations.filter((snapshot) => matchesQuotationSearch(snapshot, searchTokens)) : quotations),
    [quotations, searchTokens],
  )

  const clearSearch = () => {
    setSearch('')
    searchInputRef.current?.focus()
  }

  const showSearch = loading || quotations.length > 0
  const isSearching = searchTokens.length > 0

  return <div className="quotations-page">
    <div className="quotation-page-heading"><PageHeader title="Cotizaciones" /><Link aria-label="Nueva cotización" className="quotation-new-button" to="/cotizaciones/nueva"><Plus aria-hidden="true" /><span>Nueva</span></Link></div>
    {showSearch && <div className="quotation-search" role="search">
      <Search className="quotation-search__icon" aria-hidden="true" />
      <label className="sr-only" htmlFor="quotations-search">Buscar cotizaciones</label>
      <input
        id="quotations-search"
        ref={searchInputRef}
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && search) {
            event.preventDefault()
            setSearch('')
          }
        }}
        placeholder="Buscar cliente, lugar o número"
        autoComplete="off"
        spellCheck={false}
        disabled={loading}
      />
      {search && <button className="quotation-search__clear" type="button" onClick={clearSearch} aria-label="Limpiar búsqueda"><X aria-hidden="true" /></button>}
    </div>}
    {!loading && isSearching && filtered.length > 0 && <p className="quotation-search-summary" role="status" aria-live="polite">{filtered.length === 1 ? '1 resultado' : `${filtered.length} resultados`}</p>}
    {loading ? <p className="loading-state" role="status" aria-live="polite">Cargando cotizaciones…</p> : !quotations.length ? <EmptyState Icon={FileText} title="No hay cotizaciones" description="Crea tu primera cotización y aparecerá en esta lista." action={<Link className="button button--primary" to="/cotizaciones/nueva">Crear cotización</Link>} /> : filtered.length ? <ul className="quotation-list" aria-label="Lista de cotizaciones">{filtered.map((snapshot) => {
      const { quotation, materialItems } = snapshot
      const total = calculateQuotationTotals(materialItems, quotation.laborMinor).totalMinor
      const QuotationIcon = quotation.status === 'approved' ? ShieldCheck : quotation.status === 'sent' ? Send : quotation.status === 'rejected' ? XCircle : FileText
      return <li className={`quotation-list-card quotation-list-card--${quotation.status}`} key={quotation.id}><Link className="quotation-card-main" to={`/cotizaciones/${quotation.id}`}><span className="quotation-card-icon"><QuotationIcon aria-hidden="true" /></span><span className="quotation-card-copy"><strong>{quotation.clientName}</strong><small>{quotation.clientAddress}</small></span><span className="quotation-card-total"><strong>{formatMoney(total)}</strong></span></Link></li>
    })}</ul> : <div className="quotation-search-empty"><EmptyState Icon={Search} title="Sin resultados" description={`No encontramos cotizaciones para “${trimmedSearch}”.`} action={<button className="button button--primary" type="button" onClick={clearSearch}>Limpiar búsqueda</button>} /></div>}
  </div>
}
