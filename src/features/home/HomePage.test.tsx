import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { quotationSnapshotFactory } from '../../test/factories'
import { HomePage } from './HomePage'

describe('HomePage', () => {
  afterEach(() => vi.useRealTimers())

  it('summarizes materials plus labor in Dominican pesos and supports changing featured status', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-08-31T12:00:00.000Z'))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onStatusChange = vi.fn().mockResolvedValue(undefined)
    const approved = quotationSnapshotFactory()
    const sent = quotationSnapshotFactory()
    sent.quotation.id = 'quote-2'
    sent.quotation.number = 'COT-0002'
    sent.quotation.clientName = 'María García'
    sent.quotation.clientAddress = 'Santo Domingo Norte'
    sent.quotation.status = 'sent'
    sent.quotation.laborMinor = 0
    sent.materialItems = [{ id: 'item-3', quotationId: 'quote-2', description: 'Cerámica exterior', quantityMilli: 1_000, unit: 'unidad', unitPriceMinor: 50_000_00, position: 0 }]

    render(<MemoryRouter><HomePage businessName="Acabados Modernos Gonzalez" managerName="Jefferson Gonzalez" quotations={[approved, sent]} onStatusChange={onStatusChange} /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: 'Acabados Modernos Gonzalez' })).toBeInTheDocument()
    expect(screen.getByText('¡Hola, Jefferson!')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Recientes' })).toBeInTheDocument()
    expect(screen.getByText(/RD[$]\s?70,500\.00/)).toBeInTheDocument()
    expect(screen.getByText('1 de 2 cotizaciones')).toBeInTheDocument()
    expect(screen.getByText('29%')).toBeInTheDocument()

    const recentList = screen.getByRole('list', { name: 'Cotizaciones recientes' })
    expect(within(recentList).getByText('María Rodríguez')).toBeInTheDocument()
    expect(within(recentList).getByText('María García')).toBeInTheDocument()
    expect(within(recentList).getAllByRole('listitem')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Estado de la cotización: Enviada' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Aprobada' }))
    expect(onStatusChange).toHaveBeenCalledWith(sent, 'approved')
  })

  it('offers the next action when there are no recent quotations', () => {
    render(<MemoryRouter><HomePage businessName="Acabados Modernos Gonzalez" quotations={[]} /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: 'Aún no hay cotizaciones' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear cotización' })).toHaveAttribute('href', '/cotizaciones/nueva')
    expect(screen.queryByRole('heading', { level: 2, name: 'Recientes' })).not.toBeInTheDocument()
  })
})
