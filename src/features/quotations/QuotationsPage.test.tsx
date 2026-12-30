import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { quotationSnapshotFactory } from '../../test/factories'
import { QuotationDetailPage } from './QuotationDetailPage'
import { QuotationsPage } from './QuotationsPage'

function quotations() {
  const approved = quotationSnapshotFactory()
  const sent = quotationSnapshotFactory()
  sent.quotation.id = 'quote-2'
  sent.quotation.number = 'COT-0002'
  sent.quotation.clientName = 'Ana García'
  sent.quotation.clientAddress = 'Santiago'
  sent.quotation.status = 'sent'
  sent.quotation.observations = 'Entrega en segunda planta'
  sent.materialItems = [
    {
      id: 'item-3',
      quotationId: 'quote-2',
      description: 'Pintura acrílica blanca',
      quantityMilli: 2_000,
      unit: 'galón',
      unitPriceMinor: 1_500_00,
      position: 0,
    },
  ]
  return [approved, sent]
}

describe('QuotationsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the compact quotation list with search from the mobile design', () => {
    render(<MemoryRouter><QuotationsPage quotations={quotations()} /></MemoryRouter>)

    expect(screen.getByText('María Rodríguez')).toBeInTheDocument()
    expect(screen.getByText('Ana García')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nueva cotización' })).toHaveAttribute('href', '/cotizaciones/nueva')
    expect(screen.getByRole('link', { name: /María Rodríguez/ })).toHaveAttribute('href', '/cotizaciones/quote-1')
    expect(screen.getByRole('list', { name: 'Lista de cotizaciones' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('searchbox', { name: 'Buscar cotizaciones' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Filtrar por estado')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Duplicar|Eliminar/ })).not.toBeInTheDocument()
  })

  it('filters quotations by client, address, number, and material ignoring accents', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><QuotationsPage quotations={quotations()} /></MemoryRouter>)

    const searchInput = screen.getByRole('searchbox', { name: 'Buscar cotizaciones' })

    await user.type(searchInput, 'maria')
    expect(screen.getByText('María Rodríguez')).toBeInTheDocument()
    expect(screen.queryByText('Ana García')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('1 resultado')

    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }))
    expect(searchInput).toHaveValue('')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    await user.type(searchInput, 'santiago acrilica')
    expect(screen.getByText('Ana García')).toBeInTheDocument()
    expect(screen.queryByText('María Rodríguez')).not.toBeInTheDocument()

    await user.clear(searchInput)
    await user.type(searchInput, 'cot-0002')
    expect(screen.getByText('Ana García')).toBeInTheDocument()
    expect(screen.queryByText('María Rodríguez')).not.toBeInTheDocument()
  })

  it('shows a clearable empty search state when no quotations match', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><QuotationsPage quotations={quotations()} /></MemoryRouter>)

    const searchInput = screen.getByRole('searchbox', { name: 'Buscar cotizaciones' })
    await user.type(searchInput, 'inexistente')

    expect(screen.getByRole('heading', { name: 'Sin resultados' })).toBeInTheDocument()
    expect(screen.getByText(/inexistente/)).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Limpiar búsqueda' })[1])
    expect(searchInput).toHaveValue('')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('offers creation from the empty state without showing a search bar', () => {
    render(<MemoryRouter><QuotationsPage quotations={[]} /></MemoryRouter>)

    expect(screen.queryByRole('searchbox', { name: 'Buscar cotizaciones' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear cotización' })).toHaveAttribute('href', '/cotizaciones/nueva')
  })
})

describe('QuotationDetailPage', () => {
  it('changes internal status without adding it to the sheet data', async () => {
    const user = userEvent.setup()
    const onStatusChange = vi.fn()
    render(<MemoryRouter><QuotationDetailPage snapshot={quotationSnapshotFactory()} onStatusChange={onStatusChange} onDelete={vi.fn()} /></MemoryRouter>)

    expect(screen.getByRole('heading', { level: 2, name: 'Materiales' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir vista previa de la cotización' })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Estado de la cotización'), 'sent')

    expect(onStatusChange).toHaveBeenCalledWith('sent')
    await user.click(screen.getByRole('button', { name: 'Acciones de la cotización' }))
    expect(screen.getByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/cotizaciones/quote-1/editar')
    expect(screen.getAllByText('COTIZACIÓN').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Exportar PDF/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Exportar imagen/ })).toBeInTheDocument()
  })
})
