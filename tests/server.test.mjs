import {createGameServer} from '../server.mjs'
import {EventEmitter,once} from 'node:events'
import test from 'node:test'
import assert from 'node:assert/strict'
async function boot(t,opts){
  const {server,close}=createGameServer({html:'safe page',...opts})
  t.after(close)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const post={method:'POST',headers:{origin,'X-Via-Consent':'one-session'}}
  return {origin,post,signal:(config=post)=>fetch(origin+'/signal',config)}
}
test('no capture on load, no SDK key, no access to local files',async t=>{
  const {origin,signal}=await boot(t,{key:'',installed:true,makeWorker:()=>assert.fail('No consent')})
  assert.equal(await (await fetch(origin)).text(),'safe page')
  assert.equal((await fetch(origin+'/.env')).status,404)
  assert.equal((await fetch(origin+'/controller/capture.mjs')).status,404)
  assert.deepEqual(await (await fetch(origin+'/controller')).json(),{installed:true,available:false})
  assert.equal((await signal()).status,412)
})
test('English and demo links serve the page without starting a sensor',async t=>{
  const {origin}=await boot(t,{key:'mock',installed:true,makeWorker:()=>assert.fail('No consent')})
  for(const query of ['/?demo=1&lang=en','/?lang=es','/?lang=en']) {
    const response=await fetch(origin+query)
    assert.equal(response.status,200)
    assert.equal(await response.text(),'safe page')
  }
  for(const path of ['/controller?demo=1','/signal?lang=en','/demo?lang=en','/.env?lang=es']){
    assert.equal((await fetch(origin+path)).status,404)
  }
})
test('explicit same-origin opt-in, single stream, disconnect ends mock process',async t=>{
  const sent=[]
  const fake=Object.assign(new EventEmitter(),{connected:true,send(m){
    sent.push(m)
    if(m==='stop'){this.connected=false;this.emit('exit',0)}
    else this.emit('message',{score:.37,extra:'private'})
  }})
  const {origin,signal}=await boot(t,{installed:true,key:'mock',makeWorker:()=>fake})
  assert.equal((await signal({method:'GET'})).status,404)
  assert.equal((await signal({method:'POST',headers:{origin}})).status,403)
  assert.equal((await signal({method:'POST',headers:{origin:'https://example.org','X-Via-Consent':'one-session'}})).status,403)
  assert.deepEqual(await(await fetch(origin+'/controller')).json(),{installed:true,available:true})
  assert.equal(sent.length,0)
  const res=await signal()
  const reader=res.body.getReader()
  const first=await reader.read()
  assert.equal(new TextDecoder().decode(first.value),'{"score":0.37}\n')
  assert.equal((await signal()).status,409)
  const finished=once(fake,'exit',{signal:AbortSignal.timeout(3000)})
  await reader.cancel()
  await finished
  assert.deepEqual(sent,[{approved:true,key:'mock'},'stop'])
})
