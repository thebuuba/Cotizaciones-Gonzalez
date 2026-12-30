import console from 'node:console'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const DEFAULT_TIMEOUT_MS = 10_000
const DEFAULT_RETRY_DELAYS_MS = [2_000, 5_000]

function isRetryableStatus(status) {
  return status === 408 || status === 429 || status >= 500
}

function isMissingKeepAliveTable(status, bodyText) {
  if (status !== 404) return false
  return (
    bodyText.includes('PGRST205') ||
    bodyText.includes('42P01') ||
    /keep_alive/i.test(bodyText)
  )
}

function defaultSleep(ms) {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms)
  })
}

async function queryEndpoint(url, publishableKey, fetchImpl, timeoutMs) {
  const response = await fetchImpl(url, {
    method: 'GET',
    headers: {
      apikey: publishableKey,
      Accept: 'application/json',
      'Cache-Control': 'no-cache, no-store',
      Pragma: 'no-cache',
    },
    signal: globalThis.AbortSignal.timeout(timeoutMs),
  })

  return {
    status: response.status,
    bodyText: await response.text(),
  }
}

async function executeOnce(supabaseUrl, publishableKey, fetchImpl, timeoutMs) {
  const keepAliveUrl = `${supabaseUrl}/rest/v1/keep_alive?select=id,label&id=eq.1&limit=1`
  const primary = await queryEndpoint(keepAliveUrl, publishableKey, fetchImpl, timeoutMs)

  if (primary.status === 200) {
    let rows
    try {
      rows = JSON.parse(primary.bodyText)
    } catch {
      const err = new Error('Invalid JSON response from keep_alive')
      err.retryable = false
      throw err
    }

    if (Array.isArray(rows) && rows.length === 1 && rows[0]?.id === 1) {
      return 'keep_alive_table'
    }

    const err = new Error('Unexpected keep_alive heartbeat payload')
    err.retryable = false
    throw err
  }

  if (!isMissingKeepAliveTable(primary.status, primary.bodyText)) {
    const err = new Error(`Supabase keep_alive check failed with HTTP ${primary.status}`)
    err.retryable = isRetryableStatus(primary.status)
    throw err
  }

  const fallbackUrl = `${supabaseUrl}/rest/v1/export_diagnostics?select=id&limit=1`
  const fallback = await queryEndpoint(fallbackUrl, publishableKey, fetchImpl, timeoutMs)

  if (fallback.status !== 200) {
    const err = new Error(`Supabase fallback check failed with HTTP ${fallback.status}`)
    err.retryable = isRetryableStatus(fallback.status)
    throw err
  }

  let rows
  try {
    rows = JSON.parse(fallback.bodyText)
  } catch {
    const err = new Error('Invalid JSON response from export_diagnostics')
    err.retryable = false
    throw err
  }

  if (!Array.isArray(rows) || rows.length !== 0) {
    const err = new Error(
      'RLS verification failed: private rows were returned to an anonymous request',
    )
    err.retryable = false
    throw err
  }

  return 'export_diagnostics_fallback'
}

export async function runSupabaseKeepAlive({
  supabaseUrl,
  publishableKey,
  fetchImpl = globalThis.fetch,
  sleepImpl = defaultSleep,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  retryDelaysMs = DEFAULT_RETRY_DELAYS_MS,
}) {
  const normalizedUrl = (supabaseUrl ?? '').trim().replace(/\/+$/, '')
  const normalizedKey = (publishableKey ?? '').trim()

  if (!normalizedUrl) {
    throw new Error('Missing SUPABASE_URL (or VITE_SUPABASE_URL)')
  }
  if (!normalizedKey) {
    throw new Error('Missing SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)')
  }

  const startedAt = Date.now()
  const maxAttempts = retryDelaysMs.length + 1
  let lastError

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const mode = await executeOnce(normalizedUrl, normalizedKey, fetchImpl, timeoutMs)
      return {
        ok: true,
        mode,
        attempts: attempt,
        latencyMs: Date.now() - startedAt,
      }
    } catch (error) {
      lastError = error
      const retryable = error?.retryable !== false
      if (!retryable || attempt === maxAttempts) break
      await sleepImpl(retryDelaysMs[attempt - 1])
    }
  }

  throw lastError
}

const invokedPath = process.argv[1]
if (invokedPath && fileURLToPath(import.meta.url) === invokedPath) {
  runSupabaseKeepAlive({
    supabaseUrl: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    publishableKey:
      process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  })
    .then((result) => {
      if (result.mode === 'keep_alive_table') {
        console.log(
          `Supabase keep-alive OK (mode=${result.mode}, attempts=${result.attempts}, latency=${result.latencyMs}ms).`,
        )
      } else {
        console.log(
          `Supabase keep-alive OK (mode=${result.mode}, private rows remain inaccessible, attempts=${result.attempts}, latency=${result.latencyMs}ms). Apply migration add_keep_alive to switch to public.keep_alive.`,
        )
      }
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    })
}
