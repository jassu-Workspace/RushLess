// Public student enrollment. Privileged credentials never leave this function.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-supabase-api-version',
  'Cache-Control': 'no-store',
}
const reply = (status: number) => Response.json({ ok: status === 201 }, { status, headers })
const attempts = new Map<string, number>()
let reset = Date.now() + 60000

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers })
  if (req.method !== 'POST') return reply(405)
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply(415)
  if (Number(req.headers.get('content-length')) > 2048) return reply(413)
  // Best-effort per-instance burst limit. Never store request bodies or passwords.
  if (Date.now() >= reset) {
    attempts.clear()
    reset = Date.now() + 60000
  }
  const source = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const count = attempts.get(source) || 0
  if (count >= 25 || attempts.size >= 5000) return reply(429)
  attempts.set(source, count + 1)
  const body = await req.json().catch(() => null)
  const roll = typeof body?.roll === 'string' ? body.roll.trim().toUpperCase() : ''
  const password = body?.password
  if (!/^(24|25|26)L3[15]A([0-9]{4}|[A-Z]{4})$/.test(roll) ||
      typeof password !== 'string' || password.length < 8 ||
      new TextEncoder().encode(password).length > 72) return reply(400)
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const url = Deno.env.get('SUPABASE_URL')
  if (!key || !url) return reply(503)
  try {
    const res = await fetch(url + '/auth/v1/admin/users', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: roll.toLowerCase() + '@students.rushless.invalid',
        password, email_confirm: true, app_metadata: { rushless: true },
      }),
    })
    await res.body?.cancel()
    return reply(res.ok ? 201 : res.status === 429 ? 429 : res.status >= 500 ? 503 : 400)
  } catch {
    return reply(503)
  }
})
