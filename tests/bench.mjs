// Exercise the actual local page and consent path against a fixture process.
import fs from 'node:fs'
import {launch} from './browser.mjs'
import {createGameServer} from '../server.mjs'
import {EventEmitter,once} from 'node:events'
import assert from 'node:assert/strict'
const browser=await launch(),worker=new EventEmitter()
let started=false,stopped=false
worker.connected=true
worker.send=m=>{
  if(m==='stop'){worker.connected=false;stopped=true;worker.emit('exit',0)}
  else{started=true;assert.equal(m.eyes,true)}
}
const {server,close}=createGameServer({installed:true,key:'NOT-A-REAL-KEY',makeWorker:()=>worker})
server.listen(0,'127.0.0.1')
await once(server,'listening')
try{
  const page=await browser.newPage({viewport:{width:1280,height:650}})
  page.on('pageerror',e=>console.log(e.message))
  await page.goto('http://127.0.0.1:'+server.address().port+'/check')
  await page.locator('#eyes').check()
  assert.ok(!started)
  fs.mkdirSync('qa',{recursive:true})
  await page.screenshot({path:'qa/check-off.png'})
  await page.locator('#toggle').click()
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  async function send(n,score){
    for(let i=0;i<n;i++){
      await wait(80);worker.emit('message',{score})
    }
  }
  await send(22,.04);await send(11,.85);await send(8,.05)
  worker.emit('message',{blink:true})
  for(let i=0;i<3;i++){await send(8,.85);await send(8,.05)}
  await send(10,null);await send(9,.05)
  await wait(100)
  const vals=await page.locator('.stats b').allTextContents()
  console.log('Fixture only',vals)
  assert.deepEqual(vals,['3','1','✓'])
  await page.locator('#toggle').click()
  await wait(400)
  assert.ok(stopped)
}finally{close();await browser.close()}
