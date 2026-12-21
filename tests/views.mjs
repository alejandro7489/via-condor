// Render a deterministic contact sheet at actual positions on the ten routes.
import {build} from 'esbuild'
import {launch} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const output=process.argv[2]||'angles',w=+(process.argv[3]||423),h=Math.round(w*.5625)
const shots=process.argv[4]?JSON.parse(process.argv[4]):[
  [0,0,0,'cinema',.15],[0,0,0,'cinema',.52],[0,0,0,'cinema',.83],
  [1,1,0,'cab',.48],[1,2,0,'cab',.48],[1,6,1,'cab',.47],
  [2,9,0,'tracking',.52],[3,3,1,'cinema',.53],[4,4,1,'tracking',.51],
  [1,1,1,'soar',.47],[3,8,1,'soar',.51],[4,0,0,'cinema',.48]
]
const js=await build({stdin:{resolveDir:process.cwd(),contents:
  "import {world} from './src/world.js'; import {Journey,tracks} from './src/railway.js';"+
  "const canvas=document.querySelector('canvas');const v=world(canvas); v.lighten();"+
  "window.draw=([level,id,rev,mode,t])=>{const game=new Journey(level);v.mode=mode;v.map(game,false);v.ride({id,reverse:!!rev,to:tracks[id][rev?0:1]},()=>{});v.frame(t*(4.28+1.16));return canvas.toDataURL('image/png')}"},
  bundle:true,minify:true,write:false})
mkdirSync('qa',{recursive:true})
const p=path.resolve('qa/angles.html')
writeFileSync(p,'<!doctype html><html><body style="margin:0"><canvas style="width:'+w+'px;height:'+h+'px"></canvas><script>'+js.outputFiles[0].text+'</script></body></html>')
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:w,height:h}})
  page.on('pageerror',e=>console.log(e.message.slice(0,320)))
  await page.goto(pathToFileURL(p).href,{timeout:90000})
  const urls=[]
  for(const s of shots){
    const url=await page.evaluate(s=>window.draw(s),s)
    urls.push(url)
    if(w>=720||process.argv.includes('--files'))writeFileSync('qa/'+output+'-'+urls.length+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
  if(urls.length>1){
    const url=await page.evaluate(async ({urls,w,h})=>{
      const dest=document.createElement('canvas')
      dest.width=w*3;dest.height=h*Math.ceil(urls.length/3)
      for(const [i,url] of urls.entries()){
        const img=new Image();img.src=url;await img.decode()
        dest.getContext('2d').drawImage(img,i%3*w,Math.floor(i/3)*h,w,h)
      }
      return dest.toDataURL('image/png')
    },{urls,w,h})
    writeFileSync('qa/'+output+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
  console.log(shots.length+' frames rendered.')
}finally{await browser.close()}
