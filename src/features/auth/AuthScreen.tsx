import type { SupabaseClient } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { SwipeButton } from '../../components/SwipeButton'
import { AuthBrand } from './AuthBrand'

export function AuthScreen({ client }: { client: SupabaseClient }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    try {
      const { error } = await client.auth.signInWithPassword({ email, password })
      if (error) setMessage('No se pudo iniciar sesión. Revisa el correo y la contraseña.')
    } catch {
      setMessage('No pudimos conectar. Revisa tu internet e inténtalo otra vez.')
    } finally {
      setLoading(false)
    }
  }
  const recover = async () => {
    if (!email) { setMessage('Escribe tu correo para recuperar la contraseña.'); return }
    setLoading(true)
    try {
      const redirectTo = new URL('/actualizar-contrasena', window.location.origin).toString()
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo })
      setMessage(error ? 'No se pudo enviar el enlace.' : 'Revisa tu correo para cambiar la contraseña.')
    } catch {
      setMessage('No pudimos conectar. Revisa tu internet e inténtalo otra vez.')
    } finally {
      setLoading(false)
    }
  }

  return <main className="auth-screen"><section className="auth-card"><AuthBrand /><header className="auth-header"><h1>Acabados Modernos Gonzalez</h1><p>Transformamos tus espacios con estilo y calidad</p></header><form onSubmit={(event) => void submit(event)}><label><span>Correo electrónico</span><input name="email" type="email" inputMode="email" autoComplete="username" spellCheck="false" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label><span>Contraseña</span><input name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><SwipeButton type="submit" icon={<ArrowRight />} disabled={loading}>{loading ? 'Entrando…' : 'Entrar'}</SwipeButton><button className="button auth-recovery" type="button" onClick={() => void recover()} disabled={loading}>Olvidé mi contraseña</button></form>{message && <span className="form-message" role="status">{message}</span>}</section></main>
}
