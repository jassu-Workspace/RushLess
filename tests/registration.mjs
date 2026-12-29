import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {openDB} from '../local/postgres.mjs'
const db=await openDB()
try {
 const q=(sql,args)=>db.pool.query(sql,args)
 await q("create role service_role;alter table auth.users add column raw_app_meta_data jsonb")
 await q(await readFile('supabase/migrations/003_registration.sql','utf8'))
 const id=crypto.randomUUID()
 const add=(marked=true)=>q("insert into auth.users(id,email,raw_app_meta_data) values($1,'24l31a1234@students.rushless.invalid',$2)",[id,marked?{rushless:true}:{}])
 await add(false)
 await assert.rejects(db.rpc(id))
 await q('update auth.users set raw_app_meta_data=$1 where id=$2',[{rushless:true},id])
 await q("insert into auth.users(id,email,raw_app_meta_data) values($1,'25l35a1234@students.rushless.invalid',$2)",[crypto.randomUUID(),{rushless:true}])
 assert.equal((await q('select count(*) from rush.students where roll=$1',['25L35A1234'])).rows[0].count,'1')
 await assert.rejects(add())
 assert.equal((await q("select department from rush.students where uid=$1",[id])).rows[0].department,"12")
 assert.equal((await db.rpc(id)).roll,'24L31A1234')
 assert.equal((await db.rpc(db.users[0])).role,"student")
 assert.equal((await db.rpc(db.users[2])).role,'counter')
 await q("update rush.students set active=false")
 await assert.rejects(db.rpc(id))
 assert.equal((await q("select has_schema_privilege('anon','rush','USAGE') as ok")).rows[0].ok,false)
 console.log('PASS: self-registration, bypass prevention, revocation, staff access')
} finally {await db.stop()}
