import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {openDB} from '../local/postgres.mjs'
const db=await openDB()
try {
 const q=(sql,args)=>db.pool.query(sql,args)
 await q('create role service_role; alter table auth.users add column raw_app_meta_data jsonb')
 await q(await readFile('supabase/migrations/003_registration.sql','utf8'))
 await q(await readFile('supabase/migrations/004_features.sql','utf8'))
 await q('update rush.inventory set available=0,supply=0 where dish=1')
 await db.rpc(db.users[0],'wish',{dish:1})
 await db.rpc(db.users[0],'wish',{dish:1})
 assert.equal((await db.rpc(db.users[2])).wishes[0].count,1)
 await assert.rejects(db.rpc(db.users[0],'wish',{dish:2}))
 await assert.rejects(db.rpc(db.users[0],'feedback',{dish:1,id:crypto.randomUUID(),rating:'Good'}))
 await assert.rejects(db.rpc(db.users[2],'wish',{dish:1}))
 assert.equal((await db.rpc(db.users[0])).wishes.length,0)
 await db.clock(510)
 const booked=await db.rpc(db.users[0],'book',{day:db.day,slot:600,request:crypto.randomUUID(),lines:[{id:2,price:2500,qty:1,size:1}]})
 const ticket=booked.orders[0]
 assert.equal(booked.rushCounts[0].count,1)
 await db.rpc(db.users[2],'pay',{id:ticket.id,method:'Cash'})
 await db.rpc(db.users[3],'advance',{id:ticket.id,step:'Preparing'})
 await db.clock(512)
 await db.rpc(db.users[3],'advance',{id:ticket.id,step:'Ready'})
 assert.equal((await db.rpc(db.users[2])).averageReadySeconds,120)
 await db.rpc(db.users[3],'advance',{id:ticket.id,step:'Called'})
 await db.rpc(db.users[3],'advance',{id:ticket.id,step:'Completed'})
 await db.rpc(db.users[0],'feedback',{id:ticket.id,dish:2,rating:'Cold'})
 await db.rpc(db.users[0],'feedback',{id:ticket.id,dish:2,rating:'Good'})
 assert.equal((await db.rpc(db.users[2])).feedback[0].rating,'Good')
 await assert.rejects(db.rpc(db.users[1],'feedback',{id:ticket.id,dish:2,rating:'Good'}))
 console.log('PASS: sold-out demand deduplication, access control, invalid feedback')
} finally {await db.stop()}
