import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes, randomInt } from 'node:crypto'

export async function openDB() {
  const user = 'postgres',
    password = randomBytes(24).toString('hex'),
    port = randomInt(25000, 50000)
  const folder = await mkdtemp(join(tmpdir(), 'rushless-'))
  const cluster = new EmbeddedPostgres({
    databaseDir: join(folder, 'db'),
    port,
    user,
    password,
    persistent: false,
    initdbFlags: ['--locale=C', '--encoding=UTF8'],
    postgresFlags: ['-h', '', '-k', folder],
    authMethod: 'scram-sha-256',
    autoRehydrateSymlinks: true,
    onLog: (msg) => {
      if (process.env.DEBUG_DB) console.log(msg)
    },
    onError: (e) => console.error(String(e).slice(-350)),
  })
  await cluster.initialise()
  await cluster.start()
  const pool = new pg.Pool({ user, password, port, host: folder, database: 'postgres' })
  const stop = async () => {
    await pool.end()
    await cluster.stop()
  }
  try {
    const users = Array.from({ length: 6 }, () => crypto.randomUUID())
    const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10)
    await pool.query(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key,email text unique,email_confirmed_at timestamptz default now());
    create function auth.uid() returns uuid language sql as $$ select current_setting('demo.uid')::uuid $$;`)
    await pool.query(
      await readFile(new URL('../supabase/migrations/001_core.sql', import.meta.url), 'utf8'),
    )
    await pool.query(`create table demo_clock(moment timestamp); insert into demo_clock values(now());
    create or replace function rush.local_now() returns timestamp language sql volatile as $$select moment from public.demo_clock$$;`)
    for (const [index, id] of users.entries()) {
      await pool.query('insert into auth.users values($1,$2)', [
        id,
        '26l31a990' + index + '@students.rushless.invalid',
      ])
      if (index >= 2)
        await pool.query('insert into rush.staff values($1,$2,$3)', [
          id,
          index % 2 ? 'kitchen' : 'counter',
          index < 4 ? 'Annapurna' : 'Food Bite',
        ])
    }
    await pool.query('insert into rush.inventory select $1,id,80,80 from rush.dishes', [day])
    const clock = async (minute) => {
      await pool.query("update demo_clock set moment=$1::date+$2::int*interval '1 minute'", [
        day,
        minute,
      ])
      await pool.query('select rush.maintenance()')
    }
    await clock(510)
    const rpc = async (id, action = 'read', body = {}) => {
      const client = await pool.connect()
      try {
        await client.query('begin')
        await client.query('set local role authenticated')
        await client.query("select set_config('demo.uid',$1,true)", [id])
        const { rows } = await client.query('select public.rush($1,$2) as result', [action, body])
        await client.query('commit')
        return rows[0].result
      } catch (error) {
        await client.query('rollback')
        throw error
      } finally {
        client.release()
      }
    }
    return { users, clock, day, rpc, pool, stop }
  } catch (err) {
    await stop()
    throw err
  }
}
