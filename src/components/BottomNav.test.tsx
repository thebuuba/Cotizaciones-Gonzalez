import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BottomNav, NAV_INITIAL_COLLAPSE_MS, NAV_REOPEN_COLLAPSE_MS } from './BottomNav'

describe('BottomNav motion and auto-slim behavior', () => {
  afterEach(() => vi.useRealTimers())

  it('collapses into the slim iOS indicator bar after 2 seconds while keeping the active slot index', () => {
    vi.useFakeTimers()
    const onCompactChange = vi.fn()
    render(
      <MemoryRouter initialEntries={['/ajustes']}>
        <BottomNav onCompactChange={onCompactChange} />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    expect(nav).toHaveAttribute('data-state', 'expanded')
    expect(nav).toHaveAttribute('data-active-index', '2')

    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS - 1))
    expect(nav).toHaveAttribute('data-state', 'expanded')

    act(() => vi.advanceTimersByTime(1))
    expect(nav).toHaveAttribute('data-state', 'compact')
    expect(nav).toHaveAttribute('data-active-index', '2')
    expect(onCompactChange).toHaveBeenLastCalledWith(true)
    expect(screen.getByRole('button', { name: 'Mostrar barra de navegación' })).toBeInTheDocument()
  })

  it('stretches directionally when tapping tabs and pops back up longer when waking from slim state', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/']}>
        <BottomNav />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    fireEvent.click(screen.getByRole('link', { name: 'Ajustes' }))
    expect(nav).toHaveAttribute('data-active-index', '2')
    expect(nav).toHaveAttribute('data-stretch', 'right')

    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS))
    expect(nav).toHaveAttribute('data-state', 'compact')

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar barra de navegación' }))
    expect(nav).toHaveAttribute('data-state', 'expanded')
    expect(nav).toHaveAttribute('data-stretch', 'pop-up')

    // Stays open longer on manual wake-up (5 seconds vs 2 seconds)
    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS + 1000))
    expect(nav).toHaveAttribute('data-state', 'expanded')

    act(() => vi.advanceTimersByTime(NAV_REOPEN_COLLAPSE_MS - NAV_INITIAL_COLLAPSE_MS - 1000))
    expect(nav).toHaveAttribute('data-state', 'compact')
  })

  it('pauses auto-collapse while hovered and resumes once pointer leaves', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/cotizaciones']}>
        <BottomNav />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    fireEvent.mouseEnter(nav)
    act(() => vi.advanceTimersByTime(NAV_REOPEN_COLLAPSE_MS + 2000))
    expect(nav).toHaveAttribute('data-state', 'expanded')

    fireEvent.mouseLeave(nav)
    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS))
    expect(nav).toHaveAttribute('data-state', 'compact')
  })
})
