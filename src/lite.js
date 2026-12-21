// A small, real-time companion view. Only this canvas is recorded. No WebGL,
// screen capture, microphone, face preview, sample history or mock source.
import {Controller} from './link.js'
import {SmileSwitch} from './gesture.js'
import {guidance,sensorErrors} from './guidance.js'
import {wings} from './art.js'
import {Journey} from './railway.js'
document.title='Vía Cóndor · Prueba ligera'
const $=id=>document.getElementById(id)
$('app').innerHTML=`<header>${wings} Vía Cóndor · Prueba ligera</header>
<main><section><h1>Tres sonrisas, un viaje</h1>
<p>Un tablero ligero del juego. Sin compartir pantalla ni abrir el mapa 3D.</p>
<div id="place"></div>
<div role="status" aria-live="polite"><p id="note">Cámara apagada</p><p id="detail">Deja solo tu cara ante la cámara con luz de frente. No hace falta que te veas.</p></div></section>
<aside><b id="state">Una toma privada</b><p id="instructions">Primero relaja el rostro, sonríe y vuelve a relajarte para calibrar. Luego sonríe tres veces, descansando entre cada gesto.</p>
<small id="consent">Al iniciar, el SDK de Presage usa la cámara del equipo para medir el gesto. Se conecta a Presage para autenticación y servicio. La telemetría está desactivada. Puede consumir créditos. Solo se graba el tablero con los porcentajes visibles y las órdenes en un WebM local. Sin imagen de tu cara, micrófono ni escritorio. Nadie lo recibe automáticamente. Puedes borrarlo en Descargas. Detén con Esc, al ocultar la pestaña o después de 90 s.</small>
<button type="button" id="go" disabled>Acepto e inicio la prueba</button>
<a id="save" hidden>Guardar el video local</a><small id="message"></small></aside></main>`
const c=$('world'),ctx=c.getContext('2d',{alpha:false})
$('place').append(c);c.width=960;c.height=540
const link=new Controller()
let sw,game,validation=0,raw=null,action=0,at=0,last=0,position=0
let rec=null,stream=null,saved='',timer=0,active=false,closing=false,parts=[]
let finished=false,ending=0,error='',rolling=false,timeout=0
const color={cream:'#fff1d0',gold:'#ffce63',ink:'#0d3534',teal:'#83ecd1'}
const safe=v=>Math.max(0,Math.min(1,v))
function block(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
function text(s,x,y,size,fill=color.cream,font='DM Sans',weight=700,align='left'){
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=fill
  ctx.font=weight+' '+size+'px "'+font+'", sans-serif';ctx.fillText(s,x,y)
}
function segment(x,y,x2,y2,w,fill){
  ctx.strokeStyle=fill;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()
}
function disc(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function note(title,more){
  if($('note').textContent!==title)$('note').textContent=title
  if($('detail').textContent!==more)$('detail').textContent=more
}
function train(x,y){
  ctx.save();ctx.translate(x,y)
  block(-52,-23,92,37,7,'#b84927')
  block(-51,-53,40,47,4,'#983923');block(-59,-59,56,10,4,color.ink)
  block(-43,-46,24,19,3,'#fff0ba')
  block(-15,-30,53,34,7,'#155c52');block(14,-51,13,28,1,color.ink);block(10,-54,21,9,3,color.ink)
  block(-55,2,105,8,2,'#e97c38');disc(38,-13,8,color.gold)
  for(const dx of [-35,-5,25]){disc(dx,13,13,color.ink);disc(dx,13,7,'#e28f34')}
  ctx.restore()
}
function draw(now){
  const valid=sw?.check(now)&&raw!=null
  const phase=sw?.phase
  const advance=Math.min(.18,Math.max(0,(now-last)/1000))
  const dt=active?advance:0
  last=now
  if(active&&rolling&&valid)position=Math.min(1,position+dt*(action===3?.34:(.78-position)*.55))
  if(action===3&&position>=1&&game.phase==='moving')game.arrive()
  let sub='Camera off',title='The smile switch',es='Cámara apagada',detail='Cuando aceptes, solo se grabará este tablero.'
  if(active){
    if(!valid){sub=guidance(validation,true);title='Waiting for a signal';es=guidance(validation,false);detail='El tren espera. Al recuperar la señal, vuelve a relajar el rostro.'}
    else if(phase==='rest'){title='A relaxed face';sub='Calibrating · 1 / 3';es='Relaja el rostro';detail='Mantén la cara de frente, sin sonreír, un momento.'}
    else if(phase==='smile'){title='A comfortable smile';sub='Calibrating · 2 / 3';es='Sonríe para calibrar';detail='Mantén una sonrisa cómoda hasta completar el círculo.'}
    else if(phase==='release'){title='Release to begin';sub='Calibrating · 3 / 3';es='Ahora relaja el gesto';detail='Enseguida comienza el viaje.'}
    else {
      title=['Choose Bloom','Train departing','Train stopped','Back in motion'][action]
      if(position>=1)title='Arrived at Bloom'
      const ready=sw.armed,hold=sw.candidate!=null
      es=action===3?'Viaje listo. Ya puedes descansar.':!ready?'Relaja el rostro':hold?'Mantén la sonrisa':['Sonríe para ir a Flor','Sonríe para detenerte','Sonríe para continuar'][action]
      detail=action===3?'La cámara se apagará automáticamente.':!ready?'El control se prepara para la siguiente orden.':'Una sonrisa sostenida activa una sola orden.'
      sub=action===3?'Three distinct commands':!ready?'Waiting for release':hold?'Holding the choice':['Smile to choose','Smile to stop','Smile to resume'][action]
    }
    note(es,detail)
  }
  const gradient=ctx.createLinearGradient(0,0,940,500)
  gradient.addColorStop(0,'#092e30');gradient.addColorStop(1,'#185451')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,c.width,c.height)
  text('Vía Cóndor',46,51,36,color.cream,'Fraunces',850)
  text('PRESAGE   /   SMARTSPECTRA 3.5',913,50,23,color.gold,'Barlow Condensed',700,'right')
  segment(47,91,912,91,2,'#6a8d7b')
  block(40,115,296,383,23,'#062b2ae0')
  text('EXPRESSION',188,158,25,color.teal,'Barlow Condensed',700,'center')
  disc(188,294,98,'#124e49');disc(188,294,84,'#082b2c')
  if(valid&&sw.progress>0){
    ctx.beginPath();ctx.arc(188,294,91,-Math.PI/2,-Math.PI/2+Math.PI*2*safe(sw.progress))
    ctx.strokeStyle=color.gold;ctx.lineWidth=14;ctx.lineCap='round';ctx.stroke()
  }
  text(valid?Math.round(raw*100)+'%':'—',188,292,56,color.cream,'DM Sans',850,'center')
  disc(93,449,7,!active?'#7c9794':valid?color.teal:'#f0a24f')
  text(!active?'Camera off':valid?'Live signal':'Tracking',114,450,24,color.cream)
  text(title,375,165,40,color.cream,'Fraunces',780)
  text(sub,376,217,27,color.gold,'DM Sans',620)
  block(378,263,535,140,14,'#82b7a2')
  ctx.save();ctx.beginPath();ctx.roundRect(378,263,535,140,14);ctx.clip()
  disc(782,280,34,'#fff3be')
  for(let j=0;j<2;j++){
    ctx.fillStyle=j?'#46806e':'#6c9588';ctx.beginPath();ctx.moveTo(340,420)
    for(let i=0;i<13;i++)ctx.lineTo(344+51*i,324+j*30+Math.sin(i*2.8+j*3)*40)
    ctx.lineTo(980,420);ctx.fill()
  }
  block(367,364,590,51,0,'#d29b62');segment(396,360,892,360,8,'#66412d')
  for(let i=0;i<24;i++)segment(391+i*22,372,391+i*22,383,4,'#9c6645')
  train(455+position*378,333)
  ctx.restore()
  text('Lake',380,429,21);text('Bloom',911,429,21,color.cream,'DM Sans',700,'right')
  for(let i=0;i<3;i++){
    const x=379+i*183,ok=i<action
    block(x,458,164,42,12,ok?color.gold:'#113331')
    text(['1   Choose','2   Stop','3   Resume'][i],x+82,479,22,ok?color.ink:color.cream,'DM Sans',740,'center')
  }
}
const mime=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x))
function release(){
  link.end()
  clearInterval(timer);clearTimeout(timeout)
  stream?.getTracks().forEach(t=>t.stop());stream=null
  raw=null;sw=null;game=null;validation=0;action=0;position=0;rolling=false;last=0
}
function resetUI(){
  closing=false
  $('state').textContent='Cámara apagada'
  $('go').textContent='Repetir la prueba'
  $('go').disabled=false;$('go').classList.remove('stop')
  $('consent').hidden=false
  draw(performance.now())
}
function stop(why=''){
  if(!active||closing)return
  closing=true;active=false
  const good=finished||action>=1
  const completed=finished
  const err=sensorErrors[why]?.[0]||why
  const movie=rec;rec=null
  if(movie){
    movie.onstop=()=>{
      if(good&&parts.length&&!err){
        const blob=new Blob(parts,{type:mime})
        if(saved)URL.revokeObjectURL(saved)
        saved=URL.createObjectURL(blob)
        const a=$('save')
        a.href=saved;a.download='Via-Condor-Senal-'+Date.now()+'.webm';a.hidden=false
        a.textContent='Guardar el video local'
        note(completed?'Tres órdenes registradas':'Prueba parcial guardada','Cámara apagada. Solo se conserva el tablero hasta que cierres esta pestaña.')
        $('instructions').textContent='Pulsa Guardar el video local para descargar el WebM. Cierra la consola cuando termines.'
        $('message').textContent=''
      }else{
        $('message').textContent=err||'No se guardó ningún archivo. Puedes intentarlo de nuevo.'
        note('Cámara apagada','Para la prueba hace falta al menos un gesto después de calibrar.')
      }
      parts=[];resetUI()
    }
    if(movie.state!=='inactive')movie.stop()
    else movie.onstop()
  }else{
    $('message').textContent=err;resetUI();note('Cámara apagada','Inténtalo en una versión reciente de Chrome.')
  }
  release()
}
function frame(){
  if(!active)return
  const t=performance.now()
  if(ending&&t-ending>=3200){finished=true;stop();return}
  draw(t)
}
async function start(){
  if(active){stop();return}
  if(closing||document.hidden||link.state!=='available')return
  if(saved){URL.revokeObjectURL(saved);saved=''}
  $('save').hidden=true;$('save').removeAttribute('href')
  parts=[];sw=new SmileSwitch(300,.65);game=new Journey()
  active=true;finished=false;at=last=performance.now();action=0;position=0;ending=0;rolling=false;validation=0;raw=null
  $('state').textContent='Solo se graba el tablero'
  $('go').textContent='Detener cámara';$('go').classList.add('stop')
  $('consent').hidden=true;$('instructions').textContent='Sigue el texto debajo del tablero. La cámara se detendrá al completar tres órdenes, al salir o al pulsar Esc.'
  $('message').textContent=''
  try{
    draw(at)
    stream=c.captureStream(12)
    rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1600000})
    rec.ondataavailable=e=>{if(e.data?.size)parts.push(e.data)}
    rec.onerror=()=>stop('La grabación local se interrumpió.')
    rec.start(1000)
  }catch{stop('Grabación no disponible. Prueba con Chrome de escritorio.');return}
  timer=setInterval(frame,1000/15)
  timeout=setTimeout(()=>stop(),90000)
  link.open((s,t)=>{
    if(!active||!sw)return
    raw=[1,2,3,4,5,6,12,13,14,15,16,17].includes(validation)?null:s
    const event=sw.input(raw,t)
    if(event==='retry')sw=new SmileSwitch(300,.65)
    if(event==='press'&&action<3){
      action++
      if(action===1){game.choose('flor');rolling=true}
      if(action===2)rolling=false
      if(action===3){rolling=true;ending=t}
    }
  },why=>stop(why),{validation:n=>{validation=n;if([1,2,3,4,5,6,12,13,14,15,16,17].includes(n))sw?.invalidate()}})
}
$('go').onclick=start
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',()=>{stop();if(saved)URL.revokeObjectURL(saved)})
window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()})
document.fonts.ready.then(()=>draw(performance.now()))
link.detect().then(()=>{
  $('go').disabled=!(link.state==='available'&&mime&&c.captureStream)
  if($('go').disabled)$('message').textContent='Abre Prueba-ligera.cmd en Chrome de escritorio para usar el tablero.'
})
