import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { quotationSnapshotFactory } from '../../test/factories'
import { HomePage } from './HomePage'

describe('HomePage', () => {
  afterEach(() => vi.useRealTimers())

  it('summarizes materials plus labor in Dominican pesos', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-31T12:00:00.000Z'))
    const approved = quotationSnapshotFactory()
    const sent = quotationSnapshotFactory()
    sent.quotation.id = 'quote-2'
    sent.quotation.number = 'COT-0002'
    sent.quotation.clientName = 'María García'
    sent.quotation.clientAddress = 'Santo Domingo Norte'
    sent.quotation.status = 'sent'
    sent.quotation.laborMinor = 0
    sent.materialItems = [{ id: 'item-3', quotationId: 'quote-2', description: 'Cerámica exterior', quantityMilli: 1_000, unit: 'unidad', unitPriceMinor: 50_000_00, position: 0 }]

    render(<MemoryRouter><HomePage businessName="Acabados Modernos Gonzalez" quotations={[approved, sent]} /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: 'Acabados Modernos Gonzalez' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Cotizaciones recientes' })).toBeInTheDocument()
    expect(screen.getByText(/RD[$]\s?70,500\.00/)).toBeInTheDocument()
    expect(screen.getByText(/RD[$]\s?20,500\.00/)).toBeInTheDocument()
    expect(screen.getByText(/RD[$]\s?50,000\.00/)).toBeInTheDocument()
    expect(screen.getByText('María Rodríguez')).toBeInTheDocument()
    expect(screen.getByText('María García')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByLabelText('1 aprobada')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('1 enviada')).not.toBeInTheDocument()
    expect(screen.queryByText('Sincronizado')).not.toBeInTheDocument()
  })

  it('offers the next action when there are no recent quotations', () => {
    render(<MemoryRouter><HomePage businessName="Acabados Modernos Gonzalez" quotations={[]} /></MemoryRouter>)

    expect(screen.getByRole('heading', { name: 'Aún no hay cotizaciones' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear cotización' })).toHaveAttribute('href', '/cotizaciones/nueva')
  })
})
