import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const browser=await launch()
const issues=[]
const page=await browser.newPage({viewport:{width:+process.argv[2]||950,height:+process.argv[3]||563},locale:'es-PE',reducedMotion:'no-preference'})
const prefix=process.argv[4]||'scenic'
page.setDefaultTimeout(80000)
page.on('pageerror',e=>{issues.push(e.message);console.log(e.message)})
page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
const btn=key=>page.locator('[data-go="'+key+'"]').first()
async function shot(s){
  await page.screenshot({animations:'disabled',path:'qa/'+prefix+'-'+s+'.png'})
  console.log('OK',s)
}
// The renderer still renders the full production scene. A deterministic clock
// keeps the points of comparison repeatable on machines with software WebGL.
try{
  mkdirSync('qa',{recursive:true})
  await page.addInitScript(()=>{
    let queue=[],t=2000
    Object.defineProperty(performance,'now',{value:()=>t})
    window.requestAnimationFrame=cb=>queue.push(cb)
    window.advance=(n,dt)=>{while(n-->0){t+=dt;const todo=queue;queue=[];for(const cb of todo)cb(t)}}
  })
  await page.goto(pathToFileURL(path.resolve('dist/Via-Condor.html')).href,{waitUntil:'load'})
  const advance=(n=1,dt=160)=>page.evaluate(([n,dt])=>window.advance(n,dt),[n,dt])
  const click=x=>page.evaluate(x=>document.querySelector('[data-go="'+x+'"]').click(),x)
  const text=x=>btn(x).textContent()
  await advance()
  await click('sound')
  await click('begin')
  await advance(12)
  assert.match(await text('pick'),/Flor/)
  await click('pick')
  await advance(17)
  await shot('bridge')
  await click('hold')
  assert.match(await text('hold'),/Continuar/)
  await click('view')
  await advance()
  await shot('driver')
  for(const mode of ['track','soar','map','cine']){
    await click('view')
    await advance(1)
    if(mode==='soar')await shot('soar')
  }
  await click('hold');await advance(2);await click('skip');await advance(4)
  assert.equal(await page.locator('.postcard').count(),1)
  await shot('letter')
  await click('next');await advance(3)
  await click('pause');await click('home');await advance(10)
  await click('free');await advance(11)
  assert.match(await text('pick'),/Flor/)
  await click('time');await click('time');await click('time');await click('time');await advance(1)
  await shot('free')
  await click('pick');await advance(17)
  await shot('night')
  await click('skip');await advance(3)
  assert.ok((await page.locator('.visited').innerText()).includes('2 / 7'))
  assert.deepEqual(issues,[])
}finally{await browser.close()}
