import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from './BottomNav'

function routeDepth(pathname: string): number {
  if (pathname === '/' || pathname === '/cotizaciones' || pathname === '/ajustes') return 0
  if (pathname === '/cotizaciones/nueva') return 1
  if (/^\/cotizaciones\/[^/]+\/editar$/.test(pathname)) return 2
  if (/^\/cotizaciones\/[^/]+$/.test(pathname)) return 1
  return pathname.split('/').filter(Boolean).length
}

function isTabRoute(pathname: string): boolean {
  return pathname === '/' || pathname === '/cotizaciones' || pathname === '/ajustes'
}

export function AppShell() {
  const location = useLocation()
  const previousPathRef = useRef<string | null>(null)
  const previousPath = previousPathRef.current
  const primaryTab = isTabRoute(location.pathname)

  // Every top-level tab gets its own keyed surface. Reusing a single
  // "primary-tabs" node allowed the previous tab's contents to survive for a
  // frame while React Router swapped the Outlet, which was especially visible
  // when Cotizaciones was showing its empty state.
  const routeKey = primaryTab
    ? `tab:${location.pathname}`
    : `${location.pathname}${location.search}`

  let direction: 'initial' | 'forward' | 'back' | 'tab' = 'initial'
  if (previousPath) {
    if (isTabRoute(previousPath) && primaryTab) direction = 'tab'
    else direction = routeDepth(location.pathname) < routeDepth(previousPath) ? 'back' : 'forward'
  }

  useEffect(() => {
    previousPathRef.current = location.pathname
  }, [location.pathname])

  const [navCompact, setNavCompact] = useState(false)
  const hideTabs = location.pathname === '/cotizaciones/nueva' || /\/(editar|documento)$/.test(location.pathname)

  return <div className={`app-frame${!hideTabs && navCompact ? ' is-nav-compact' : ''}`}>
    <a className="skip-link" href="#main-content">Saltar al contenido</a>
    <main id="main-content" className={`app-content${hideTabs ? ' app-content--no-tabs' : ''}`} tabIndex={-1}>
      <div className={`route-transition route-transition--${direction}`} key={routeKey}><Outlet /></div>
    </main>
    {!hideTabs && <BottomNav onCompactChange={setNavCompact} />}
  </div>
}

export const PhoneLayout = AppShell
