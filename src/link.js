// Controller requests never leave loopback. A file:// build is fully playable
// without a server and cannot request a camera, even if a local server exists.
export const local=location.protocol==='http:'&&location.hostname==='127.0.0.1'
export class Controller {
  constructor(){this.state=local?'checking':'file';this.session=null}
  async detect(){
    if(!local)return
    try{
      const r=await fetch('/controller',{signal:AbortSignal.timeout(2100),cache:'no-store'})
      if(!r.ok)throw Error()
      const {installed,available}=await r.json()
      this.state=available?'available':installed?'key':'sdk'
    }catch{this.state='file'}
  }
  get active(){return !!this.session}
  end(){
    this.session?.abort()
    this.session=null
    clearTimeout(this.watchdog)
  }
  async open(sample,error,{eyes=false,alt=false,blink=()=>{},validation=()=>{}}={}){
    if(!local||this.state!=='available'||this.active)return
    const token=new AbortController()
    this.session=token
    const fail=why=>{
      if(this.session!==token)return
      this.end()
      error(why)
    }
    this.watchdog=setTimeout(()=>fail('timeout'),25000)
    try{
      const res=await fetch('/signal',{method:'POST',headers:{'X-Via-Consent':'one-session','X-Via-Blink':eyes?'on':'off','X-Via-Alternate':alt?'on':'off'},signal:token.signal})
      if(!res.ok)return fail(res.status===409?'busy':'sensor')
      const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buf=''
      while(this.session===token){
        const {done,value}=await reader.read()
        if(done)return fail('sensor')
        if(this.session!==token)return
        buf+=value
        let i
        while((i=buf.indexOf('\n'))>=0){
          const line=buf.slice(0,i);buf=buf.slice(i+1)
          if(!line.trim())continue
          const msg=JSON.parse(line)
          if(msg.error)return fail(msg.error)
          if(msg.blink===true&&eyes)blink(performance.now())
          if('validation' in msg)validation(msg.validation)
          if('score' in msg){
            clearTimeout(this.watchdog)
            if(this.session!==token)return
            sample(msg.score,performance.now(),alt?msg.extra:null)
          }
        }
      }
    }catch{fail('sensor')}
  }
}
