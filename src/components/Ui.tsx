import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { QuotationStatus } from '../domain/types'

export const statuses: { value: QuotationStatus; label: string }[] = [
  { value: 'approved', label: 'Aprobada' }, { value: 'sent', label: 'Enviada' },
  { value: 'draft', label: 'Borrador' }, { value: 'rejected', label: 'Rechazada' },
]
export function CircleButton({ label, children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className={`circle-button ${className}`} aria-label={label} {...props}>{children}</button>
}
export function CircleLink({ to, label, children, className = '' }: { to: string; label: string; children: ReactNode; className?: string }) {
  return <Link to={to} aria-label={label} className={`circle-button ${className}`}>{children}</Link>
}
export function Menu({ label, children, icon, className = '' }: { label: string; children: ReactNode; icon: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  return <div className={`ui-menu ${className}`} ref={ref} onKeyDown={(event) => { if (event.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus() } }}>
    <CircleButton label={label} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>{icon}</CircleButton>
    {open && <div className="ui-menu__panel" role="menu" aria-label={label} onClick={() => setOpen(false)}>{children}</div>}
  </div>
}
export function StatusDropdown({ status, onChange, label = 'Estado de la cotización' }: { status: QuotationStatus; onChange: (status: QuotationStatus) => void | Promise<void>; label?: string }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  const update = async (next: QuotationStatus) => {
    setOpen(false); setSaving(true); setError('')
    try { await onChange(next) } catch { setError('No se pudo guardar el estado.') } finally { setSaving(false) }
  }
  return <div className="status-dropdown" ref={ref} onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false) }}>
    <button type="button" className="status-pill" aria-label={`${label}: ${statuses.find((item) => item.value === status)?.label}`} aria-haspopup="menu" aria-expanded={open} disabled={saving} onClick={() => setOpen(!open)}><span className={`status-dot status-dot--${status}`} />{statuses.find((item) => item.value === status)?.label}<ChevronDown aria-hidden="true" /></button>
    {open && <div className="ui-menu__panel status-dropdown__panel" role="menu" aria-label={label}>{statuses.map((item) => <button role="menuitemradio" aria-checked={status === item.value} type="button" key={item.value} onClick={() => void update(item.value)}><span className={`status-dot status-dot--${item.value}`} />{item.label}</button>)}</div>}
    {error && <span className="field-error" role="alert">{error}</span>}
  </div>
}
export function Ring({ value, size = 104, color = 'var(--pastel-peach)', children }: { value: number; size?: number; color?: string; children: ReactNode }) {
  const radius = (size - 7) / 2
  const circumference = 2 * Math.PI * radius
  return <div className="metric-ring"><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><g transform={`rotate(135 ${size / 2} ${size / 2})`}><circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" opacity=".1" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${circumference * .75} ${circumference}`} /><circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${circumference * .75 * Math.min(1, Math.max(0, value))} ${circumference}`} /></g></svg><div className="metric-ring__label">{children}</div></div>
}
export function SegmentBar({ segments, label }: { segments: { value: number; color: string }[]; label: string }) {
  const total = segments.reduce((sum, item) => sum + item.value, 0)
  let offset = 0
  return <svg className="segment-bar" viewBox="0 0 100 28" preserveAspectRatio="none" role="img" aria-label={label}><rect width="100" height="28" fill="var(--card)" />{total > 0 && segments.map((item, index) => { const width = item.value / total * 100; const x = offset; offset += width; return <rect key={index} x={x} width={width} height="28" fill={item.color} /> })}</svg>
}
export function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.querySelector<HTMLElement>('input,textarea,button')?.focus()
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current()
      if (event.key !== 'Tab') return
      const nodes = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),textarea,select,a[href]') ?? [])
      const first = nodes[0], last = nodes.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', keydown); previous?.focus() }
  }, [])
  return createPortal(<div className="ui-sheet-overlay" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="ui-sheet" ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId}><header><h2 id={titleId}>{title}</h2><CircleButton label="Cerrar" onClick={onClose}><X /></CircleButton></header>{children}</div></div>, document.body)
}
