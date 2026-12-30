import type { Client, MaterialItem, ProjectLocation, Quotation } from '../domain/types'
import type { AppDatabase } from './database'
import { createDefaultBusinessProfile } from './defaults'

function isoDateDaysAgo(daysAgo: number): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date.toISOString().slice(0, 10)
}

function isoTimestampDaysAgo(daysAgo: number, hourOffset = 14): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - daysAgo)
  date.setUTCHours(hourOffset, 0, 0, 0)
  return date.toISOString()
}

export async function seedDevelopmentDatabase(database: AppDatabase, force = false): Promise<void> {
  if (!import.meta.env.DEV) return

  if (!force) {
    const existingCount = await database.quotations.count()
    if (existingCount > 0) return
  }

  const now = new Date().toISOString()
  const profile = createDefaultBusinessProfile('business-default', now)

  const clients: Client[] = [
    {
      id: 'demo-client-1',
      name: 'Abuela digna',
      phone: '809-555-0101',
      email: '',
      address: 'Veragua arriba el abanico',
      updatedAt: isoTimestampDaysAgo(0, 16),
    },
    {
      id: 'demo-client-2',
      name: 'María Rodríguez',
      phone: '809-555-0102',
      email: 'maria@example.com',
      address: 'Santo Domingo Este, Alma Rosa I',
      updatedAt: isoTimestampDaysAgo(2, 15),
    },
    {
      id: 'demo-client-3',
      name: 'Carlos Méndez',
      phone: '829-555-0103',
      email: '',
      address: 'Santiago, Jardines Metropolitanos',
      updatedAt: isoTimestampDaysAgo(10, 11),
    },
    {
      id: 'demo-client-4',
      name: 'Ana García',
      phone: '849-555-0104',
      email: '',
      address: 'Puerto Plata, Torre Alta',
      updatedAt: isoTimestampDaysAgo(35, 13),
    },
    {
      id: 'demo-client-5',
      name: 'Residencial Las Palmas',
      phone: '809-555-0105',
      email: '',
      address: 'Sosúa, Carretera Principal',
      updatedAt: isoTimestampDaysAgo(48, 10),
    },
    {
      id: 'demo-client-6',
      name: 'Luis Alberto Pérez',
      phone: '829-555-0106',
      email: '',
      address: 'Cabarete, Callejon de la Loma',
      updatedAt: isoTimestampDaysAgo(68, 9),
    },
  ]

  const locations: ProjectLocation[] = clients.map((client, index) => ({
    id: `demo-location-${index + 1}`,
    clientId: client.id,
    label: 'Principal',
    address: client.address,
    updatedAt: client.updatedAt,
  }))

  const quotations: Quotation[] = [
    {
      id: 'demo-quote-20',
      number: 'COT-0020',
      clientId: 'demo-client-1',
      clientName: 'Abuela digna',
      clientAddress: 'Veragua arriba el abanico',
      issueDate: isoDateDaysAgo(0),
      status: 'draft',
      laborMinor: 15_000_00,
      observations: 'Instalación de cerámica en baño y cocina, incluye nivelación de piso y terminación con boquilla antihongos.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(0, 12),
      updatedAt: isoTimestampDaysAgo(0, 16),
    },
    {
      id: 'demo-quote-19',
      number: 'COT-0019',
      clientId: 'demo-client-2',
      clientName: 'María Rodríguez',
      clientAddress: 'Santo Domingo Este, Alma Rosa I',
      issueDate: isoDateDaysAgo(2),
      status: 'approved',
      laborMinor: 68_000_00,
      observations: 'Remodelación completa de sala y comedor con porcelanato 60x60 y zócalos.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(2, 10),
      updatedAt: isoTimestampDaysAgo(2, 15),
    },
    {
      id: 'demo-quote-18',
      number: 'COT-0018',
      clientId: 'demo-client-3',
      clientName: 'Carlos Méndez',
      clientAddress: 'Santiago, Jardines Metropolitanos',
      issueDate: isoDateDaysAgo(10),
      status: 'sent',
      laborMinor: 12_500_00,
      observations: 'Pintura interior y exterior de fachada con sellador acrílico.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(10, 9),
      updatedAt: isoTimestampDaysAgo(10, 11),
    },
    {
      id: 'demo-quote-17',
      number: 'COT-0017',
      clientId: 'demo-client-4',
      clientName: 'Ana García',
      clientAddress: 'Puerto Plata, Torre Alta',
      issueDate: isoDateDaysAgo(35),
      status: 'approved',
      laborMinor: 35_000_00,
      observations: 'Revestimiento de terraza y escalera con piedra natural.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(35, 11),
      updatedAt: isoTimestampDaysAgo(35, 13),
    },
    {
      id: 'demo-quote-16',
      number: 'COT-0016',
      clientId: 'demo-client-5',
      clientName: 'Residencial Las Palmas',
      clientAddress: 'Sosúa, Carretera Principal',
      issueDate: isoDateDaysAgo(48),
      status: 'sent',
      laborMinor: 95_000_00,
      observations: 'Impermeabilización de techo en tres bloques del residencial.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(48, 8),
      updatedAt: isoTimestampDaysAgo(48, 10),
    },
    {
      id: 'demo-quote-15',
      number: 'COT-0015',
      clientId: 'demo-client-6',
      clientName: 'Luis Alberto Pérez',
      clientAddress: 'Cabarete, Callejon de la Loma',
      issueDate: isoDateDaysAgo(68),
      status: 'rejected',
      laborMinor: 22_000_00,
      observations: 'Techo en sheetrock con luces empotradas en habitación principal.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(68, 8),
      updatedAt: isoTimestampDaysAgo(68, 9),
    },
    {
      id: 'demo-quote-14',
      number: 'COT-0014',
      clientId: 'demo-client-2',
      clientName: 'María Rodríguez',
      clientAddress: 'Santo Domingo Este, Alma Rosa I',
      issueDate: isoDateDaysAgo(75),
      status: 'approved',
      laborMinor: 18_000_00,
      observations: 'Corrección de filtración en baño principal y cambio de llaves.',
      templateVersion: 1,
      createdAt: isoTimestampDaysAgo(75, 10),
      updatedAt: isoTimestampDaysAgo(75, 12),
    },
  ]

  const materialItems: MaterialItem[] = [
    // 11 items for COT-0020 (tests expandable list, 7-bar chart, and multi-row document)
    { id: 'demo-mat-1', quotationId: 'demo-quote-20', description: 'Cemento Cibao gris', quantityMilli: 8_000, unit: 'bulto', unitPriceMinor: 525_00, position: 0 },
    { id: 'demo-mat-2', quotationId: 'demo-quote-20', description: 'Pegamento blanco para cerámica', quantityMilli: 10_000, unit: 'Fundas', unitPriceMinor: 480_00, position: 1 },
    { id: 'demo-mat-3', quotationId: 'demo-quote-20', description: 'Cerámica antideslizante 45x45', quantityMilli: 18_000, unit: 'm²', unitPriceMinor: 390_00, position: 2 },
    { id: 'demo-mat-4', quotationId: 'demo-quote-20', description: 'Boquilla blanca antihongos', quantityMilli: 4_000, unit: 'Fundas', unitPriceMinor: 245_00, position: 3 },
    { id: 'demo-mat-5', quotationId: 'demo-quote-20', description: 'Separadores plásticos 3mm', quantityMilli: 2_000, unit: 'caja', unitPriceMinor: 180_00, position: 4 },
    { id: 'demo-mat-6', quotationId: 'demo-quote-20', description: 'Arena lavada de río', quantityMilli: 1_500, unit: 'Metro', unitPriceMinor: 1_650_00, position: 5 },
    { id: 'demo-mat-7', quotationId: 'demo-quote-20', description: 'Tubo PVC sanitario 2"', quantityMilli: 3_000, unit: 'unidad', unitPriceMinor: 310_00, position: 6 },
    { id: 'demo-mat-8', quotationId: 'demo-quote-20', description: 'Codo PVC 90 grados 2"', quantityMilli: 6_000, unit: 'unidad', unitPriceMinor: 45_00, position: 7 },
    { id: 'demo-mat-9', quotationId: 'demo-quote-20', description: 'Silicón transparente antihongos', quantityMilli: 2_000, unit: 'unidad', unitPriceMinor: 295_00, position: 8 },
    { id: 'demo-mat-10', quotationId: 'demo-quote-20', description: 'Teflón industrial', quantityMilli: 3_000, unit: 'unidad', unitPriceMinor: 35_00, position: 9 },
    { id: 'demo-mat-11', quotationId: 'demo-quote-20', description: 'Esponja y lija de terminación', quantityMilli: 1_000, unit: 'lote', unitPriceMinor: 415_00, position: 10 },

    // COT-0019 (approved)
    { id: 'demo-mat-12', quotationId: 'demo-quote-19', description: 'Porcelanato beige pulido 60x60', quantityMilli: 85_000, unit: 'm²', unitPriceMinor: 1_150_00, position: 0 },
    { id: 'demo-mat-13', quotationId: 'demo-quote-19', description: 'Pegamento flexible gris', quantityMilli: 32_000, unit: 'Fundas', unitPriceMinor: 625_00, position: 1 },
    { id: 'demo-mat-14', quotationId: 'demo-quote-19', description: 'Zócalo biselado', quantityMilli: 48_000, unit: 'Metro', unitPriceMinor: 255_00, position: 2 },

    // COT-0018 (sent)
    { id: 'demo-mat-15', quotationId: 'demo-quote-18', description: 'Pintura acrílica satinada blanca', quantityMilli: 6_000, unit: 'Galón', unitPriceMinor: 1_950_00, position: 0 },
    { id: 'demo-mat-16', quotationId: 'demo-quote-18', description: 'Sellador acrílico de pared', quantityMilli: 3_000, unit: 'Galón', unitPriceMinor: 1_100_00, position: 1 },

    // COT-0017 (approved)
    { id: 'demo-mat-17', quotationId: 'demo-quote-17', description: 'Piedra coralina cortada', quantityMilli: 40_000, unit: 'm²', unitPriceMinor: 1_450_00, position: 0 },
    { id: 'demo-mat-18', quotationId: 'demo-quote-17', description: 'Sellador hidrofugante', quantityMilli: 4_000, unit: 'Galón', unitPriceMinor: 2_350_00, position: 1 },

    // COT-0016 (sent)
    { id: 'demo-mat-19', quotationId: 'demo-quote-16', description: 'Membrana asfáltica 4mm', quantityMilli: 24_000, unit: 'rollo', unitPriceMinor: 3_850_00, position: 0 },
    { id: 'demo-mat-20', quotationId: 'demo-quote-16', description: 'Primer asfáltico', quantityMilli: 12_000, unit: 'Galón', unitPriceMinor: 1_250_00, position: 1 },

    // COT-0015 (rejected)
    { id: 'demo-mat-21', quotationId: 'demo-quote-15', description: 'Planchas sheetrock 1/2"', quantityMilli: 16_000, unit: 'placa', unitPriceMinor: 780_00, position: 0 },
    { id: 'demo-mat-22', quotationId: 'demo-quote-15', description: 'Perfiles galvanizados y tornillería', quantityMilli: 1_000, unit: 'global', unitPriceMinor: 11_400_00, position: 1 },

    // COT-0014 (approved)
    { id: 'demo-mat-23', quotationId: 'demo-quote-14', description: 'Kit mezcladora y tubería PPR', quantityMilli: 1_000, unit: 'lote', unitPriceMinor: 9_800_00, position: 0 },
    { id: 'demo-mat-24', quotationId: 'demo-quote-14', description: 'Impermeabilizante cementoso', quantityMilli: 2_000, unit: 'Fundas', unitPriceMinor: 1_450_00, position: 1 },
  ]

  await database.transaction(
    'rw',
    [database.businessProfiles, database.clients, database.projectLocations, database.quotations, database.materialItems, database.outbox],
    async () => {
      if (force) {
        await Promise.all([
          database.businessProfiles.clear(),
          database.clients.clear(),
          database.projectLocations.clear(),
          database.quotations.clear(),
          database.materialItems.clear(),
          database.outbox.clear(),
        ])
      }
      await database.businessProfiles.put(profile)
      await database.clients.bulkPut(clients)
      await database.projectLocations.bulkPut(locations)
      await database.quotations.bulkPut(quotations)
      await database.materialItems.bulkPut(materialItems)
    },
  )
}
