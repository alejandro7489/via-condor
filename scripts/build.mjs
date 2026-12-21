import { build } from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const file=p=>path.join(root,p)
const read=p=>readFile(file(p),'utf8')
const compile=entry=>build({absWorkingDir:root,entryPoints:['src/'+entry+'.js'],bundle:true,minify:true,legalComments:'inline',target:['chrome115','safari16','firefox116'],write:false,format:'iife',charset:'utf8'})
const fonts=[
  ['Fraunces','@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2','100 900'],
  ['DM Sans','@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','100 1000'],
  ['Barlow Condensed','@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2','700']
]
let blocks=''
for(const [name,url,weight] of fonts){
  const body=await readFile(file('node_modules/'+url),'base64')
  blocks+="@font-face{font-family:'"+name+"';font-weight:"+weight+";font-display:swap;src:url(data:font/woff2;base64,"+body+") format('woff2')}\n"
}
const licenses=await Promise.all(['three','@fontsource-variable/fraunces','@fontsource-variable/dm-sans','@fontsource/barlow-condensed'].map(p=>read('node_modules/'+p+'/LICENSE')))
for(const [entry,css,output] of [['main','style','Via-Condor'],['check','check','check'],['lite','lite','lite']]){
const main=await compile(entry)
const html=(await read('src/template.html')).replace('/* STYLE */',()=>blocks)
const page=html.replace('/* UI */',await read('src/'+css+'.css')).replace('/* GAME */',()=>main.outputFiles[0].text.replaceAll('</script','<\\/script'))
const out=page+'\n<!--\n'+licenses.join('\n\n').replaceAll('-->','')+'\n-->\n'
await mkdir(file('dist'),{recursive:true})
await writeFile(file('dist/'+output+'.html'),out)
console.log(output+' · '+(Buffer.byteLength(out)/1024).toFixed(1)+' KiB')
}
