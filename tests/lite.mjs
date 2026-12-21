// No native SDK and no user secrets. Exercise the real form, canvas recorder
// and gesture switch against a fixture, then discard the blob without saving it.
import {EventEmitter} from 'node:events'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {setup} from '../scripts/prepare.mjs'
import {createGameServer} from '../server.mjs'
const browser=await launch()
let count=0,stops=0,worker
const session=await setup({lite:true,createGame:({key})=>{
  assert.equal(key,'sample-for-non-camera-test')
  return createGameServer({key,installed:true,makeWorker(){
    worker=new EventEmitter();worker.connected=true
    worker.send=message=>{
      if(message==='stop'){stops++;worker.connected=false;worker.emit('exit',0)}
      else{count++;assert.equal(message.approved,true);assert.equal(message.key,key)}
    }
    return worker
  }})
}})
try{
 const p=await browser.newPage({viewport:{width:1230,height:660}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:')&&!r.url().startsWith('data:'))errors.push('Unexpected request')})
 await p.addInitScript(()=>{
   const original=URL.createObjectURL
   URL.createObjectURL=function(blob){window.movie=blob;return original.call(URL,blob)}
 })
 const home=await p.goto(session.url)
 assert.equal(home.status(),200)
 const local=p.locator('#local')
 assert.equal(await local.getAttribute('type'),'password')
 await local.fill('sample-for-non-camera-test')
 await p.locator('#launch').click()
 await p.waitForURL(/\/lite$/,{timeout:15000})
 assert.equal(count,0)
 assert.ok(!(await p.content()).includes('sample-for-non-camera-test'))
 assert.equal(await p.evaluate(()=>localStorage.length),0)
 await p.locator('#go').click()
 const wait=n=>new Promise(r=>setTimeout(r,n))
 for(let i=0;i<80&&!count;i++)await wait(40)
 assert.equal(count,1)
 async function send(n,ms){
   const until=Date.now()+ms
   while(Date.now()<until){worker.emit('message',{score:n});await wait(70)}
 }
 await send(.05,1900);await send(.9,890);await send(.03,730)
 await send(null,650);await send(.9,630)
 await send(.04,660)
 for(const step of [0,1,2]){
   await send(.9,530)
   await send(.04,690)
 }
 await p.locator('#save').waitFor({state:'visible',timeout:9000})
 assert.match(await p.locator('#note').textContent(),/Tres/)
 const [size,start]=await p.evaluate(async()=>[window.movie.size,Array.from(new Uint8Array(await window.movie.slice(0,4).arrayBuffer()))])
 assert.ok(size>10000)
 assert.deepEqual(start,[26,69,223,163])
 assert.match(await p.locator('#save').getAttribute('download'),/^Via-Condor-Senal-\d+\.webm$/)
 await wait(200)
 assert.equal(stops,1)
 await p.locator('#go').click()
 await wait(400)
 await p.keyboard.press('Escape')
 await wait(350)
 assert.equal(stops,2)
 assert.equal(await p.locator('#save').isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('OK: isolated key entry + consent + 3 fixture commands + input loss + WebM header + shutdown + Escape. No export.')
} finally {session.close();await browser.close()}
