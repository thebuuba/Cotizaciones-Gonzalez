import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BottomNav } from './BottomNav'

describe('BottomNav', () => {
  afterEach(() => vi.useRealTimers())

  it('stays visible and never auto-hides over time', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/ajustes']}>
        <BottomNav />
      </MemoryRouter>,
    )

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    expect(nav).not.toHaveClass('is-compact')
    expect(nav).toHaveAttribute('data-active-index', '2')

    act(() => vi.advanceTimersByTime(15_000))
    expect(nav).not.toHaveClass('is-compact')
    expect(screen.queryByRole('button', { name: 'Mostrar barra de navegación' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Inicio' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Cotizaciones' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ajustes' })).toBeVisible()
  })

  it('stretches directionally when switching destinations and resets smoothly', () => {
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

    act(() => vi.advanceTimersByTime(600))
    expect(nav).toHaveAttribute('data-stretch', 'none')
  })
})
