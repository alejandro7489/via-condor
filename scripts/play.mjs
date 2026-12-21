// The Windows form runs as a local child and sends the text to the parent
// via an anonymous pipe. No PowerShell interpolation of the user's key.
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createGameServer } from '../server.mjs'
import { winForm } from './private-field.mjs'
function readInForm(){
  return new Promise((resolve,reject)=>{
    const prompt=spawn('powershell.exe',['-NoProfile','-NonInteractive','-STA','-Command',winForm],{
      windowsHide:true,stdio:['ignore','pipe','ignore']
    })
    const chunks=[]
    prompt.stdout.on('data',data=>chunks.push(data))
    prompt.once('error',()=>reject(Error('No se pudo abrir la ventana local.')))
    prompt.once('close',code=>{
      if(code!==0)return reject(Error('No se pudo iniciar el formulario.'))
      const bytes=Buffer.concat(chunks)
      const key=bytes.toString('utf8').replace(/^\uFEFF/,'').trim()
      bytes.fill(0)
      for(const b of chunks)b.fill(0)
      resolve(key)
    })
  })
}
async function terminal(){
  if(!process.stdin.isTTY)throw Error('Interactive terminal required.')
  const quiet=new Writable({write(_chunk,_encoding,done){done()}})
  const rl=createInterface({input:process.stdin,output:quiet,terminal:true,historySize:0})
  console.log('  Paste your Presage key, then press Enter. The input is hidden.\n')
  process.stdout.write('  API key > ')
  rl.once('SIGINT',()=>{rl.close();process.exit(0)})
  return new Promise(r=>rl.question('',s=>{rl.close();r(s.trim())}))
}
async function play(){
  if(!existsSync(new URL('../controller/node_modules/@smartspectra/node-sdk/package.json',import.meta.url)))throw Error('Falta el SDK de Presage. Consulta README.md.')
  console.log('\n  VIA CONDOR   /   SmartSpectra 3.5  /  Solo en este equipo\n')
  if(process.argv.includes('--demo')||process.argv.includes('--lite')){
    const {prepare}=await import('./prepare.mjs')
    await prepare(true,process.argv.includes('--lite'))
    return
  }
  const gui=process.platform==='win32'&&!process.argv.includes('--terminal')
  if(gui)console.log('  Usa la ventana de Via Condor. No pegues la clave en esta consola.')
  const key=gui?await readInForm():await terminal()
  if(!key)return
  const game=createGameServer({key})
  game.server.listen(0,'127.0.0.1',()=>{
    const base='http://127.0.0.1:'+game.server.address().port
    const link=base+(process.argv.includes('--check')?'/check':'/')
    console.log('\n  Prueba   '+base+'/check')
    console.log('  Juego    '+base+'/')
    console.log('  No cierres esta ventana durante la prueba. Ctrl+C para terminar.')
    if(process.platform==='win32'){
      const launch=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command','Start-Process -FilePath $env:VIA_GAME_URL'],{
        env:{...process.env,VIA_GAME_URL:link},stdio:'ignore',windowsHide:true})
      launch.on('error',()=>console.log('  Abre en tu navegador '+link))
    }
  })
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{game.close();process.exitCode=0})
}
play().catch(e=>{console.error(e.message);process.exitCode=1})
