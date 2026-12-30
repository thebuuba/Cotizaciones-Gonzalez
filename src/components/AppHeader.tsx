import { useLiveQuery } from 'dexie-react-hooks'
import { Bell, ChevronLeft, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { businessProfileRepository, quotationRepository } from '../app/providers'
import { calculateQuotationTotals, formatMoney } from '../domain/money'
import { CircleLink, Menu } from './Ui'

export function AppHeader({ home = false, managerName }: { home?: boolean; managerName?: string }) {
  const profile = useLiveQuery(() => businessProfileRepository.get())
  const quotations = useLiveQuery(() => quotationRepository.list(), [], [])
  const name = managerName || profile?.managerName || ''
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('') || 'AM'
  const pending = quotations.filter(({ quotation }) => quotation.status === 'draft' || quotation.status === 'sent')
  return <div className="app-header" role="group" aria-label="Encabezado de la aplicación">
    {home ? <Link className="app-greeting" to="/ajustes"><span className="app-avatar">{initials}</span><span>{name ? `¡Hola, ${name.split(' ')[0]}!` : '¡Hola!'}</span></Link> : <CircleLink to="/" label="Volver"><ChevronLeft /></CircleLink>}
    <div className="app-header__actions"><CircleLink to="/cotizaciones?buscar=1" label="Buscar"><Search /></CircleLink><Menu label="Notificaciones" className="notification-menu" icon={<><Bell />{pending.length > 0 && <span className="notification-dot" />}</>}><div className="notification-list"><h2>Pendientes</h2>{pending.length ? pending.map((snapshot) => <Link key={snapshot.quotation.id} role="menuitem" to={`/cotizaciones/${snapshot.quotation.id}`}><strong>{snapshot.quotation.clientName}</strong><small>{snapshot.quotation.number} · {snapshot.quotation.status === 'draft' ? 'sin enviar' : 'esperando respuesta'} · {formatMoney(calculateQuotationTotals(snapshot.materialItems, snapshot.quotation.laborMinor).totalMinor)}</small></Link>) : <p>Todo al día</p>}</div></Menu></div>
  </div>
}
