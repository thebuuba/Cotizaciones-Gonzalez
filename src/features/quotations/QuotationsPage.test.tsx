import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { quotationSnapshotFactory } from '../../test/factories'
import { QuotationDetailPage } from './QuotationDetailPage'
import { QuotationDocumentPage } from './QuotationDocumentPage'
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

  it('shows the quotation grid, search bar, status filters, and circular create button', async () => {
    const user = userEvent.setup()
    const onDuplicate = vi.fn().mockResolvedValue(undefined)
    render(<MemoryRouter><QuotationsPage quotations={quotations()} onDuplicate={onDuplicate} /></MemoryRouter>)

    expect(screen.getByText('María Rodríguez')).toBeInTheDocument()
    expect(screen.getByText('Ana García')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nueva cotización' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /María Rodríguez/ })).toHaveAttribute('href', '/cotizaciones/quote-1')
    expect(screen.getByRole('list', { name: 'Lista de cotizaciones' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('searchbox', { name: 'Buscar cotizaciones' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Enviada 1/ }))
    expect(screen.getByText('Ana García')).toBeInTheDocument()
    expect(screen.queryByText('María Rodríguez')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Opciones de COT-0002' }))
    await user.click(screen.getByRole('menuitem', { name: 'Duplicar' }))
    expect(onDuplicate).toHaveBeenCalledTimes(1)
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

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(searchInput).toHaveValue('')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('offers creation from the empty state', () => {
    render(<MemoryRouter><QuotationsPage quotations={[]} /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'Crear cotización' })).toHaveAttribute('href', '/cotizaciones/nueva')
  })
})

describe('QuotationDetailPage', () => {
  it('changes internal status without altering the quotation sheet and links to document preview', async () => {
    const user = userEvent.setup()
    const onStatusChange = vi.fn().mockResolvedValue(undefined)
    render(<MemoryRouter><QuotationDetailPage snapshot={quotationSnapshotFactory()} onStatusChange={onStatusChange} onDelete={vi.fn()} /></MemoryRouter>)

    expect(screen.getByRole('heading', { level: 2, name: 'Materiales' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ampliar documento' })).toHaveAttribute('href', '/cotizaciones/quote-1/documento')

    await user.click(screen.getByRole('button', { name: 'Estado de la cotización: Aprobada' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Enviada' }))
    expect(onStatusChange).toHaveBeenCalledWith('sent')

    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    const menu = screen.getByRole('menu', { name: 'Más opciones' })
    expect(within(menu).getByRole('menuitem', { name: 'Editar' })).toHaveAttribute('href', '/cotizaciones/quote-1/editar')
    expect(screen.getAllByText('COTIZACIÓN').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Exportar PDF/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Exportar imagen/ })).toBeInTheDocument()
  })
})

describe('QuotationDocumentPage', () => {
  it('renders the untouched quotation document with zoom controls and PDF export action', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><QuotationDocumentPage snapshot={quotationSnapshotFactory()} /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'Volver a la cotización' })).toHaveAttribute('href', '/cotizaciones/quote-1')
    expect(screen.getAllByText('COTIZACIÓN').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Acercar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Zoom 125%')
  })
})
