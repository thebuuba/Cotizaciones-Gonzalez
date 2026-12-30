import { useRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react'
import { ChevronsRight, Plus } from 'lucide-react'

export function SwipeButton({ children, icon = <Plus />, onActivate, className = '', type = 'button', disabled, ...props }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & { children: ReactNode; icon?: ReactNode; onActivate?: () => void }) {
  const button = useRef<HTMLButtonElement>(null)
  const start = useRef<number | null>(null)
  const distance = useRef(0)
  const suppressClick = useRef(false)
  const [offset, setOffset] = useState(0)
  const finish = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    if (start.current === null) return
    const max = Math.max(1, (button.current?.getBoundingClientRect().width ?? 280) - 64)
    const moved = distance.current > 8
    const activated = !cancelled && distance.current >= max * .8
    start.current = null; distance.current = 0; setOffset(0)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (activated) { suppressClick.current = true; if (type === 'submit') button.current?.form?.requestSubmit(); else onActivate?.() }
    else if (moved) { suppressClick.current = true }
  }
  return <button {...props} ref={button} type={type} disabled={disabled} className={`swipe-button ${offset ? 'is-dragging' : ''} ${className}`} onClick={(event) => { if (suppressClick.current) { suppressClick.current = false; event.preventDefault(); return } onActivate?.() }} onPointerDown={(event) => {
    if (disabled || !(event.target as Element).closest('[data-swipe-handle]')) return
    start.current = event.clientX; suppressClick.current = false; event.currentTarget.setPointerCapture(event.pointerId)
  }} onPointerMove={(event) => {
    if (start.current === null) return
    distance.current = Math.max(0, Math.min(event.clientX - start.current, (button.current?.getBoundingClientRect().width ?? 280) - 64))
    setOffset(distance.current)
  }} onPointerUp={(event) => finish(event)} onPointerCancel={(event) => finish(event, true)}>
    <span className="swipe-button__handle" data-swipe-handle style={{ transform: `translateX(${offset}px)` }}>{icon}</span><span className="swipe-button__label">{children}<ChevronsRight aria-hidden="true" /></span><span className="swipe-button__target" aria-hidden="true" />
  </button>
}
