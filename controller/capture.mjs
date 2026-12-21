// Spawned only by the loopback server after an explicit, per-visit consent action.
// Not an executable camera utility. Refuse standalone invocation and idle forks.
let session,stopping=false
async function stop(){
  if(stopping)return
  stopping=true
  try{await session?.stop()}catch{}finally{process.exit(0)}
}
if(!process.send)process.exit(1)
process.once('disconnect',stop)
process.once('SIGTERM',stop)
const idle=setTimeout(stop,10000)
process.on('message',async packet=>{
  if(packet==='stop')return stop()
  if(!packet?.approved||!packet.key||session||stopping)return
  clearTimeout(idle)
  try {
    const {makeSession}=await import('./session.mjs')
    if(stopping||!process.connected)return
    session=makeSession(m=>{
      if(!process.connected)return
      process.send(m)
      if(m.error)stop()
    },packet.key,undefined,packet.eyes===true,packet.alt===true)
    session.start()
  }catch{
    if(process.connected)process.send({error:'sensor'})
    stop()
  }
})
