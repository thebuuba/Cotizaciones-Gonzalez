import { useState } from 'react'
import { Download } from 'lucide-react'
import { BottomSheet } from '../components/Ui'
import { usePwaInstall } from './PwaInstallProvider'
export function PwaInstallCard() {
  const { install, mode } = usePwaInstall()
  const [instructions, setInstructions] = useState(false)
  const [error, setError] = useState('')
  return <><button type="button" className="tone-yellow" onClick={() => {
    if (mode === 'native') void install().catch(() => setError('No se pudo abrir la instalación. Inténtalo de nuevo.'))
    else setInstructions(true)
  }}><Download aria-hidden="true" /><strong>{mode === 'installed' ? 'App instalada' : 'Instalar app'}</strong><small>En tu pantalla de inicio</small></button>{error && <p className="field-error" role="alert">{error}</p>}{instructions && <BottomSheet title={mode === 'installed' ? 'La app ya está instalada' : 'Instalar en tu iPhone'} onClose={() => setInstructions(false)}>{mode === 'installed' ? <p>Ya puedes abrirla desde tu pantalla de inicio.</p> : <ol className="install-steps"><li><b>1</b><span>Abre la app en Safari</span></li><li><b>2</b><span>Toca el botón Compartir</span></li><li><b>3</b><span>Elige «Añadir a pantalla de inicio»</span></li></ol>}</BottomSheet>}</>
}
