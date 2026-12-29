// Disposable, loopback-only rehearsal server. Never publish this adapter.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { openDB } from './postgres.mjs'
import { roll } from '../src/domain.ts'
import { pathToFileURL } from 'node:url'
export async function startDemo(test = false) {
  const db = await openDB()
  const root = resolve('dist-demo'),
    port = test ? 4181 : 4180
  const sessions = new Map(),
    accounts = new Map()
  const modes = ['student', 'guest', 'ann-counter', 'ann-kitchen', 'bite-counter', 'bite-kitchen']
  const mime = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.ttf': 'font/ttf',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wasm': 'application/wasm',
  }
  async function signIn({ mode, account, password, register }) {
    if (modes.includes(mode)) return db.users[modes.indexOf(mode)]
    const id = typeof account === 'string' && roll(account)
    if (!id || typeof password !== 'string' || password.length < 8 || password.length > 128)
      throw Error()
    const existing = accounts.get(id)
    const salt = existing?.salt ?? randomBytes(16)
    const hash = await promisify(scrypt)(password, salt, 32)
    if (register && !existing) {
      const uid = crypto.randomUUID()
      await db.pool.query('insert into auth.users values($1,$2)', [
        uid,
        id.toLowerCase() + '@students.rushless.invalid',
      ])
      accounts.set(id, { uid, hash, salt })
      return uid
    }
    if (register || !existing || !timingSafeEqual(hash, existing.hash)) throw Error()
    return existing.uid
  }
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    if (!['localhost:' + port, '127.0.0.1:' + port].includes(req.headers.host))
      return res.writeHead(403).end()
    const origin = req.headers.origin
    if (origin) {
      if (!/^http:\/\/(localhost|127\.0\.0\.1):(8081|4180|4181)$/.test(origin))
        return res.writeHead(403).end()
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    }
    if (req.method === 'OPTIONS') return res.writeHead(204).end()
    if (req.method === 'GET') {
      try {
        const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
        const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
        if (!file.startsWith(root + sep)) throw Error()
        const buf = await readFile(file)
        res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
        return res.end(buf)
      } catch {
        return res.writeHead(404).end('Run npm run demo:build first.')
      }
    }
    res.setHeader('Content-Type', 'application/json')
    if (
      req.method !== 'POST' ||
      req.url !== '/api' ||
      req.headers['content-type'] !== 'application/json'
    )
      return res.writeHead(400).end('{}')
    try {
      let raw = ''
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 17000) throw Error()
      }
      const { action, body } = JSON.parse(raw)
      if (action === 'login') {
        const uid = await signIn(body),
          key = randomBytes(32).toString('hex')
        sessions.set(key, uid)
        return res.end(JSON.stringify({ key }))
      }
      const key = req.headers.authorization?.replace(/^Bearer /, ''),
        uid = sessions.get(key)
      if (!uid) return res.writeHead(401).end('{"error":"Demo session expired. Sign in again."}')
      if (action === 'logout') {
        sessions.delete(key)
        return res.end('{}')
      }
      if (action === 'clock' && [510, 600, 616, 725, 735, 785, 870, 965, 1320].includes(body.minute)) {
        await db.clock(body.minute)
        return res.end(JSON.stringify(await db.rpc(uid)))
      }
      res.end(JSON.stringify(await db.rpc(uid, action, body)))
    } catch (err) {
      res
        .writeHead(400)
        .end(
          JSON.stringify({
            error: err.code === 'P0001' ? err.message : 'Check your details and try again.',
          }),
        )
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  }).catch(async (e) => {
    await db.stop()
    throw e
  })
  return async () => {
    await new Promise((resolve) => server.close(resolve))
    await db.stop()
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startDemo()
  console.log('RushLess demo: http://127.0.0.1:4180')
}
