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

  it('still collapses on touch devices even when tap triggers focus and synthetic touch pointerenter', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/']}>
        <BottomNav />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    const quotesLink = screen.getByRole('link', { name: 'Cotizaciones' })

    // Simulate iOS Safari touch sequence: pointerenter(touch), pointerdown(touch), focus, click (never fires pointerleave)
    fireEvent.pointerEnter(nav, { pointerType: 'touch' })
    fireEvent.pointerDown(quotesLink, { pointerType: 'touch' })
    fireEvent.focus(quotesLink)
    fireEvent.click(quotesLink)

    expect(nav).toHaveAttribute('data-state', 'expanded')
    expect(nav).toHaveAttribute('data-active-index', '1')

    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS))
    expect(nav).toHaveAttribute('data-state', 'compact')

    const wake = screen.getByRole('button', { name: 'Mostrar barra de navegación' })
    fireEvent.pointerDown(wake, { pointerType: 'touch' })
    fireEvent.focus(wake)
    fireEvent.click(wake)

    expect(nav).toHaveAttribute('data-state', 'expanded')
    expect(nav).toHaveAttribute('data-stretch', 'pop-up')

    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS + 1000))
    expect(nav).toHaveAttribute('data-state', 'expanded')

    act(() => vi.advanceTimersByTime(NAV_REOPEN_COLLAPSE_MS - NAV_INITIAL_COLLAPSE_MS - 1000))
    expect(nav).toHaveAttribute('data-state', 'compact')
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

    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS + 1000))
    expect(nav).toHaveAttribute('data-state', 'expanded')

    act(() => vi.advanceTimersByTime(NAV_REOPEN_COLLAPSE_MS - NAV_INITIAL_COLLAPSE_MS - 1000))
    expect(nav).toHaveAttribute('data-state', 'compact')
  })

  it('pauses auto-collapse only while hovered by a mouse pointer and resumes once pointer leaves', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/cotizaciones']}>
        <BottomNav />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    fireEvent.pointerEnter(nav, { pointerType: 'mouse' })
    act(() => vi.advanceTimersByTime(NAV_REOPEN_COLLAPSE_MS + 2000))
    expect(nav).toHaveAttribute('data-state', 'expanded')

    fireEvent.pointerLeave(nav, { pointerType: 'mouse' })
    act(() => vi.advanceTimersByTime(NAV_INITIAL_COLLAPSE_MS))
    expect(nav).toHaveAttribute('data-state', 'compact')
  })
})
