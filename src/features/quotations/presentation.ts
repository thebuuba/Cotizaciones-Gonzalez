import { calculateQuotationTotals } from '../../domain/money'
import type { QuotationSnapshot } from '../../domain/types'

export const totalOf = (snapshot: QuotationSnapshot) => calculateQuotationTotals(snapshot.materialItems, snapshot.quotation.laborMinor).totalMinor
export const compactMoney = (minor: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(minor / 100)
export const formatQuantity = (milli: number) => new Intl.NumberFormat('es-DO', { maximumFractionDigits: 3 }).format(milli / 1000)
export const formatDate = (value: string) => { const [year, month, day] = value.split('-'); return year && month && day ? `${day}/${month}/${year}` : value }
export const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const monthLabel = (value: string) => { const text = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(new Date(`${value}-15T12:00:00`)); return text[0].toUpperCase() + text.slice(1).replace(' de ', ' ') }
