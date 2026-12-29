import assert from 'node:assert/strict'
let handler, sent, status=200
globalThis.Deno={serve(fn){handler=fn},env:{get:key=>key==='SUPABASE_URL'?'https://test.invalid':'test-secret'}}
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'https://test.invalid/auth/v1/admin/users')
 sent=JSON.parse(options.body)
 return new Response('test-secret',{status})
}
await import('../supabase/functions/rush-register/index.ts')
const submit=(roll=' 24l31a1910 ',password='test-only')=>handler(new Request('https://test.invalid',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({roll,password,role:'admin'})}))
for(const roll of ['27L31A1910','24L32A1910','bad',1]) assert.equal((await submit(roll)).status,400)
assert.equal((await submit(undefined,'short')).status,400)
assert.equal(sent,undefined)
assert.deepEqual(await (await submit()).json(),{ok:true})
assert.deepEqual(sent,{email:'24l31a1910@students.rushless.invalid',password:'test-only',email_confirm:true,app_metadata:{rushless:true}})
for(const [upstream,expected] of [[422,400],[429,429],[500,503]]){
 status=upstream
 const response=await submit()
 assert.equal(response.status,expected)
 assert.deepEqual(await response.json(),{ok:false})
}
for(let i=9;i<25;i++) await submit()
assert.equal((await submit()).status,429)
console.log('PASS: enrollment validation, student-only payload, errors and throttling')
