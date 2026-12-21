import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import path from 'node:path'
import {shortest,lines} from '../src/railway.js'
const browser=await launch()
const page=await browser.newPage({viewport:{width:873,height:537},reducedMotion:'reduce',locale:'es-PE'})
const issues=[]
page.setDefaultTimeout(60000)
page.on('pageerror',e=>{issues.push(e.message);console.log(e.message)})
page.on('request',req=>{if(/^https?:/.test(req.url()))issues.push('external resource')})
const go=x=>page.locator('[data-go="'+x+'"]').first()
const click=async x=>{await go(x).click()}
const press=async key=>{await page.keyboard.press(key||'Space')}
const img=async name=>{if(process.argv.includes('--shots')||['album','route-3','debug'].includes(name))await page.screenshot({path:'qa/'+name+'.png'})}
try{
  mkdirSync('qa',{recursive:true})
  await page.goto(pathToFileURL(path.resolve('dist/Via-Condor.html')).href)
  await click('sound')
  await click('lang')
  assert.equal(await page.locator('html').getAttribute('lang'),'en')
  await click('help');await img('help')
  await press('Escape')
  await click('camera')
  await page.getByText('Camera off',{exact:true}).waitFor()
  await press('Escape')
  await click('prefs')
  await click('manual')
  console.log('Manual switch enabled',await go('manual').getAttribute('aria-checked'))
  await press('Escape')
  await press()
  await go('pick').waitFor()
  await page.waitForTimeout(1300)
  assert.match(await page.locator('.driveTip').innerText(),/Tap to cycle/)
  console.log('Ready for input')
  await press()
  assert.match(await go('pick').innerText(),/Tower/i)
  await page.keyboard.down('Space')
  await page.waitForTimeout(900)
  await page.keyboard.up('Space')
  await page.locator('[data-go="undo"]:enabled').waitFor()
  await click('undo')
  await go('pick').waitFor()
  assert.match(await go('pick').innerText(),/Bloom/i)
  await click('pause')
  await click('prefs');await click('manual')
  await click('speed-3')
  await click('contrast')
  await img('settings')
  await click('contrast')
  await press('Escape')
  await press('Escape')
  let at='lago',moves=0
  for(const l of lines){
    await go('pick').waitFor()
    if(l.id===2||l.id>=3)await img('route-'+l.id)
    const seq=shortest(at,l.mail,l.closed)
    console.log('Leg',l.id+1,at,seq)
    for(const town of seq){
      await go('pick').waitFor()
      if(moves===0)await press()
      else if(moves===1){
        await click('hint')
        await page.locator('.pin.hinted').waitFor()
        await click('to-'+town)
      }else await click('to-'+town)
      at=town;moves++
    }
    await page.locator('.postcard').waitFor()
    await page.getByText('Perfect route',{exact:false}).first().waitFor()
    if(!l.id)await img('postcard')
    await page.waitForTimeout(450)
    await press()
    console.log('Leaving stamp',l.id+1,(await page.locator('body').innerText()).slice(0,47).replaceAll('\n',' '))
  }
  await page.locator('.album').waitFor()
  assert.equal(await page.locator('.stamps .stamp').count(),5)
  assert.equal(await page.locator('.stamps .ico').count(),5)
  await img('album')
  await click('home')
  await go('begin').waitFor()
  assert.deepEqual(issues,[])
  console.log('Completed',moves,'moves, plus manual detour + undo, 5 stamps and return home')
} catch(error){console.log(await page.locator('body').innerText().catch(()=>''));await img('debug');throw error}
finally{await browser.close()}
