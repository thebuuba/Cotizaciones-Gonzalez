import { useLiveQuery } from 'dexie-react-hooks'
import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { quotationRepository, businessProfileRepository, clientRepository } from './providers'
import { AppShell } from '../components/AppShell'
import { HomePage } from '../features/home/HomePage'
import { QuotationsPage } from '../features/quotations/QuotationsPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { QuotationEditor } from '../features/quotations/QuotationEditor'
import { QuotationDocumentPage } from '../features/quotations/QuotationDocumentPage'
import { QuotationDetailPage } from '../features/quotations/QuotationDetailPage'
import { createDefaultBusinessProfile } from '../db/defaults'

function HomeRoute() {
  const quotations = useLiveQuery(() => quotationRepository.list())
  const profile = useLiveQuery(() => businessProfileRepository.get())

  return <HomePage
    businessName={profile?.businessName || 'Acabados Modernos Gonzalez'}
    quotations={quotations ?? []}
    managerName={profile?.managerName}
    onStatusChange={(snapshot, status) => quotationRepository.save({ ...snapshot, quotation: { ...snapshot.quotation, status, updatedAt: new Date().toISOString() } })}
    loading={quotations === undefined}
  />
}

function NewQuotationRoute() {
  const clients = useLiveQuery(() => clientRepository.list(), [], [])
  const profile = useLiveQuery(() => businessProfileRepository.get())
  const quotations = useLiveQuery(() => quotationRepository.list(), [], [])
  const [params] = useSearchParams()
  const navigate = useNavigate()
  return <QuotationEditor
    business={profile ?? createDefaultBusinessProfile('business-default')}
    clients={clients}
    estimatedNumber={`COT-${String(Math.max(0, ...quotations.map(({ quotation }) => Number(quotation.number.replace('COT-', '')) || 0)) + 1).padStart(4, '0')}`}
    initialClientId={params.get('cliente') ?? undefined}
    initialLocationId={params.get('ubicacion') ?? undefined}
    onSave={async (snapshot) => { await quotationRepository.save(snapshot); navigate('/cotizaciones', { replace: true }) }}
  />
}

function QuotationsRoute() {
  const quotations = useLiveQuery(() => quotationRepository.list())
  return <QuotationsPage quotations={quotations ?? []} loading={quotations === undefined} onDuplicate={(snapshot) => quotationRepository.duplicate(snapshot)} onDelete={(id) => quotationRepository.softDelete(id, new Date())} />
}

function EditQuotationRoute() {
  const { id } = useParams()
  const snapshot = useLiveQuery(() => id ? quotationRepository.get(id) : undefined, [id])
  const clients = useLiveQuery(() => clientRepository.list(), [], [])
  if (!snapshot) return <p className="loading-state" role="status">Cargando cotización…</p>
  return <QuotationEditor business={snapshot.business} clients={clients} initialValue={snapshot} onSave={(value) => quotationRepository.save(value)} />
}

function QuotationDetailRoute() {
  const { id } = useParams()
  const navigate = useNavigate()
  const snapshot = useLiveQuery(() => id ? quotationRepository.get(id) : undefined, [id])
  if (!snapshot) return <p className="loading-state" role="status">Cargando cotización…</p>
  return <QuotationDetailPage snapshot={snapshot} onStatusChange={(status) => quotationRepository.save({ ...snapshot, quotation: { ...snapshot.quotation, status, updatedAt: new Date().toISOString() } })} onDuplicate={async () => { await quotationRepository.duplicate(snapshot); navigate('/cotizaciones') }} onDelete={async () => { await quotationRepository.softDelete(snapshot.quotation.id, new Date()); navigate('/cotizaciones', { replace: true }) }} />
}

function QuotationDocumentRoute() {
  const { id } = useParams()
  const snapshot = useLiveQuery(() => id ? quotationRepository.get(id) : undefined, [id])
  if (!snapshot) return <p className="loading-state" role="status">Cargando cotización…</p>
  return <QuotationDocumentPage snapshot={snapshot} />
}

export function App() {
  return <BrowserRouter><Routes><Route element={<AppShell/>}><Route index element={<HomeRoute/>}/><Route path="cotizaciones" element={<QuotationsRoute/>}/><Route path="cotizaciones/nueva" element={<NewQuotationRoute/>}/><Route path="cotizaciones/:id" element={<QuotationDetailRoute/>}/><Route path="cotizaciones/:id/documento" element={<QuotationDocumentRoute/>}/><Route path="cotizaciones/:id/editar" element={<EditQuotationRoute/>}/><Route path="acceso" element={<Navigate to="/" replace/>}/><Route path="clientes/*" element={<Navigate to="/" replace/>}/><Route path="ajustes" element={<SettingsPage/>}/></Route></Routes></BrowserRouter>
}
