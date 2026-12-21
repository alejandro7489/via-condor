// Optional demo-only tool. A recording is never requested in the regular game.
// Refuse screen/window sharing and any tab whose handle is not this exact document.
export function installRecorder({notify,onStart,onStop}){
  if(location.hostname!=='127.0.0.1'||new URLSearchParams(location.search).get('demo')!=='1')return
  const mount=document.createElement('div')
  mount.id='capturePanel'
  const button=document.createElement('button')
  button.type='button';button.className='recordBtn';button.textContent='Record this tab'
  button.title='Only this game tab. No camera preview, system audio or microphone. Press R to stop.'
  mount.append(button)
  document.body.append(mount)
  let recorder=null,stream=null,timer=null,started=0
  const md=navigator.mediaDevices
  if(!md?.getDisplayMedia||!md?.setCaptureHandleConfig||!window.MediaRecorder){
    button.textContent='Open in desktop Chrome to record';button.disabled=true;return
  }
  const handle='via-condor-'+crypto.randomUUID()
  md.setCaptureHandleConfig({exposeOrigin:true,permittedOrigins:[location.origin],handle})
  function clean(){
    clearInterval(timer)
    stream?.getTracks().forEach(t=>t.stop())
    stream=null
    mount.classList.remove('running')
    button.textContent='Record this tab'
    button.disabled=false
  }
  function stop(){
    if(recorder?.state==='recording')recorder.stop()
    recorder=null;clean();onStop?.()
  }
  function endOfRecording(parts,type){
    if(!parts.length){notify('No video was saved.');return}
    const url=URL.createObjectURL(new Blob(parts,{type}))
    const a=document.createElement('a')
    a.href=url;a.download='Via-Condor-Live-'+Date.now()+'.webm'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    notify('Recording finished. Check your local downloads.')
  }
  async function begin(){
    if(recorder)return stop()
    if(button.disabled||document.hidden)return
    button.disabled=true
    try{
      stream=await md.getDisplayMedia({
        audio:false,video:{frameRate:{ideal:30,max:30},width:{ideal:1920},height:{ideal:1080}},
        preferCurrentTab:true, selfBrowserSurface:'include',surfaceSwitching:'exclude',
        monitorTypeSurfaces:'exclude',systemAudio:'exclude'
      })
      const track=stream.getVideoTracks()[0]
      function ownTab(){
        const token=track.getCaptureHandle?.()
        return track.getSettings().displaySurface==='browser'&&token?.origin===location.origin&&token?.handle===handle
      }
      if(!ownTab()){clean();notify('Choose the Vía Cóndor tab. No recording started.');return}
      track.addEventListener('capturehandlechange',()=>{if(!ownTab())stop()})
      track.addEventListener('ended',stop,{once:true})
      const type=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
      if(!type)throw Error('WebM unavailable')
      recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:6000000})
      const parts=[]
      recorder.ondataavailable=e=>{if(e.data?.size)parts.push(e.data)}
      recorder.onstop=()=>endOfRecording(parts,type)
      recorder.onerror=()=>{stop();notify('Recording interrupted.')}
      recorder.start(1000);started=performance.now();onStart?.()
      mount.classList.add('running');button.disabled=false
      button.textContent='Stop · R'
      timer=setInterval(()=>{
        const t=Math.floor((performance.now()-started)/1000)
        button.textContent='Stop · R · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
        if(t>=120)stop()
      },500)
    }catch{clean();notify('Recording cancelled or unavailable.')}
  }
  button.addEventListener('click',begin)
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyR'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&recorder){e.preventDefault();stop()}
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&recorder)stop()})
  window.addEventListener('pagehide',()=>{if(recorder)stop()})
}
