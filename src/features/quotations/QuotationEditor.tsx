import { ArrowDown, ArrowUp, Check, ChevronLeft, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomSheet, CircleButton } from '../../components/Ui'
import { SwipeButton } from '../../components/SwipeButton'
import { formatQuantity } from './presentation'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'

import type { ClientRecord } from '../../db/repositories'
import { calculateMaterialTotal, calculateQuotationTotals, formatMoney, parseQuantityToMilli } from '../../domain/money'
import type { BusinessProfile, Client, MaterialItem, QuotationSnapshot } from '../../domain/types'
import { formatPhone, parseMoneyInput, quotationDraftSchema, type QuotationDraft } from './quotationSchema'
import { useAutosave } from './useAutosave'

const units = ['unidad', 'Metro', 'Fundas', 'Galón', 'm²', 'pie', 'caja', 'libra', 'kilogramo', 'tonelada', 'litro', 'bulto', 'rollo', 'varilla', 'placa', 'tabla', 'lote', 'par', 'docena', 'global']
const newMaterial = () => ({ id: crypto.randomUUID(), description: '', quantity: '1', unit: 'unidad', unitPrice: '' })

function initialDraft(initialValue?: QuotationSnapshot): QuotationDraft {
  if (!initialValue) return {
    clientId: '', clientName: '', clientPhone: '', clientAddress: '',
    issueDate: new Date().toISOString().slice(0, 10), labor: '', observations: '',
    materials: [],
  }
  return {
    clientId: initialValue.quotation.clientId,
    clientName: initialValue.quotation.clientName,
    clientPhone: initialValue.client.phone ?? '',
    clientAddress: initialValue.quotation.clientAddress,
    issueDate: initialValue.quotation.issueDate,
    labor: String(initialValue.quotation.laborMinor / 100),
    observations: initialValue.quotation.observations,
    materials: initialValue.materialItems.map((item) => ({
      id: item.id,
      description: item.description,
      quantity: String(item.quantityMilli / 1000),
      unit: item.unit,
      unitPrice: String(item.unitPriceMinor / 100),
    })),
  }
}

function safeMaterialTotal(quantity: string, unitPrice: string): number {
  try {
    return calculateMaterialTotal({ quantityMilli: parseQuantityToMilli(quantity), unitPriceMinor: parseMoneyInput(unitPrice) })
  } catch {
    return 0
  }
}

export function QuotationEditor({ business, clients, initialValue, initialClientId, initialLocationId, estimatedNumber, onSave }: {
  business: BusinessProfile
  clients: ClientRecord[]
  initialValue?: QuotationSnapshot
  initialClientId?: string
  initialLocationId?: string
  estimatedNumber?: string
  onSave: (snapshot: QuotationSnapshot) => Promise<void>
}) {
  const [sheet, setSheet] = useState<{ index?: number; value: QuotationDraft['materials'][number] }>()
  const createdAt = useRef(initialValue?.quotation.createdAt ?? new Date().toISOString())
  const quotationId = useRef(initialValue?.quotation.id ?? crypto.randomUUID())
  const inlineClientId = useRef(crypto.randomUUID())
  const defaults = initialDraft(initialValue)
  const preselected = clients.find(({ client }) => client.id === initialClientId)
  if (!initialValue && preselected) {
    defaults.clientId = preselected.client.id
    defaults.clientName = preselected.client.name
    defaults.clientPhone = preselected.client.phone ?? ''
    defaults.clientAddress = preselected.locations.find((location) => location.id === initialLocationId)?.address ?? preselected.client.address
  }
  const { control, getValues, register, resetField, setValue, formState: { dirtyFields } } = useForm<QuotationDraft>({ defaultValues: defaults })
  const { fields, append, remove, swap, update } = useFieldArray({ control, name: 'materials', keyName: 'fieldKey' })
  const draft = useWatch({ control }) as QuotationDraft

  const snapshot = useMemo(() => {
    const parsed = quotationDraftSchema.safeParse(draft)
    if (!parsed.success) return undefined
    const now = new Date().toISOString()
    const clientRecord = clients.find(({ client }) => client.id === parsed.data.clientId)
    const existingClient = clientRecord?.client ?? (initialValue?.client.id === parsed.data.clientId ? initialValue.client : undefined)
    const phoneChanged = dirtyFields.clientPhone && parsed.data.clientPhone !== (existingClient?.phone ?? '')
    const client: Client = existingClient ? {
      ...existingClient,
      phone: phoneChanged ? parsed.data.clientPhone : existingClient.phone,
      updatedAt: phoneChanged ? now : existingClient.updatedAt,
    } : {
      id: inlineClientId.current,
      name: parsed.data.clientName,
      phone: parsed.data.clientPhone,
      email: '',
      address: parsed.data.clientAddress,
      updatedAt: now,
    }
    try {
      const materialItems: MaterialItem[] = parsed.data.materials.map((item, position) => ({
        id: item.id,
        quotationId: quotationId.current,
        description: item.description,
        quantityMilli: parseQuantityToMilli(item.quantity),
        unit: item.unit,
        unitPriceMinor: parseMoneyInput(item.unitPrice),
        position,
      }))
      return {
        business,
        client,
        quotation: {
          id: quotationId.current,
          number: initialValue?.quotation.number ?? '',
          clientId: client.id,
          clientName: parsed.data.clientName,
          clientAddress: parsed.data.clientAddress,
          issueDate: parsed.data.issueDate,
          status: initialValue?.quotation.status ?? 'draft',
          laborMinor: parsed.data.labor.trim() ? parseMoneyInput(parsed.data.labor) : 0,
          observations: parsed.data.observations.trim(),
          templateVersion: 1 as const,
          createdAt: createdAt.current,
          updatedAt: now,
        },
        materialItems,
      } satisfies QuotationSnapshot
    } catch {
      return undefined
    }
  }, [business, clients, dirtyFields.clientPhone, draft, initialValue])
  const saveSnapshot = async (value: QuotationSnapshot) => {
    await onSave(value)
    if (getValues('clientPhone') === (value.client.phone ?? '')) {
      resetField('clientPhone', { defaultValue: value.client.phone ?? '' })
    }
  }
  const autosave = useAutosave({ value: snapshot as QuotationSnapshot, canSave: Boolean(snapshot && initialValue), onSave: saveSnapshot, revision: JSON.stringify(draft) })
  const [manualStatus, setManualStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [manualMessage, setManualMessage] = useState('')
  const saveNow = async () => {
    if (!snapshot) {
      setManualStatus('error')
      setManualMessage('Completa el cliente, la dirección y al menos un material.')
      return
    }
    setManualStatus('saving')
    setManualMessage('')
    try {
      await saveSnapshot(snapshot)
      setManualStatus('saved')
      setManualMessage('Cotización guardada')
    } catch {
      setManualStatus('error')
      setManualMessage('No se pudo guardar. Inténtalo de nuevo.')
    }
  }

  const watchedMaterials = draft.materials ?? []
  const rowTotals = fields.map((field, index) => {
    const item = watchedMaterials[index] ?? field
    return safeMaterialTotal(item.quantity, item.unitPrice)
  })
  const laborMinor = (() => { try { return draft.labor.trim() ? parseMoneyInput(draft.labor) : 0 } catch { return 0 } })()
  const totals = calculateQuotationTotals(rowTotals.map((total) => ({ quantityMilli: 1_000, unitPriceMinor: total })), laborMinor)
  const chooseClient = (clientId: string) => {
    const record = clients.find(({ client }) => client.id === clientId)
    setValue('clientId', clientId)
    setValue('clientName', record?.client.name ?? '')
    resetField('clientPhone', { defaultValue: record?.client.phone ?? '' })
    setValue('clientAddress', record?.locations[0]?.address ?? record?.client.address ?? '')
  }

  useEffect(() => {
    if (initialValue || !initialClientId || getValues('clientId')) return
    const record = clients.find(({ client }) => client.id === initialClientId)
    if (!record) return
    setValue('clientId', record.client.id)
    setValue('clientName', record.client.name)
    setValue('clientPhone', record.client.phone ?? '')
    setValue('clientAddress', record.locations.find((location) => location.id === initialLocationId)?.address ?? record.client.address)
  }, [clients, getValues, initialClientId, initialLocationId, initialValue, setValue])

  const displayedStatus = manualStatus === 'idle' ? autosave.status : manualStatus
  const statusText = manualMessage || ({ idle: '', pending: 'Guardando…', saving: 'Guardando…', saved: 'Guardado', error: 'Error al guardar' }[displayedStatus])

  return <form className="quotation-editor" onSubmit={(event) => { event.preventDefault(); void saveNow() }}>
    <div className="quotation-topbar"><Link className="circle-button" aria-label="Cancelar" to={initialValue ? `/cotizaciones/${initialValue.quotation.id}` : '/cotizaciones'}><ChevronLeft aria-hidden="true" /></Link><strong>{initialValue?.quotation.number || estimatedNumber || 'COT-…'}</strong><CircleButton label="Guardar" disabled={manualStatus === 'saving'} onClick={() => void saveNow()}><Check /></CircleButton></div>
    <header className="editor-intro"><h1>{initialValue ? 'Editar cotización' : 'Nueva cotización'}</h1>{statusText && <span className={`save-state save-state--${displayedStatus}`} role={displayedStatus === 'error' ? 'alert' : 'status'}>{statusText}</span>}</header>
    <div className="editor-fields">
      {clients.length > 0 && <label className="editor-field"><span>Cliente guardado</span><select aria-label="Cliente guardado" {...register('clientId')} onChange={(event) => chooseClient(event.target.value)}><option value="">Nuevo cliente</option>{clients.map(({ client }) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label>}
      <label className="editor-field"><span>Cliente</span><input {...register('clientName')} aria-label="Nombre del cliente" placeholder="Nombre del cliente" /></label>
      <label className="editor-field"><span>Teléfono</span><input type="tel" {...register('clientPhone')} onChange={(event) => setValue('clientPhone', formatPhone(event.target.value), { shouldDirty: true })} placeholder="809-000-0000" /></label>
      <label className="editor-field"><span>Dirección</span><input {...register('clientAddress')} placeholder="Lugar del proyecto" /></label>
      <label className="editor-field"><span>Fecha</span><input type="date" {...register('issueDate')} /></label>
    </div>
    <section className="detail-section"><div className="section-heading"><h2>Materiales</h2><CircleButton label="Añadir material" onClick={() => setSheet({ value: newMaterial() })}><Plus /></CircleButton></div>
      {fields.length ? <ol className="material-editor-list" aria-label="Materiales de la cotización">{fields.map((field, index) => { const item = watchedMaterials[index] ?? field; const parsedQty = Number(item.quantity.replace(',', '.')); return <li key={field.fieldKey}><button className="material-editor-open" type="button" aria-label={`Editar material ${index + 1}: ${item.description}`} onClick={() => setSheet({ index, value: { ...getValues(`materials.${index}`) } })}><span><strong>{item.description}</strong><small>{formatQuantity(Number.isFinite(parsedQty) ? Math.round(parsedQty * 1000) : 0)} {item.unit} × {formatMoney((() => { try { return parseMoneyInput(item.unitPrice) } catch { return 0 } })())}</small></span><b className="numeric" data-testid={`material-total-${index}`}>{formatMoney(rowTotals[index] ?? 0)}</b></button><span className="material-reorder"><CircleButton label={`Subir material ${index + 1}`} disabled={index === 0} onClick={() => swap(index, index - 1)}><ArrowUp /></CircleButton><CircleButton label={`Bajar material ${index + 1}`} disabled={index === fields.length - 1} onClick={() => swap(index, index + 1)}><ArrowDown /></CircleButton></span></li> })}</ol> : <p className="material-empty">Toca + para añadir el primer material.</p>}
    </section>
    <label className="editor-field"><span>Mano de obra (RD$)</span><input inputMode="decimal" {...register('labor')} placeholder="0.00" /></label>
    <label className="editor-field"><span>Observaciones</span><textarea rows={5} {...register('observations')} placeholder="Trabajo a realizar" /></label>
    <section className="editor-total"><span>Total general</span><strong className="numeric" data-testid="general-total">{formatMoney(totals.totalMinor)}</strong><small>Materiales <span data-testid="materials-total">{formatMoney(totals.materialsMinor)}</span> · Mano de obra {formatMoney(totals.laborMinor)}</small></section>
    <div className="floating-action"><SwipeButton type="submit" icon={<Check />} disabled={manualStatus === 'saving'}>{manualStatus === 'saving' ? 'Guardando…' : 'Guardar cotización'}</SwipeButton></div>
    {sheet && <MaterialSheet key={sheet.value.id} value={sheet.value} editing={sheet.index !== undefined} onClose={() => setSheet(undefined)} onSave={(item) => { if (sheet.index === undefined) append(item); else update(sheet.index, item); setSheet(undefined) }} onDelete={sheet.index === undefined ? undefined : () => { remove(sheet.index!); setSheet(undefined) }} />}
  </form>
}

function MaterialSheet({ value: initial, editing, onClose, onSave, onDelete }: { value: QuotationDraft['materials'][number]; editing: boolean; onClose: () => void; onSave: (value: QuotationDraft['materials'][number]) => void; onDelete?: () => void }) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState('')
  const change = (field: keyof typeof value, next: string) => setValue((current) => ({ ...current, [field]: next }))
  const availableUnits = value.unit.trim() && !units.includes(value.unit) ? [value.unit, ...units] : units
  const subtotal = safeMaterialTotal(value.quantity, value.unitPrice)
  return <BottomSheet title={editing ? 'Editar material' : 'Nuevo material'} onClose={onClose}><form className="material-sheet" noValidate onSubmit={(event) => {
    event.stopPropagation(); event.preventDefault()
    try {
      if (!value.description.trim() || !value.unit.trim()) throw new Error('Completa la descripción y la unidad.')
      parseQuantityToMilli(value.quantity); parseMoneyInput(value.unitPrice)
      onSave({ ...value, description: value.description.trim(), unit: value.unit.trim() })
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Revisa los datos del material.') }
  }}><label>Descripción<input autoFocus value={value.description} onChange={(event) => change('description', event.target.value)} placeholder="Ej. Cemento Cibao" /></label><div className="material-sheet__row"><label>Cantidad<input inputMode="decimal" value={value.quantity} onChange={(event) => change('quantity', event.target.value)} /></label><label>Unidad<select value={value.unit} onChange={(event) => change('unit', event.target.value)}>{availableUnits.map((unit) => <option value={unit} key={unit}>{unit}</option>)}</select></label><label>Precio<input aria-label="Precio unitario" inputMode="decimal" value={value.unitPrice} onChange={(event) => change('unitPrice', event.target.value)} placeholder="0.00" /></label></div>{error && <p className="field-error" role="alert">{error}</p>}{onDelete && <button className="material-sheet__delete danger" type="button" onClick={onDelete}><Trash2 aria-hidden="true" />Eliminar material</button>}<button className="button button--primary material-sheet__submit" type="submit"><Check aria-hidden="true" />Guardar · {formatMoney(subtotal)}</button></form></BottomSheet>
}
