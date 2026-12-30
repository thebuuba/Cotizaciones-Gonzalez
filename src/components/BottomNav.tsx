import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { FileText, Home, Settings } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

const destinations = [
  { label: 'Inicio', to: '/', Icon: Home, side: 'left' as const },
  { label: 'Cotizaciones', to: '/cotizaciones', Icon: FileText, side: 'center' as const },
  { label: 'Ajustes', to: '/ajustes', Icon: Settings, side: 'right' as const },
]

export const NAV_INITIAL_COLLAPSE_MS = 2_000
export const NAV_REOPEN_COLLAPSE_MS = 5_000
const STRETCH_RESET_MS = 520

type StretchOrigin = 'left' | 'center' | 'right'
type StretchEffect = 'none' | 'left' | 'center' | 'right' | 'pop-up'

function activeIndexForPath(pathname: string): number {
  if (pathname.startsWith('/cotizaciones')) return 1
  if (pathname.startsWith('/ajustes')) return 2
  return 0
}

export function BottomNav({ onCompactChange }: { onCompactChange?: (compact: boolean) => void }) {
  const { pathname } = useLocation()
  const activeIndex = activeIndexForPath(pathname)
  const [compact, setCompact] = useState(false)
  const [origin, setOrigin] = useState<StretchOrigin>(destinations[activeIndex].side)
  const [stretch, setStretch] = useState<StretchEffect>('none')
  const [stretchTick, setStretchTick] = useState(0)
  const [expandedWidth, setExpandedWidth] = useState<number | undefined>()

  const listRef = useRef<HTMLUListElement>(null)
  const collapseTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const stretchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const holdDurationRef = useRef(NAV_INITIAL_COLLAPSE_MS)
  const interactingRef = useRef(false)
  const previousIndexRef = useRef(activeIndex)

  const clearCollapseTimer = useCallback(() => {
    if (collapseTimerRef.current !== undefined) {
      globalThis.clearTimeout(collapseTimerRef.current)
      collapseTimerRef.current = undefined
    }
  }, [])

  const scheduleCollapse = useCallback((delayMs: number) => {
    clearCollapseTimer()
    holdDurationRef.current = delayMs
    if (interactingRef.current) return
    collapseTimerRef.current = globalThis.setTimeout(() => {
      setCompact(true)
      collapseTimerRef.current = undefined
    }, delayMs)
  }, [clearCollapseTimer])

  const triggerStretch = useCallback((nextOrigin: StretchOrigin, nextEffect: StretchEffect) => {
    if (stretchTimerRef.current !== undefined) {
      globalThis.clearTimeout(stretchTimerRef.current)
    }
    setOrigin(nextOrigin)
    setStretch(nextEffect)
    setStretchTick((tick) => tick + 1)
    stretchTimerRef.current = globalThis.setTimeout(() => {
      setStretch('none')
      stretchTimerRef.current = undefined
    }, STRETCH_RESET_MS)
  }, [])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      const nextWidth = Math.ceil(list.scrollWidth) + 12
      if (nextWidth > 12) setExpandedWidth((prev) => (prev === nextWidth ? prev : nextWidth))
    }
    measure()
    let observer: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(list)
    }
    void document.fonts?.ready.then(measure)
    return () => observer?.disconnect()
  }, [activeIndex])

  useEffect(() => {
    onCompactChange?.(compact)
  }, [compact, onCompactChange])

  useEffect(() => {
    const prev = previousIndexRef.current
    previousIndexRef.current = activeIndex
    if (prev !== activeIndex) {
      const direction: StretchOrigin = activeIndex > prev ? 'right' : 'left'
      setCompact(false)
      triggerStretch(direction, direction)
    }
    scheduleCollapse(NAV_INITIAL_COLLAPSE_MS)
  }, [activeIndex, scheduleCollapse, triggerStretch])

  useEffect(() => () => {
    clearCollapseTimer()
    if (stretchTimerRef.current !== undefined) {
      globalThis.clearTimeout(stretchTimerRef.current)
    }
  }, [clearCollapseTimer])

  const handleTabClick = (index: number, side: StretchOrigin) => {
    const direction: StretchOrigin = index === activeIndex
      ? side
      : index > activeIndex
        ? 'right'
        : 'left'
    setCompact(false)
    triggerStretch(side, direction)
    scheduleCollapse(NAV_INITIAL_COLLAPSE_MS)
  }

  const handleWakeClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    let tapOrigin: StretchOrigin = destinations[activeIndex].side
    if (rect.width > 0 && event.clientX > 0) {
      const ratio = (event.clientX - rect.left) / rect.width
      tapOrigin = ratio < 0.34 ? 'left' : ratio > 0.66 ? 'right' : 'center'
    }
    setCompact(false)
    triggerStretch(tapOrigin, 'pop-up')
    scheduleCollapse(NAV_REOPEN_COLLAPSE_MS)
  }

  const handleInteractionStart = () => {
    interactingRef.current = true
    clearCollapseTimer()
  }

  const handleInteractionEnd = () => {
    interactingRef.current = false
    if (!compact) scheduleCollapse(holdDurationRef.current)
  }

  const navStyle = {
    '--nav-active-index': activeIndex,
    ...(expandedWidth ? { '--nav-expanded-width': `${expandedWidth}px` } : {}),
  } as CSSProperties

  return (
    <nav
      className={`bottom-nav${compact ? ' is-compact' : ''}`}
      aria-label="Navegación principal"
      data-state={compact ? 'compact' : 'expanded'}
      data-active-index={activeIndex}
      data-origin={origin}
      data-stretch={stretch}
      style={navStyle}
      onMouseEnter={handleInteractionStart}
      onMouseLeave={handleInteractionEnd}
      onFocusCapture={() => {
        interactingRef.current = true
        clearCollapseTimer()
        if (compact) {
          setCompact(false)
          triggerStretch(destinations[activeIndex].side, 'pop-up')
          holdDurationRef.current = NAV_REOPEN_COLLAPSE_MS
        }
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          handleInteractionEnd()
        }
      }}
    >
      <div
        className={`bottom-nav__shell${stretch !== 'none' ? ` is-stretch-${stretch}` : ''}`}
        data-stretch-tick={stretchTick}
      >
        <div className="bottom-nav__slim-track" aria-hidden="true">
          <span className="bottom-nav__slim-indicator" />
        </div>
        <ul className="bottom-nav__list" ref={listRef}>
          {destinations.map(({ label, to, Icon, side }, index) => (
            <li key={to}>
              <NavLink
                end={to === '/'}
                className={({ isActive }) => `bottom-nav__item${isActive ? ' is-active' : ''}`}
                to={to}
                aria-label={label}
                tabIndex={compact ? -1 : undefined}
                onClick={() => handleTabClick(index, side)}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
      {compact && (
        <button
          type="button"
          className="bottom-nav__wake"
          aria-label="Mostrar barra de navegación"
          aria-expanded="false"
          onClick={handleWakeClick}
        />
      )}
    </nav>
  )
}
