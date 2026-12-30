import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Cloud, LogOut, RefreshCw } from 'lucide-react'
import { businessProfileRepository, useSync } from '../../app/providers'
import { AppHeader } from '../../components/AppHeader'
import { PageHeader } from '../../components/PageHeader'
import { createDefaultBusinessProfile } from '../../db/defaults'
import { PwaInstallCard } from '../../pwa/PwaInstallCard'
import { BusinessProfileForm, type BusinessProfileFormValue } from '../business/BusinessProfileForm'
export function SettingsPage() {
  const storedProfile = useLiveQuery(() => businessProfileRepository.get())
  const sync = useSync()
  const [syncing, setSyncing] = useState(false)
  const [message, setMessage] = useState('')
  const profile = storedProfile ?? createDefaultBusinessProfile('business-default', new Date().toISOString())
  const save = async (value: BusinessProfileFormValue) => businessProfileRepository.save({ id: profile.id, ...value, updatedAt: new Date().toISOString() })
  const synchronize = async () => { setSyncing(true); setMessage(''); try { await sync.syncNow() } catch { setMessage('No se pudo sincronizar. Tus cambios siguen guardados en este dispositivo.') } finally { setSyncing(false) } }
  return <div className="settings-page"><AppHeader /><PageHeader title="Ajustes" subtitle="La aplicación y los datos de tu negocio" /><section className="settings-actions" aria-label="Aplicación"><PwaInstallCard /><button type="button" className="tone-blue" aria-label="Sincronizar ahora" disabled={syncing} onClick={() => void synchronize()}><span className="settings-sync-icons"><Cloud aria-hidden="true" /><RefreshCw aria-hidden="true" className={syncing ? 'is-spinning' : ''} /></span><strong>Respaldo</strong><small role="status">{syncing ? 'Sincronizando…' : ({ synced: 'Sincronizado', pending: 'Pendiente', offline: 'Sin conexión', error: 'Error' }[sync.state])}</small></button></section>{message && <p className="field-error" role="alert">{message}</p>}<BusinessProfileForm key={storedProfile?.updatedAt ?? 'default'} initialValue={profile} onSave={save} />{sync.signOut && <button className="settings-ios-logout" type="button" onClick={() => { if (window.confirm('¿Seguro que deseas cerrar sesión?')) void sync.signOut?.().catch(() => setMessage('No se pudo cerrar sesión. Inténtalo de nuevo.')) }}><LogOut aria-hidden="true" />Cerrar sesión</button>}</div>
}
