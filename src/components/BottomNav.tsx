import { useCallback, useEffect, useRef, useState } from 'react'
import { FileText, Home, Settings } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

const destinations = [
  { label: 'Inicio', to: '/', Icon: Home, side: 'left' as const },
  { label: 'Cotizaciones', to: '/cotizaciones', Icon: FileText, side: 'center' as const },
  { label: 'Ajustes', to: '/ajustes', Icon: Settings, side: 'right' as const },
]

const STRETCH_RESET_MS = 520

type StretchOrigin = 'left' | 'center' | 'right'
type StretchEffect = 'none' | 'left' | 'center' | 'right'

function activeIndexForPath(pathname: string): number {
  if (pathname.startsWith('/cotizaciones')) return 1
  if (pathname.startsWith('/ajustes')) return 2
  return 0
}

export function BottomNav() {
  const { pathname } = useLocation()
  const activeIndex = activeIndexForPath(pathname)
  const [origin, setOrigin] = useState<StretchOrigin>(destinations[activeIndex].side)
  const [stretch, setStretch] = useState<StretchEffect>('none')
  const [stretchTick, setStretchTick] = useState(0)

  const stretchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const previousIndexRef = useRef(activeIndex)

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

  useEffect(() => {
    const prev = previousIndexRef.current
    previousIndexRef.current = activeIndex
    if (prev !== activeIndex) {
      const direction: StretchOrigin = activeIndex > prev ? 'right' : 'left'
      triggerStretch(direction, direction)
    }
  }, [activeIndex, triggerStretch])

  useEffect(() => () => {
    if (stretchTimerRef.current !== undefined) {
      globalThis.clearTimeout(stretchTimerRef.current)
    }
  }, [])

  const handleTabClick = (index: number, side: StretchOrigin) => {
    const direction: StretchOrigin = index === activeIndex
      ? side
      : index > activeIndex
        ? 'right'
        : 'left'
    triggerStretch(side, direction)
  }

  return (
    <nav
      className="bottom-nav"
      aria-label="Navegación principal"
      data-active-index={activeIndex}
      data-origin={origin}
      data-stretch={stretch}
    >
      <div
        className={`bottom-nav__shell${stretch !== 'none' ? ` is-stretch-${stretch}` : ''}`}
        data-stretch-tick={stretchTick}
      >
        <ul className="bottom-nav__list">
          {destinations.map(({ label, to, Icon, side }, index) => (
            <li key={to}>
              <NavLink
                end={to === '/'}
                className={({ isActive }) => `bottom-nav__item${isActive ? ' is-active' : ''}`}
                to={to}
                aria-label={label}
                onClick={() => handleTabClick(index, side)}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
