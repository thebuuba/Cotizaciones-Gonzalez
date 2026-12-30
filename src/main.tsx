import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import { SyncProvider } from './app/providers'
import { db, isLocalDemoMode } from './db/database'
import { seedDevelopmentDatabase } from './db/seed'
import { AuthGate } from './features/auth/AuthGate'
import { disableZoom } from './lib/disableZoom'
import { supabase } from './lib/supabase'
import { registerPwa } from './pwa/register'
import { PwaInstallProvider } from './pwa/PwaInstallProvider'
import '@fontsource-variable/figtree'
import './styles/tokens.css'
import './styles/global.css'

disableZoom()
if (!isLocalDemoMode) registerPwa()

async function bootstrap() {
  if (isLocalDemoMode) {
    await seedDevelopmentDatabase(db)
    ;(window as Window & { __resetLocalDemo?: () => Promise<void> }).__resetLocalDemo = () =>
      seedDevelopmentDatabase(db, true)
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <PwaInstallProvider>
        {isLocalDemoMode ? (
          <SyncProvider><App /></SyncProvider>
        ) : (
          <AuthGate client={supabase}>
            <SyncProvider><App /></SyncProvider>
          </AuthGate>
        )}
      </PwaInstallProvider>
    </StrictMode>,
  )
}

void bootstrap()
