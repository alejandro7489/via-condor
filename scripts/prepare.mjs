// Separated from the game and recorder. This one-use, loopback-only form is
// closed as soon as the key is handed to a fresh game server in this process.
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {createGameServer} from '../server.mjs'
const address=s=>'http://127.0.0.1:'+s.address().port
function welcome(token,demo){
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Vía Cóndor · Preparar partida</title><link rel="icon" href="data:,">
<style nonce="${token}">
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 80% 10%,#245957,#082e30 80%);color:#153b35;font:17px/1.45 "Segoe UI",sans-serif;min-height:100vh;display:grid;place-items:center;padding:20px}
main{width:min(490px,100%);background:#fff3d7;border-radius:24px;padding:clamp(20px,5vw,38px);box-shadow:0 6px #be8a53,0 20px 64px #00191985}
h1{font:700 44px/1.04 Georgia,serif;margin:12px 0 18px;letter-spacing:-2px}
b{font-size:12px;color:#a33d20;text-transform:uppercase;letter-spacing:2px}
label{display:block;font-weight:700}p{margin:0 0 20px}input,button{font:inherit;border-radius:12px;padding:14px;width:100%;border:2px solid #265654;display:block;margin:8px 0}
input{font-size:19px;color:#123934;background:#fffefa}button{background:#103c38;color:#fffaf0;cursor:pointer;font-weight:700;margin:14px 0}
button:disabled{background:#e8dcbf;color:#5f625a;border-color:transparent;cursor:default}
small{font-size:14px;color:#42554c;display:block}#status{font-size:14px;font-weight:600;min-height:20px;margin-bottom:9px}
button:focus-visible,input:focus-visible{outline:3px solid #bf501f;outline-offset:2px}svg{width:52px;margin-right:12px;vertical-align:middle}kbd{color:#254d43;font-size:15px;font-weight:700}
</style></head><body>
<main><b><svg viewBox="0 0 86 36" fill="#ba4926" aria-hidden="true"><path d="M1 2h22l15 10 5-6 5 6L63 2h22l-6 6H65L50 19l-7 11-7-11L21 8H7zm10 9h10l14 11-16-5zm64 0H65L51 22l16-5z"/></svg>${demo?'Preparar demo':'Preparar viaje'}</b>
<h1>Vía Cóndor</h1><p>Pega tu clave con <kbd>Ctrl + V</kbd> o con clic derecho y <strong>Pegar</strong>. Verás puntos mientras escribes.</p>
<label for="local">Clave de Presage</label>
<input type="password" id="local" autocomplete="off" autofocus maxlength="4096" autocorrect="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" placeholder="Pega aquí tu clave">
<div id="status" role="status">Cámara apagada · Grabación apagada</div>
<button type="button" id="launch" disabled>Abrir el juego →</button>
<small>La clave pasa a un proceso local en este equipo y el juego no la guarda en archivos. Cierra la consola al terminar. Tú decides cuándo activar la cámara y grabar.</small></main>
<script nonce="${token}">
const field=document.getElementById('local'),btn=document.getElementById('launch'),statusEl=document.getElementById('status')
field.oninput=()=>{btn.disabled=!field.value.trim();statusEl.textContent=btn.disabled?'Cámara apagada · Grabación apagada':'Clave recibida en este campo. Pulsa Abrir el juego.'}
field.onkeydown=e=>{if(e.key==='Enter'&&!btn.disabled){e.preventDefault();btn.click()}}
addEventListener('pagehide',()=>{field.value='';btn.disabled=true})
btn.onclick=async()=>{
  if(btn.disabled||!field.value.trim())return
  btn.disabled=true;field.disabled=true
  statusEl.textContent='Abriendo Vía Cóndor…'
  try{
    const pending=fetch('/start',{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',headers:{'X-Via-Setup':'${token}','Content-Type':'text/plain'},body:field.value.trim()})
    field.value=''
    const response=await pending
    if(!response.ok)throw Error()
    const url=new URL(await response.text())
    if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||url.username||url.password)throw Error()
    location.replace(url.href)
  }catch{field.value='';field.disabled=false;statusEl.textContent='Vuelve a abrir el lanzador si cerraste la consola.'}
}
</script></body></html>`
}
export async function setup({demo=true,lite=false,createGame=createGameServer}={}){
  const token=randomUUID()
  let busy=false,active=null
  const web=createServer(async (req,res)=>{
    const source=address(web)
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), display-capture=(), geolocation=()')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+token+"'; style-src 'nonce-"+token+"'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    const send=(status,data='',type='text/plain')=>{res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Connection':'close'});res.end(data)}
    if(req.headers.host!==source.slice(7)||busy)return send(403)
    if(req.method==='GET'&&req.url==='/')return send(200,welcome(token,demo),'text/html')
    if(req.method!=='POST'||req.url!=='/start'||req.headers.origin!==source||req.headers['x-via-setup']!==token||
      req.headers['content-type']!=='text/plain'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return send(403)
    const len=Number(req.headers['content-length'])
    if(!Number.isInteger(len)||len<1||len>4096)return send(400)
    busy=true
    const bytes=Buffer.alloc(len)
    try{
      let count=0
      for await(const chunk of req){chunk.copy(bytes,count);count+=chunk.length;chunk.fill(0)}
      if(count!==len||!bytes.toString('utf8').trim()||bytes.includes(0)||bytes.includes(10)||bytes.includes(13)){
        busy=false;return send(400)
      }
      active=createGame({key:bytes.toString('utf8').trim()})
      bytes.fill(0)
      active.server.listen(0,'127.0.0.1')
      await once(active.server,'listening')
      const target=address(active.server)+(lite?'/lite':demo?'/?demo=1&lang=en':'/')
      res.once('finish',()=>{clearTimeout(expires);web.close()})
      send(200,target)
    }catch{
      active?.close();active=null;busy=false
      if(!res.headersSent&&!res.destroyed)send(500)
    }finally{bytes.fill(0)}
  })
  web.requestTimeout=15000
  web.listen(0,'127.0.0.1')
  await once(web,'listening')
  const expires=setTimeout(()=>{web.close();web.closeAllConnections()},15*60*1000)
  expires.unref()
  return {url:address(web)+'/',close(){clearTimeout(expires);web.close();web.closeAllConnections();active?.close()}}
}
export async function prepare(demo,lite=false){
  const local=await setup({demo,lite})
  console.log('  Pega la clave SOLO en el campo privado del navegador. La camara sigue apagada.')
  console.log('  Si la pagina no se abre, copia esta direccion en Chrome:\\n\\n  '+local.url)
  console.log('\\n  Deja esta consola abierta y cierrala al terminar. Ctrl+C para salir.')
  for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>local.close())
  if(process.platform==='win32'){
    const chrome=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean)
      .map(base=>join(base,'Google','Chrome','Application','chrome.exe')).find(p=>existsSync(p))
    const run=chrome?spawn(chrome,['--new-window',local.url],{stdio:'ignore',detached:true,windowsHide:false}):
      spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command','Start-Process -FilePath $env:VIA_GAME_URL'],
        {env:{...process.env,VIA_GAME_URL:local.url},stdio:'ignore',windowsHide:true})
    run.once('error',()=>console.log('  Abre la direccion indicada arriba en Chrome.'));run.unref()
  }
}
