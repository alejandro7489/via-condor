import { Controller } from './link.js'
import { SmileSwitch } from './gesture.js'
import { sensorErrors,guidance,consent } from './guidance.js'
import {wings,icon} from './art.js'
const en=new URLSearchParams(location.search).get('lang')==='en',T=(es,enText)=>en?enText:es
document.documentElement.lang=en?'en':'es'
document.title=T('Prueba de señal','Signal check')+' · Vía Cóndor'
const $=id=>document.getElementById(id)
const controller=new Controller()
let sw=null,count=0,fault='',code=0,score=null,acquired=false,lost=false,blink=0
let started=0,lastValid=0,validations=0
$('app').innerHTML=`<header><span>${wings} Vía Cóndor</span><a href="${en?'?lang=es':'?lang=en'}">${en?'ES':'EN'}</a></header>
<main><section class="screen"><div class="mini">PRESAGE &nbsp; / &nbsp; SMARTSPECTRA 3.5</div>
<h1>${T('Prueba de señal','Signal check')}</h1>
<div class="ring" id="ring"><div>${icon('smile')}<strong id="percent">—</strong><span>EXPRESSION</span></div></div>
<h2 id="state" aria-live="polite"></h2><p id="guide"></p>
<div class="stats"><div><b id="edges">0</b>${T('Selecciones','Selections')}</div>
<div><b id="blinks">0</b>${T('Pausas al parpadear','Blink pauses')}</div>
<div><b id="lost">—</b>${T('Pérdida bloqueada','Loss blocked')}</div></div>
</section>
<section class="control">
<div class="mini">${T('01  /  CONTROLES','01  /  CONTROLS')}</div>
<label for="threshold">${T('Umbral calibrado','Calibrated threshold')}<output id="tval"></output></label>
<input type="range" id="threshold" min="35" max="90" value="65" step="5">
<label for="hold">${T('Duración del gesto','Gesture duration')}<output id="hval"></output></label>
<input type="range" id="hold" min="180" max="1000" value="300" step="20">
<label class="opt"><input id="eyes" type="checkbox"> ${T('Pausa opcional al parpadear','Optional blink pause')}</label>
<div class="mini">${T('02  /  CONSENTIMIENTO','02  /  CONSENT')}</div>
<p>${consent[en?1:0]}</p>
<button id="toggle" disabled>${T('Comprobando…','Checking…')}</button>
<button id="reset" class="soft" hidden>${T('Recalibrar','Recalibrate')}</button>
<p id="failure" role="alert"></p>
<a href="/${en?'?lang=en':''}">${T('Ir al juego','Go to game')} →</a>
</section></main>`
function tune(){
  $('hval').textContent=$('hold').value+' ms';$('tval').textContent=$('threshold').value+'%'
  if(sw){sw.threshold=+$('threshold').value/100;sw.hold=+$('hold').value;sw.invalidate()}
}
function summary(){
  $('edges').textContent=count
  $('blinks').textContent=$('eyes').checked?blink:'—'
  $('lost').textContent=lost?'✓':'—'
}
function stop(error){
  controller.end();sw=null;score=null;code=0
  fault=error||''
  $('toggle').classList.remove('stop')
  $('toggle').textContent=T('Acepto y activo la cámara','I agree and start the camera')
  $('eyes').disabled=false
  $('reset').hidden=true
  $('failure').textContent=(sensorErrors[fault]||['',''])[en?1:0]
  update()
}
function reset(){
  count=blink=validations=0;acquired=lost=false;code=0;lastValid=0
  sw=new SmileSwitch(+$('hold').value,+$('threshold').value/100)
  started=performance.now();summary()
}
function update(){
  const now=performance.now()
  if(sw){
    if(!sw.check(now)&&acquired&&now-lastValid>620){lost=true;summary()}
    if(now-(lastValid||started)>45000){stop('timeout');return}
  }
  const phase=sw?.phase||'off'
  const valid=!!sw?.valid
  let title,info
  if(!sw){
    title=T('Cámara apagada','Camera off')
    info=count?T('Prueba terminada. Solo quedan los conteos en esta pantalla.','Test ended. Only counts remain on this page.'):T('Usa luz frontal. Deja solo tu rostro en el encuadre.','Face the light. Keep only your face in view.')
  }else if(!valid){
    title=guidance(code,en)
    info=T('Selección bloqueada hasta recuperar la señal.','Selection blocked until the signal recovers.')
  }else if(phase==='rest'){
    title=T('Relaja el rostro','Rest your face')
    info=T('Mira de frente durante un instante.','Look ahead for a moment.')
  }else if(phase==='smile'){
    title=T('Sonríe con comodidad','Give a comfortable smile')
    info=T('Mantén el gesto hasta completar el anillo.','Hold until the ring fills.')
  }else if(phase==='release'||!sw.armed){
    title=T('Vuelve a la posición inicial','Relax again')
    info=T('No se repite la selección al sostener el gesto.','A held smile cannot repeat a selection.')
  }else{
    title=sw.blinkUntil>now?T('Pausa por parpadeo','Blink pause'):count>=3&&lost?T('Prueba completada','Check complete'):T('Señal en vivo','Live signal')
    info=count>=3?lost?T('Vuelve a jugar o detén la cámara.','Play or stop the camera.'):T('Ahora sal del encuadre dos segundos y vuelve.','Now step out of view for two seconds and return.'):T('Sonríe y relaja tres veces. Cada gesto cuenta una vez.','Smile and release three times. Each gesture counts once.')
  }
  if($('state').textContent!==title)$('state').textContent=title
  $('guide').textContent=info
  $('percent').textContent=valid?Math.round(score*100)+'%':'—'
  $('ring').style.setProperty('--arc',(sw?.progress||0)*360+'deg')
  $('ring').classList.toggle('live',valid)
}
async function toggle(){
  if(controller.active){stop();return}
  if(controller.state!=='available'||document.hidden)return
  reset()
  $('toggle').textContent=T('Detener cámara','Stop camera')
  $('toggle').classList.add('stop')
  $('eyes').disabled=true;$('reset').hidden=false;$('failure').textContent=''
  controller.open((n,t)=>{
    if(!sw)return
    const permit=![1,2,3,4,5,6,12,13,14,15,16,17].includes(code)
    score=permit?n:null
    const e=sw.input(score,t)
    if(sw.valid)lastValid=t
    if(e==='ready')acquired=true
    if(e==='press'){count++;summary()}
    if(e==='retry')reset()
  },stop,{eyes:$('eyes').checked,blink:now=>{if(sw?.blink(now)){blink++;summary()}},validation:v=>{code=v;if([1,2,5,6].includes(v))sw?.invalidate()}})
  update()
}
$('toggle').onclick=toggle
$('reset').onclick=reset
$('hold').oninput=$('threshold').oninput=tune
$('eyes').onchange=summary
window.addEventListener('pagehide',()=>stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()})
tune();summary();update()
controller.detect().then(()=>{
  if(controller.state==='available'){
    $('toggle').disabled=false
    stop()
  }else{
    $('toggle').textContent=T('Se necesita el lanzador local','Local launcher needed')
    $('failure').textContent=T('Abre Probar-senal.cmd y escribe la clave allí.','Open Probar-senal.cmd and type the key there.')
  }
})
setInterval(()=>{if(sw)update()},40)
