// A loopback-only origin serves one bundled page. No directory listing, external
// URLs, persistence, query-string secrets or browser access to the API key.
import {createServer} from 'node:http'
import {fork} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const sdkInstalled=existsSync(new URL('./controller/node_modules/@smartspectra/node-sdk/package.json',import.meta.url))
const bundle=new URL('./dist/Via-Condor.html',import.meta.url)
function nativeProcess(){
  const env={}
  for(const [name,value] of Object.entries(process.env)){
    if(/^(Path|SystemRoot|WINDIR|APPDATA|LOCALAPPDATA|ProgramData|TMP|TEMP|USERPROFILE|HOME|LANG|SystemDrive|LD_LIBRARY_PATH)$/i.test(name))env[name]=value
  }
  return fork(fileURLToPath(new URL('./controller/capture.mjs',import.meta.url)),[],{
    stdio:['ignore','ignore','ignore','ipc'],env,execArgv:[],windowsHide:true
  })
}
export function createGameServer({key='',installed=sdkInstalled,makeWorker=nativeProcess,html}={}){
  const available=!!(installed&&key)
  let active=null
  const server=createServer((req,res)=>{
    const host='127.0.0.1:'+server.address().port
    const end=(status,type,data='')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(data)
    }
    const refuse=(code=403)=>end(code,'text/plain','Unavailable')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    if(req.headers.host!==host)return refuse()
    // Language and opt-in recorder flags belong to the page, never the API.
    const pagePath=req.url.split('?',1)[0]
    if(req.method==='GET' && pagePath==='/') {
      if(!html&&!existsSync(bundle))return end(503,'text/plain','Run npm run build first.')
      return end(200,'text/html',html??readFileSync(bundle))
    }
    if(req.method==='GET'&&['/check','/lite'].includes(pagePath)){
      const f=new URL(pagePath==='/check'?'./dist/check.html':'./dist/lite.html',import.meta.url)
      if(!existsSync(f))return refuse(404)
      return end(200,'text/html',readFileSync(f))
    }
    if(req.method==='GET'&&req.url==='/controller'){
      return end(200,'application/json',JSON.stringify({installed,available}))
    }
    if(req.url!=='/signal'||req.method!=='POST')return refuse(404)
    if(req.headers.origin!=='http://'+host||req.headers['x-via-consent']!=='one-session' ||
       (req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return refuse()
    if(!available)return refuse(412)
    if(active)return refuse(409)
    res.writeHead(200,{'Content-Type':'application/x-ndjson','Connection':'close'})
    res.flushHeaders()
    let worker
    try{worker=makeWorker()}catch{res.end('{"error":"sensor"}\n');return}
    let closed=false
    const stop=()=>{
      if(closed)return
      closed=true
      clearInterval(tick);clearTimeout(limit)
      if(!res.destroyed&&!res.writableEnded)res.end()
      if(worker.connected)worker.send('stop',()=>{})
      const killer=setTimeout(()=>{if(worker.exitCode===null&&!worker.killed)worker.kill()},2500)
      killer.unref()
    }
    const alternate=req.headers['x-via-alternate']==='on'
    const tick=setInterval(()=>{if(!closed)res.write('\n')},900)
    const limit=setTimeout(()=>{if(!closed)res.write('{"error":"time"}\n');stop()},12*60*1000)
    active=stop
    res.once('close',stop)
    worker.on('message',msg=>{
      if(closed)return
      if(msg.error){res.write(JSON.stringify({error:msg.error})+'\n');stop();return}
      if(msg.blink===true)res.write('{"blink":true}\n')
      if(Number.isInteger(msg.validation))res.write(JSON.stringify({validation:msg.validation})+'\n')
      if(msg.score===null||Number.isFinite(msg.score))res.write(JSON.stringify({score:msg.score,...(alternate&&Number.isFinite(msg.extra)?{extra:msg.extra}:{})})+'\n')
    })
    const finish=()=>{if(!closed)res.write('{"error":"sensor"}\n');stop();if(active===stop)active=null}
    worker.once('exit',finish)
    worker.once('error',finish)
    worker.send({approved:true,key,...(req.headers['x-via-blink']==='on'?{eyes:true}:{}),...(alternate?{alt:true}:{})})
  })
  return {server,close(){active?.();server.close();server.closeAllConnections()}}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const localConfig=new URL('./.env',import.meta.url)
  if(existsSync(localConfig))process.loadEnvFile(fileURLToPath(localConfig))
  const game=createGameServer({key:process.env.SMARTSPECTRA_API_KEY?.trim()||''})
  game.server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port in use. Set PORT to a different local port.':'Unable to start the local game.');process.exitCode=1})
  game.server.listen(Number(process.env.PORT||4217),'127.0.0.1',()=>{
    console.log('Vía Cóndor    http://127.0.0.1:'+game.server.address().port+'/')
    console.log('Camera off. Open the address above to play. Ctrl+C to stop.')
  })
  for(const event of ['SIGINT','SIGTERM'])process.once(event,()=>game.close())
}
