import {launch} from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const args=process.argv.slice(2)
const browser=await launch()
try{
  fs.mkdirSync('qa',{recursive:true})
  const page=await browser.newPage({viewport:{width:+args[0]||1280,height:+args[1]||720},deviceScaleFactor:1,reducedMotion:'reduce'})
  page.on('console',msg=>console.log(msg.type(),msg.text().slice(0,200)))
  page.on('pageerror',e=>console.error(e.stack?.slice(0,490)))
  await page.goto(pathToFileURL(path.resolve('dist/Via-Condor.html')).href)
  await page.waitForTimeout(500)
  await page.screenshot({path:'qa/'+(args[2]||'home')+'.png',timeout:20000})
  await page.keyboard.press('Space')
  await page.waitForTimeout(650)
  await page.screenshot({path:'qa/'+(args[2]||'home')+'-map.png',timeout:20000})
}finally{await browser.close()}
