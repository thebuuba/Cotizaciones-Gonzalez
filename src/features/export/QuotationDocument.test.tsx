import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { createDefaultBusinessProfile } from '../../db/defaults'
import { quotationSnapshotFactory } from '../../test/factories'
import { estimateClosingHeight, estimateFirstPageCapacity, QuotationDocument } from './QuotationDocument'

describe('QuotationDocument', () => {
  it('renders the exact sheet sections and only the used material rows', () => {
    const snapshot = quotationSnapshotFactory()
    snapshot.business = createDefaultBusinessProfile('business-1', snapshot.business.updatedAt)
    snapshot.materialItems = snapshot.materialItems.slice(0, 1)
    render(<QuotationDocument snapshot={snapshot} />)

    const page = screen.getByTestId('quotation-page-1')
    expect(within(page).getByText('COTIZACIÓN')).toBeInTheDocument()
    expect(within(page).getByText('CLIENTE')).toBeInTheDocument()
    expect(within(page).getByText('María Rodríguez')).toBeInTheDocument()
    expect(within(page).getByText('Cerámica')).toBeInTheDocument()
    expect(within(page).getAllByRole('row')).toHaveLength(2)
    for (const heading of ['#', 'DESCRIPCIÓN', 'CANT.', 'UND.', 'PRECIO', 'TOTAL']) {
      expect(within(page).getByRole('columnheader', { name: heading })).toBeInTheDocument()
    }
    expect(within(page).getByText('Materiales')).toBeInTheDocument()
    expect(within(page).getByText('Mano de obra')).toBeInTheDocument()
    expect(within(page).getByText('Total general')).toBeInTheDocument()
    expect(within(page).getByText('TÉRMINOS Y CONDICIONES')).toBeInTheDocument()
    expect(within(page).getByText('OBSERVACIONES')).toBeInTheDocument()
    expect(within(page).getByText('DATOS PARA PAGO')).toBeInTheDocument()
    expect(within(page).getByText('Jefferson Gonzalez Del Rosario')).toBeInTheDocument()
    expect(within(page).getByText('Dios es bueno todo el tiempo')).toBeInTheDocument()
  })

  it('never includes concepts removed from the approved sheet', () => {
    render(<QuotationDocument snapshot={quotationSnapshotFactory()} />)

    expect(screen.queryByText(/descuento|itbis|dólar|estado de la cotización/i)).not.toBeInTheDocument()
  })

  it('repeats the table heading and identity on generated continuation pages', () => {
    const snapshot = quotationSnapshotFactory()
    snapshot.materialItems = Array.from({ length: 30 }, (_, index) => ({
      ...snapshot.materialItems[0]!, id: `item-${index}`, position: index, description: `Material ${index + 1}`,
    }))
    render(<QuotationDocument snapshot={snapshot} rowHeight={() => 40} />)

    const pages = screen.getAllByTestId(/quotation-page-/)
    expect(pages.length).toBeGreaterThan(1)
    for (const page of pages) {
      expect(within(page).getAllByText(/Acabados Modernos Gonzalez/i).length).toBeGreaterThan(0)
      expect(within(page).getByRole('columnheader', { name: 'DESCRIPCIÓN' })).toBeInTheDocument()
    }
  })

  it('accounts for long multi-line observations and multiple bank accounts so closing blocks paginate cleanly instead of clipping', () => {
    const snapshot = quotationSnapshotFactory()
    snapshot.business = createDefaultBusinessProfile('business-1', snapshot.business.updatedAt)
    snapshot.quotation.observations = [
      'Trabajo a realizar',
      'Desmontaje y posterior reinstalación de los accesorios del baño, tales como: mampara, grifería, ducha, inodoro, espejo lavamanos y mueble o gabinete de baño.',
      'Desmontaje y sustitución del inodoro existente en el baño pequeño de la planta baja por uno nuevo.',
      'Retiro y sustitución de las piezas de cerámica del fondo que se encuentran levantadas o despegadas.',
      'Instalación de las nuevas piezas de cerámica.',
      'Limpieza del área al finalizar los trabajos.',
    ].join('\n')
    snapshot.materialItems = Array.from({ length: 11 }, (_, index) => ({
      ...snapshot.materialItems[0]!,
      id: `item-${index + 1}`,
      position: index,
      description: `Material de prueba ${index + 1}`,
    }))

    expect(estimateClosingHeight(snapshot)).toBeGreaterThan(560)
    expect(estimateFirstPageCapacity(snapshot)).toBeGreaterThan(700)

    render(<QuotationDocument snapshot={snapshot} />)
    const pages = screen.getAllByTestId(/quotation-page-/)
    expect(pages).toHaveLength(2)
    expect(within(pages[1]!).getByText('DATOS PARA PAGO')).toBeInTheDocument()
    expect(within(pages[1]!).getByText('Dios es bueno todo el tiempo')).toBeInTheDocument()
  })
})
