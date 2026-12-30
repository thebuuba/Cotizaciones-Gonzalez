import assert from 'node:assert/strict'
import test from 'node:test'

import { runSupabaseKeepAlive } from './supabase-keep-alive.mjs'

test('uses public.keep_alive primary table when available', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, init })
    return {
      status: 200,
      text: async () => JSON.stringify([{ id: 1, label: 'ok' }]),
    }
  }

  const result = await runSupabaseKeepAlive({
    supabaseUrl: 'https://example.supabase.co/',
    publishableKey: 'sb_publishable_test',
    fetchImpl,
    sleepImpl: async () => {},
  })

  assert.equal(result.ok, true)
  assert.equal(result.mode, 'keep_alive_table')
  assert.equal(result.attempts, 1)
  assert.equal(calls.length, 1)
  assert.equal(
    calls[0].url,
    'https://example.supabase.co/rest/v1/keep_alive?select=id,label&id=eq.1&limit=1',
  )
  assert.equal(calls[0].init.headers.apikey, 'sb_publishable_test')
  assert.equal(calls[0].init.headers['Cache-Control'], 'no-cache, no-store')
})

test('falls back to export_diagnostics when keep_alive table is not migrated yet', async () => {
  const responses = [
    {
      status: 404,
      text: async () =>
        JSON.stringify({
          code: 'PGRST205',
          message: "Could not find the table 'public.keep_alive' in the schema cache",
        }),
    },
    {
      status: 200,
      text: async () => '[]',
    },
  ]

  const result = await runSupabaseKeepAlive({
    supabaseUrl: 'https://example.supabase.co',
    publishableKey: 'sb_publishable_test',
    fetchImpl: async () => responses.shift(),
    sleepImpl: async () => {},
  })

  assert.equal(result.ok, true)
  assert.equal(result.mode, 'export_diagnostics_fallback')
  assert.equal(result.attempts, 1)
})

test('fails loudly if export_diagnostics returns private rows to anon', async () => {
  const responses = [
    {
      status: 404,
      text: async () => JSON.stringify({ code: 'PGRST205' }),
    },
    {
      status: 200,
      text: async () => JSON.stringify([{ id: 42 }]),
    },
  ]

  await assert.rejects(
    () =>
      runSupabaseKeepAlive({
        supabaseUrl: 'https://example.supabase.co',
        publishableKey: 'sb_publishable_test',
        fetchImpl: async () => responses.shift(),
        sleepImpl: async () => {},
      }),
    /RLS verification failed/i,
  )
})

test('retries transient 503 responses and succeeds on retry', async () => {
  const delays = []
  let attempt = 0
  const fetchImpl = async () => {
    attempt += 1
    if (attempt === 1) {
      return { status: 503, text: async () => 'Temporary outage' }
    }
    return { status: 200, text: async () => JSON.stringify([{ id: 1, label: 'ok' }]) }
  }

  const result = await runSupabaseKeepAlive({
    supabaseUrl: 'https://example.supabase.co',
    publishableKey: 'sb_publishable_test',
    fetchImpl,
    sleepImpl: async (ms) => {
      delays.push(ms)
    },
    retryDelaysMs: [100, 200],
  })

  assert.equal(result.ok, true)
  assert.equal(result.attempts, 2)
  assert.deepEqual(delays, [100])
})

test('throws when required configuration is missing', async () => {
  await assert.rejects(
    () =>
      runSupabaseKeepAlive({
        supabaseUrl: '',
        publishableKey: 'sb_publishable_test',
      }),
    /Missing SUPABASE_URL/,
  )

  await assert.rejects(
    () =>
      runSupabaseKeepAlive({
        supabaseUrl: 'https://example.supabase.co',
        publishableKey: '',
      }),
    /Missing SUPABASE_PUBLISHABLE_KEY/,
  )
})
