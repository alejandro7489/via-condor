import {world} from './world.js'
import {Journey,lines,towns,timings} from './railway.js'
import {AudioTrack} from './sound.js'
import {Controller} from './link.js'
import {cameras,viewModes} from './ride.js'
import {installRecorder} from './recorder.js'
import {SmileSwitch,SecondSwitch} from './gesture.js'
import {icon,wings,ornament,stamp,weave} from './art.js'
const byId=id=>document.getElementById(id)
const canvas=byId('world'),app=byId('app')
let view
try{view=world(canvas)}catch(e){
  app.innerHTML='<div class="lack">Vía Cóndor necesita WebGL 2. Prueba con Chrome o Edge actualizado.<br>Vía Cóndor requires WebGL 2. Try an up-to-date Chrome or Edge.</div>'
  throw e
}
const audio=new AudioTrack(),link=new Controller()
const get=(k,def)=>{try{return JSON.parse(localStorage.getItem('via.1.'+k))??def}catch{return def}}
const save=(k,x)=>{try{localStorage.setItem('via.1.'+k,JSON.stringify(x))}catch{}}
const query=new URLSearchParams(location.search)
let en=(query.get('lang')||get('language',navigator.language.startsWith('es')?'es':'en'))==='en'
if(location.protocol==='file:'&&!query.has('lang')&&!get('language',null))en=false
let speed=Number(get('speed',1)),reduced=get('still',matchMedia('(prefers-reduced-motion: reduce)').matches)===true
let speak=get('voice',false)===true,contrast=get('contrast',false)===true
if(!Number.isInteger(speed)||!timings[speed])speed=1
audio.enabled=get('sound',true)===true
const tr=(es,eng)=>en?eng:es
const named=x=>towns[x][en?'en':'es']
const both=a=>a[en?1:0]
const fmt=i=>String(i).padStart(2,'0')
const stateClass=(name,on)=>document.body.classList.toggle(name,!!on)
let panel=null,stage='home',game=null,history=[],hint=false,interlock=false,overlayFrom=null
let input=null,gap=false,gestureHint='',cameraError='',lastPress=-Infinity,shown=0,prevTick=0
let lastSpoken='',lastGesture='',lastFocus=null,lastPins='',lastReady=false
let currentSource='button',noticeTimeout
const whenSpeed=()=>timings[speed]+(game?.line.id===0&&!game?.history.length?1.2:0)
const townMark=x=>`<i class="mark" style="--town:${towns[x].color}">${icon(towns[x].icon)}</i>`
const label=(id,txt,svg,cls='',more='')=>`<button type="button" class="round ${cls}" data-go="${id}" title="${txt}" aria-label="${txt}" ${more}>${icon(svg)}</button>`
const action=(id,txt,svg='next',cls='')=>`<button type="button" class="primary ${cls}" data-go="${id}"><span>${txt}</span>${icon(svg)}</button>`
const soundButton=()=>label('sound',audio.enabled?tr('Silenciar','Mute'):tr('Activar sonido','Turn sound on'),audio.enabled?'speaker':'muted')
function settings(){
  document.documentElement.lang=en?'en':'es'
  document.title=tr('Vía Cóndor · Correo de los Andes','Vía Cóndor · Andean Mail')
  stateClass('reduce',reduced);stateClass('contrast',contrast);stateClass('english',en)
  view.reduced=reduced
}
function announce(txt,voice=false){
  byId('live').textContent=txt
  if(voice&&speak&&window.speechSynthesis){
    speechSynthesis.cancel()
    const msg=new SpeechSynthesisUtterance(txt)
    const voices=speechSynthesis.getVoices()
    const loc=voices.find(x=>x.localService&&x.lang.startsWith(en?'en':'es'))
    if(!loc)return
    msg.voice=loc;msg.lang=loc.lang;msg.rate=1.06;speechSynthesis.speak(msg)
  }
}
function alertText(text){
  clearTimeout(noticeTimeout)
  byId('notice').textContent=text;byId('notice').hidden=false
  announce(text)
  noticeTimeout=setTimeout(()=>{byId('notice').hidden=true},2550)
}
app.innerHTML=`<div id="shade"></div><div id="interface"></div><div id="notice" hidden></div>
<div id="controllerbar"></div><div id="dialog"></div><div class="sr" id="live" aria-live="polite"></div>`
function brand(){return `<div class="brand">${wings}<span>${tr('Correo de los Andes','Andean Mail')}</span></div>`}
function langSwitch(cls=''){
  return `<button type="button" class="round lang ${cls}" title="${tr('Cambiar a inglés','Switch to Spanish')}" aria-label="${tr('Cambiar a inglés','Switch to Spanish')}" data-go="lang">${icon('globe')}${tr('EN','ES')}</button>`
}
let modeIndex=Math.max(0,viewModes.indexOf(get('lens','cinema')))
let exploring=false,period=0,chooseRide=false,filming=false
let alt=false,altLevel=0,altLock=false,alternate=new SecondSwitch()
const inTransit=()=>game&&game.phase==='moving'&&!interlock
const modeName=()=>both(cameras[modeIndex])
const skyNames=[['Mañana','Morning'],['Mediodía','Noon'],['Tarde','Afternoon'],['Ocaso','Sunset'],['Noche','Night']]
function povButton(){
  const i=reduced?4:modeIndex
  return `<button class="round changeView" data-go="view" aria-keyshortcuts="C" title="${tr('Cambiar vista','Change view')} (C)" aria-label="${tr('Cambiar vista','Change view')} · ${both(cameras[i])}">
  ${icon(['film','eye','train','mountains','map'][i])}<span>${both(cameras[i])}</span></button>`
}
function cycleMode(){
  if(reduced){alertText(tr('Vista fija por movimiento reducido','Fixed map while Reduce motion is on'));return}
  modeIndex=(modeIndex+1)%viewModes.length
  save('lens',viewModes[modeIndex]);view.mode=viewModes[modeIndex]
  fixRender=true
  if(inTransit())travelMenu()
  else {const b=app.querySelector('[data-go="view"]');if(b)b.outerHTML=povButton()}
  alertText((inTransit()?'':tr('Próximo tramo · ','Next ride · '))+modeName())
}
function changeHour(){
  if(!exploring)return
  period=(period+1)%skyNames.length
  view.light(period);fixRender=true;render()
  alertText(both(skyNames[period]))
}
function travelMenu(){
  const m=byId('travel')
  if(!m||!inTransit())return
  const stopped=view.holding,from=game.at,to=game.selected.to
  stateClass('looking',stopped&&view.shot!=='map')
  const playing=tr('Avanzar','Go')
  const verb=stopped?tr('Continuar','Continue'):tr('Detener tren','Stop train')
  const tip=link.active?(stopped?tr('Sonríe para arrancar','Smile to depart'):tr('Sonríe para detenerte','Smile to stop')):(stopped?tr('Pulsa para continuar','Press to continue'):tr('Pulsa para detenerte','Press to stop'))
  m.innerHTML=`<div class="roadHead">
    <div class="roadNames">${townMark(from)}<span>${named(from)}</span>${icon('next')}${townMark(to)}<span>${named(to)}</span>
      <span class="railProgress"><i id="railProgress"></i></span>
    </div>
    <div class="roadTools">${povButton()}${label('pause',tr('Pausa','Pause'),'pause')}</div>
  </div>
  <div class="roadBar"><div class="driveHint">${tip}${stopped&&view.shot!=='map'?tr(' · Arrastra para mirar',' · Drag to look'):''}</div>
    <div class="tripActions">
      <button type="button" data-go="hold" class="railButton">${icon(stopped?'start':'pause')}${verb}
      ${link.active?icon('smile'):'<kbd>'+tr('Espacio','Space')+'</kbd>'}</button>
      ${label('skip',tr('Llegar a la estación','Skip to station'),'skip')}
    </div></div>`
}
function holdTrain(){
  if(!inTransit()||panel||reduced)return
  view.holding=!view.holding
  travelMenu();audio.steam(.118,.48);audio.ping()
  announce(view.holding?tr('Tren detenido','Train stopped'):tr('En marcha','Moving'),true)
}
function handleAlternate(now){
  if(!alt||input?.phase!=='live'||!input.valid||now-shown<400)return
  if(panel)return
  if(inTransit())cycleMode()
  else if(game?.phase==='choose'&&!interlock)step(true)
}

function homeScreen(){
  return `<header class="mast">${brand()}<nav>${langSwitch()}${soundButton()}${label('prefs',tr('Ajustes y accesibilidad','Settings and accessibility'),'tune')}</nav></header>
  <main class="hero">
    <h1 aria-label="Vía Cóndor"><span>Vía${ornament}</span><span>Cóndor</span></h1>
    <p>${tr('Reparte cartas entre las montañas con una sonrisa o un solo botón.','Deliver mail through the mountains with a smile or a single switch.')}</p>
    <div class="menu">
    <button class="primary begin" data-go="begin">${icon('start')}<span>${tr('Iniciar viaje','Start journey')}</span><kbd>${tr('Espacio','Space')}</kbd></button>
    <button class="clearButton" data-go="camera">${icon('smile')}${tr('Jugar con una sonrisa','Play with a smile')}</button>
    </div>
  </main>
  <footer class="homeFoot"><button class="textButton" data-go="help">${icon('info')}${tr('Cómo jugar','How to play')}</button>
  <button class="textButton freeButton" data-go="free">${icon('compass')}${tr('Paseo libre','Free ride')}${icon('next')}</button></footer>`
}
function scoreboard(){
  const i=game.line.id,wait=game.pending
  const progress=game.history.length
  if(inTransit())return '<div id="travel"></div>'
  return `<header class="mast playMast">
    <div class="route"><span class="mini">${exploring?tr('Explora el valle','Explore the valley'):tr('Viaje','Trip')+' '+fmt(i+1)+' / 05'}</span>
    <strong>${both(game.line.name)}</strong>
    <span class="stitches" ${exploring?'hidden':''}>${lines.map((x,n)=>'<b class="'+(i>n?'done':n===i?'now':'')+'"></b>').join('')}</span></div>
    ${exploring?`<div class="ticket visited"><div class="mailSign">${icon('compass')}</div><div class="destination"><span class="mini">${tr('Estaciones vistas','Stations visited')}</span><div class="due"><span>${game.visited.size} / 7</span></div></div></div>`:`<div class="ticket">
      <div class="mailSign">${icon('mail')}</div>
      <div class="destination"><span class="mini">${tr('Correo para','Mail for')}</span>
      <div class="due">${wait.map(x=>`<span>${townMark(x)}${named(x)}</span>`).join('')||tr('¡Entregado!','Delivered!')}</div></div>
    </div>`}
    <nav>${povButton()}${soundButton()}${label('pause',tr('Pausa y ajustes','Pause and settings'),'pause')}</nav>
  </header>
  <div id="pins"></div>
  <div class="trackInfo" id="trackInfo"></div>
  <footer class="footControls"><div class="counter">
    ${exploring?label('time',tr('Cambiar hora','Time of day'),'sun'):label('undo',tr('Deshacer último tramo','Undo last move'),'undo','',progress&&!interlock?'':'disabled')}
    ${exploring?`<div><span class="mini">${tr('Luz','Light')}</span><strong>${both(skyNames[period])}</strong></div>`:`<div><span class="mini">${tr('Tramos','Moves')}</span><strong>${progress} <span>/ ${game.best} ${tr('ideal','par')}</span></strong></div>`}
  </div>
  <div class="drive" id="drive"></div>
  <div class="helpBtns">${exploring?label('home',tr('Volver al inicio','Return home'),'home'):label('hint',tr('Ver mejor ruta','Show best next stop'),'light',hint?'on':'',`aria-pressed="${hint}"`)}${label('help',tr('Cómo jugar','How to play'),'info')}</div></footer>`
}
function pins(){
  if(!game||stage!=='map'||!byId('pins'))return
  const choosing=!interlock&&game.phase==='choose'
  const dest=choosing?game.pick?.to:game.phase==='moving'?game.selected.to:null
  const k=[innerWidth,innerHeight,game.at,game.pending.join(),dest,choosing,hint,en].join('_')
  if(k===lastPins)return
  lastPins=k
  const next=hint&&choosing?game.hint:''
  const html=[]
  for(const [key,town] of Object.entries(towns)){
    const here=key===game.at&&game.phase!=='moving'
    const isDest=key===dest
    const wanted=game.pending.includes(key)
    const visited=exploring&&game.visited.has(key)&&!here
    const allowed=choosing&&game.options.some(x=>x.to===key)
    const [x,y]=view.pin(key,0)
    const tag=allowed?'button':'div'
    const attr=allowed?`data-go="to-${key}" aria-label="${tr('Ir a ','Go to ')+named(key)+(wanted?tr(', correo pendiente',', mail pending'):'')}"`:''
    const w=innerWidth<620?57:75
    const left=Math.max(w,Math.min(innerWidth-w,x))
    const top=Math.max(innerHeight<450?76:94,y)
    html.push(`<${tag} class="pin ${here?'here':''} ${isDest?'target':''} ${wanted?'wanted':''} ${next===key?'hinted':''}" style="left:${left}px;top:${top}px;" ${attr}>
        ${next===key?'<span class="hintFlag">'+icon('light')+'</span>':''}
        <span class="tag">${here?icon('train'):townMark(key)}<span>${named(key)}</span>${wanted?'<b class="envelope">'+icon('mail')+'</b>':visited?'<b class="visitedTick">'+icon('check')+'</b>':''}</span>
        <span class="stem"></span>
    </${tag}>`)
  }
  const focus=document.activeElement?.dataset?.go
  byId('pins').innerHTML=html.join('')
  if(focus?.startsWith('to-'))app.querySelector('[data-go="'+focus+'"]')?.focus({preventScroll:true})
}
function setDrive(){
  const drive=byId('drive')
  if(!drive||!game)return
  const moving=interlock||game.phase!=='choose'
  if(moving){
    drive.innerHTML=`<div class="riding">${icon('train')}${interlock?tr('En camino…','All aboard…'):tr('Rumbo a ','Next stop, ')+named(game.selected.to)}</div>`
    return
  }
  const active=link.active
  let guide=active?tr('Sonríe para elegir la vía iluminada','Smile to pick the lit track'):tr('Elige la vía cuando se ilumine','Pick the track when it lights up')
  if(manual)guide=tr('Toque corto para cambiar · mantén para salir','Tap to cycle · hold to go')
  if(hint)guide=tr('Sugerencia · ve a ','Hint · head to ')+named(game.hint)
  else if(game.line.closed.length&&game.history.length===0)guide=tr('Barreras rojas · vía cerrada','Red barriers mean track closed')
  drive.innerHTML=`<div class="driveTip">${guide}</div>
  <button class="primary depart" data-go="pick" aria-keyshortcuts="Space">
    <span class="choiceName"></span>
    ${active?icon('smile','goSwitch'):'<kbd>'+tr('Espacio','Space')+'</kbd>'}
    <span class="timer"><i id="sweep"></i></span>
  </button>`
  updateChoice(false)
}
function updateChoice(voice=true){
  if(!game||stage!=='map'||game.phase!=='choose'||interlock)return
  const name=app.querySelector('.choiceName')
  if(!name)return
  const key=game.pick.to
  view.show(game.pick);fixRender=true
  name.innerHTML=townMark(key)+'<span>'+tr('Ir a ','Go to ')+named(key)+'</span>'
  pins()
  const msg=named(key)+(game.pending.includes(key)?tr(', hay correo',', mail due'):'')
  if(voice)announce(msg,true)
}
function render(){
  fixRender=true
  settings()
  stateClass('map',stage==='map')
  stateClass('home',stage==='home')
  stateClass('boarding',stage==='map'&&interlock)
  stateClass('inTransit',!!inTransit())
  stateClass('looking',inTransit()&&view.holding&&view.shot!=='map')
  view.mode=viewModes[modeIndex]
  lastPins=''
  byId('interface').innerHTML=stage==='home'?homeScreen():scoreboard()
  if(inTransit())travelMenu()
  else if(stage==='map'){pins();setDrive()}
  liveBar()
}
function start(free=false){
  if(panel||stage!=='home')return
  audio.unlock();audio.playing=true;audio.start()
  history=[];hint=false;exploring=free;period=0
  startTrip(0,true)
}
function startTrip(num,first=false,from){
  closePanel()
  game=new Journey(num,from||lines[num].from,exploring)
  stage='map';hint=false;interlock=true;shown=performance.now()
  view.map(game,first,()=>{
    interlock=false;shown=performance.now();render()
    announce((exploring?tr('Paseo libre. ','Free ride. '):tr('Entrega en ','Deliver to ')+game.pending.map(named).join(', ')+'. ')+tr('Vía a ','Track to ')+named(game.pick.to),true)
  })
  render()
}
function toHome(){
  stopSensor()
  closePanel();stage='home';game=null;hint=false;interlock=false
  audio.playing=false;view.home();render()
}
function ride(to){
  if(!game||stage!=='map'||panel||interlock||game.phase!=='choose')return
  const choice=game.choose(to)
  if(!choice)return
  view.show(view.mode==='map'?choice:null);audio.start();shown=performance.now()
  keyStart=tapStart=gestureStart=0
  render()
  view.ride(choice,()=>{
    const mail=game.arrive()
    shown=performance.now();hint=false;view.show(null)
    if(exploring){
      const fresh=!game.history.some(x=>x.at===game.at)
      if(fresh)audio.ticket();else audio.ping()
      if(game.history.length%2===0){period=(period+1)%5;view.light(period)}
      render()
      if(fresh)alertText(game.visited.size===7?tr('¡Valle completo! · 7 de 7','The whole valley · 7 of 7'):named(game.at)+' · '+game.visited.size+' / 7')
      return
    }
    if(mail)audio.ticket();else audio.ping()
    if(game.phase==='stamp'){
      history[game.line.id]={id:game.line.id,perfect:game.perfect,moves:game.history.length,best:game.best,from:game.history[0]?.at??game.line.from}
      if(game.line.id===lines.length-1)stopSensor()
      render();openPanel('postcard')
    }else{
      render()
      const seen=named(game.at)
      if(mail)alertText(tr('Carta entregada en ','Delivered in ')+seen+' ✓')
      announce(seen+'. '+tr('Falta ','Remaining ')+game.pending.map(named).join(', ')+'. '+named(game.pick.to),true)
    }
  })
}
function undo(){
  if(interlock||!game||panel)return
  const reverse=game.back()
  if(!reverse)return
  interlock=true;view.show(reverse);audio.ping();render()
  view.ride(reverse,()=>{interlock=false;hint=false;shown=performance.now();render()},true)
}
import {sensorErrors,consent,guidance} from './guidance.js'
let hold=300,threshold=.65,eyes=false,manual=get('manual',false)===true
let rawScore=null,validationCode=0,booted=0,validAt=0,loss=0,signalActions=0
const resetButton=()=>label('close',tr('Cerrar','Close'),'close','exit')
function infoRow(id,symbol,caption,desc){return `<li><i>${icon(symbol)}</i><div><b>${caption}</b><small>${desc}</small></div></li>`}
function option(go,caption,val,desc=''){
  return `<button class="option" role="switch" aria-checked="${val}" data-go="${go}">
    <span><b>${caption}</b>${desc?'<small>'+desc+'</small>':''}</span><i></i>
  </button>`
}
function sensorOptions(){
  return `<div class="fields">
    <label>${tr('Umbral calibrado','Calibrated threshold')}<output id="thValue">${Math.round(threshold*100)}%</output>
      <input aria-label="${tr('Umbral','Threshold')}" type="range" id="th" min="35" max="90" step="5" value="${Math.round(threshold*100)}"></label>
    <label>${tr('Duración del gesto','Hold time')}<output id="holdValue">${hold} ms</output>
      <input aria-label="${tr('Duración del gesto','Hold time')}" type="range" id="hold" min="180" max="1000" step="20" value="${hold}"></label>
  </div>`
}
function cameraIntro(){
  const available=link.state==='available'
  return `<div class="mini">SmartSpectra · Presage</div><h2 id="modalTitle">${tr('Tu sonrisa, tu mando','Smile to steer')}</h2>
  <p>${tr('Calibra un gesto cómodo. Un gesto sostenido elige una vía. También puedes tocar o pulsar Espacio en cualquier momento.','Calibrate a comfortable gesture. Hold it to pick a track. Tap or press Space at any time.')}</p>
  ${available?`${sensorOptions()}${option('eyes',tr('Pausa al parpadear','Blink assist'),eyes,tr('Conserva la vía iluminada 0,49 s más. Nunca da la orden de avanzar.','Keeps the lit track for 0.49 s longer. Never sends the train.'))}
    ${option('alt',tr('Gesto O · opcional','O gesture · optional'),alt,tr('Abre la boca en O y alza las cejas para cambiar de vía o de cámara. La respuesta depende de la persona.','Make an O and raise your eyebrows to cycle tracks or views. Recognition varies.'))}
    ${stage==='home'?option('chooseRide',tr('Paseo libre','Free ride'),chooseRide,tr('Explora las siete estaciones sin encargos.','Visit all seven stops without deliveries.')):''}
    <p class="fine">${both(consent)} ${filming?tr('La grabación opcional de esta pestaña incluye los indicadores visibles.','The optional tab recording includes visible indicators.'):''}</p>
    ${cameraError?'<p class="error">'+cameraError+'</p>':''}
    ${action('agree',tr('Acepto y activo la cámara','I agree and start camera'),'camera') }`:
    `<div class="note"><b>${tr('Cámara apagada','Camera off')}</b>
    <p>${link.state==='sdk'?tr('Falta instalar el SDK de Presage. Consulta README.md.','Install the optional SDK as shown in README.md.'):tr('Para usar SmartSpectra, abre Jugar-con-gesto.cmd en la carpeta del juego. Introduce la clave de Presage únicamente en la ventana local.','For SmartSpectra, open Jugar-con-gesto.cmd in the game folder. Enter your Presage key only in the local launcher.')}</p></div>
    ${action('startManual',stage==='home'?tr('Jugar con un botón','Play with one switch'):tr('Volver al juego','Resume game'),'start')}`}
  <button class="secondary" data-go="close">${tr('Volver sin cámara','Go back without camera')}</button>`
}
function stopInMenu(){
  return `<button type="button" class="secondary" data-go="stop">${icon('off')}${tr('Detener cámara','Stop camera')}</button>`
}
function modalContent(key){
  const h=(mini,title)=>`<div class="mini">${mini}</div><h2 id="modalTitle">${title}</h2>`
  switch(key){
    case 'help':
      return `${h(tr('El correo de los Andes','Andean mail'),tr('Cómo jugar','How to play'))}
      <ul class="steps">
      ${infoRow(1,'mail',tr('Busca los sobres','Find the envelopes'),tr('Entrega todas las cartas en cualquier orden. Las estaciones pendientes tienen un sobre rojo.','Deliver all the letters in any order. Red envelopes show where to go.'))}
      ${infoRow(2,'rail',tr('Elige la vía dorada','Pick the golden track'),manual?tr('Pulsa brevemente para cambiar de vía. Mantén para viajar. También puedes tocar un destino conectado.','Tap to cycle through tracks. Hold to go. You can also tap a connected station.'):tr('La vía iluminada cambia sola. Pulsa Espacio o sonríe para viajar. También puedes tocar una estación conectada.','The lit track cycles. Press Space or smile to go. You can also tap a connected station.'))}
      ${infoRow(3,'eye',tr('Viaja a tu ritmo','Enjoy the ride'),tr('Otra sonrisa o Espacio detiene el tren para que mires alrededor. Repite para avanzar. C cambia la vista.','Smile or press Space to stop and look around. Repeat to move. C changes the view.'))}
      ${infoRow(4,'star',tr('Gana un sello dorado','Earn a gold stamp'),tr('Usa el mínimo de tramos. No hay límite de tiempo. Puedes deshacer o pedir una pista con la bombilla.','Use the fewest moves. There is no time limit. Undo or use the light bulb for a hint.'))}
      </ul>${action('close',tr('Entendido','Got it'),'check')}`
    case 'prefs':
      return `${h(tr('A tu ritmo','At your pace'),tr('Ajustes','Settings'))}
      <div class="row"><b>${tr('Idioma','Language')}</b>${langSwitch('ink')}</div>
      ${option('manual',tr('Sin barrido automático','No automatic scanning'),manual,tr('Pulsa para cambiar de vía. Mantén 0,7 s para salir. Con cámara, sonríe brevemente para cambiar y más tiempo para salir.','Tap to cycle. Hold 0.7 s to travel. With a camera, use short and long smiles.'))}
      ${manual?'':`<div class="row timeRow"><b>${tr('Tiempo por vía','Time per track')}</b><div class="segmented">${timings.map((t,i)=>`<button data-go="speed-${i}" aria-pressed="${speed===i}">${t} s</button>`).join('')}</div></div>`}
      ${option('reduce',tr('Reducir movimiento','Reduce motion'),reduced,tr('Cámara fija y trayectos breves.','Fixed view and short trips.'))}
      ${option('contrast',tr('Alto contraste','High contrast'),contrast)}
      ${window.speechSynthesis?option('voice',tr('Anunciar vías','Announce tracks'),speak,tr('Con una voz local disponible en tu idioma.','Uses an available on-device voice for this language.')):''}
      ${link.active?sensorOptions()+stopInMenu():''}
      ${action('close',tr('Listo','Done'),'check')}`
    case 'pause':
      return `${h(both(game.line.name),tr('En pausa','Paused'))}
      <div class="stack">${action('close',tr('Continuar','Resume'),'start')}
      <button class="secondary" data-go="prefs">${icon('tune')}${tr('Ajustes y accesibilidad','Settings and access')}</button>
      <button class="secondary" data-go="camera">${icon('smile')}${link.active?tr('Recalibrar gesto','Recalibrate'):tr('Jugar con una sonrisa','Play with a smile')}</button>
      ${link.active?stopInMenu():''}
      <button class="secondary" data-go="restart">${icon('repeat')}${tr('Reiniciar este viaje','Restart this trip')}</button>
      <button class="secondary" data-go="home">${icon('home')}${tr('Volver al inicio','Return home')}</button></div>`
    case 'camera':return cameraIntro()
    case 'calibrate':
      return `${h('SmartSpectra · Presage',tr('Calibra tu gesto','Set up your switch'))}
      <div class="calib">
      <div class="bigMeter" id="calibMeter"><div>${icon('smile')}<b id="calibNumber">—</b></div></div>
      <b id="calibText" role="status"></b>
      <p>${tr('Usa luz frontal y deja solo tu cara en el encuadre. El anillo muestra el progreso del gesto.','Face the light with only your face in frame. The ring shows your gesture progress.')}</p>
      </div>${sensorOptions()}
      <button class="secondary" data-go="stop">${icon('off')}${tr('Detener cámara','Stop camera')}</button>`
    case 'postcard':{
      const l=game.line,i=l.id,last=i===lines.length-1
      return `<div class="posthead">${wings}<div class="mini">${tr('Correo entregado','Mail delivered')} · ${fmt(i+1)}/05</div></div>
        <h2 id="modalTitle">${both(l.name)}</h2>
        <p class="hand">“${both(l.note)}”</p>
        <div class="postscore">${stamp(i)}
          <div><strong>${game.perfect?icon('star')+tr('Ruta perfecta','Perfect route'):tr('Sello conseguido','Stamp collected')}</strong>
          <p>${tr('Tramos','Moves')} ${game.history.length} · ${tr('Ideal','Par')} ${game.best}</p></div></div>
        ${action('next',last?tr('Ver colección','See collection'):tr('Siguiente viaje','Next trip'))}
        <button class="secondary" data-go="restart">${icon('repeat')}${tr('Repetir viaje','Retry trip')}</button>`
    }
    case 'album':
      return `${h('Vía Cóndor · 5 / 5',tr('Cartas en casa','Letters home'))}
      <div class="stamps">${history.map((h,i)=>`<div>${stamp(i)}${h.perfect?icon('star'):''}</div>`).join('')}</div>
      <p>${tr('El valle está de fiesta. Completaste cinco viajes y conseguiste ','The valley celebrates. Five trips complete, and you earned ')}${history.filter(x=>x.perfect).length}${tr(' de 5 sellos dorados.',' of 5 gold stamps.')}</p>
      ${action('again',tr('Volver a jugar','Play again'),'repeat')}
      <button class="secondary" data-go="home">${icon('home')}${tr('Inicio','Home')}</button>`
  }
}
function openPanel(name,replace=false){
  const keep=replace&&panel===name
  const scroll=keep?app.querySelector('.sheet')?.scrollTop||0:0
  if(!panel)lastFocus=document.activeElement?.dataset?.go||null
  if(!replace)overlayFrom=panel==='pause'?'pause':null
  panel=name
  view.postcard=name==='postcard'||name==='album';stateClass('souvenir',name==='postcard'||name==='album');fixRender=true
  byId('interface').inert=true
  stateClass('dialogOpen',true)
  const done=['postcard','album','calibrate'].includes(name)
  const focus=replace?document.activeElement?.dataset?.go:null
  byId('dialog').innerHTML=`<div class="veil"><section class="sheet ${name}${keep?' steady':''}" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="modalTitle">
    ${done?'':resetButton()}${modalContent(name)}
  </section></div>`
  const def=focus?byId('dialog').querySelector('[data-go="'+focus+'"]'):null
  ;(def||app.querySelector('.sheet')).focus({preventScroll:true})
  if(keep)app.querySelector('.sheet').scrollTop=scroll
  if(name==='calibrate')updateMeter(performance.now())
  if(name==='postcard'){shown=performance.now();announce(tr('Correo entregado.','Delivered.')+' '+both(game.line.note),true)}
}
function closePanel(goBack=false){
  if(!panel)return
  if(goBack&&overlayFrom){const dest=overlayFrom;overlayFrom=null;openPanel(dest,true);return}
  byId('dialog').innerHTML=''
  byId('interface').inert=false
  panel=null;overlayFrom=null
  view.postcard=false;stateClass('souvenir',false);fixRender=true
  stateClass('dialogOpen',false)
  shown=performance.now()
  if(lastFocus&&lastFocus!=='begin')app.querySelector('[data-go="'+lastFocus+'"]')?.focus({preventScroll:true})
  lastFocus=null
}
function liveBar(){
  const bar=byId('controllerbar')
  stateClass('sensing',link.active)
  if(!link.active){bar.innerHTML='';return}
  bar.innerHTML=`<div class="sensor"><div class="ring" id="circle"><span>${icon('smile')}</span></div>
    <div><b id="score">—</b><small id="signalStatus">SmartSpectra</small>${alt?'<small id="altScore">O</small>':''}</div>
    <button class="kill" data-go="stop" title="${tr('Detener cámara','Stop camera')}">${icon('off')}<span>${tr('Detener','Stop')}</span></button></div>`
  updateMeter(performance.now())
}
function stopSensor(){
  link.end()
  input=null;rawScore=null;gap=false;gestureStart=0;alternate.reset();codeReset();liveBar()
}
function codeReset(){validationCode=0;booted=performance.now();validAt=0;loss=0}
function startSensor(){
  if(link.active || link.state!=='available'||document.hidden)return
  codeReset();cameraError='';signalActions=0
  input=new SmileSwitch(hold,threshold)
  alternate.reset()
  link.open((score,now,other)=>{
    if(!input)return
    rawScore=[1,2,3,4,5,6,12,13,14,15,16,17].includes(validationCode)?null:score
    const secondary=alt&&alternate.input(rawScore===null?null:other,now)
    const e=input.input(rawScore,now)
    if(secondary)handleAlternate(now)
    if(input.valid)validAt=now
    if(e==='retry'){input=new SmileSwitch(hold,threshold);alertText(tr('Relaja el gesto al empezar','Start with a relaxed face'))}
    if(e==='ready'&&panel==='calibrate'){
      closePanel()
      if(stage==='home')start(chooseRide)
      else {render();shown=now}
      audio.ping()
    }
    if(e==='press'){
      signalActions++
      if(!panel&&manual&&game?.phase==='choose'&&!interlock&&now-shown>360)beginHold('gesture')
      else if((!panel||panel==='postcard')&&now-shown>360)primary('gesture')
    }
  },onError,{
    eyes,alt,
    blink:now=>{if(input?.blink(now))gestureHint='blink'},
    validation:n=>{validationCode=n;if([1,2,5,6].includes(n))input?.invalidate()}
  })
  liveBar();openPanel('calibrate')
}
function onError(reason){
  stopSensor()
  cameraError=both(sensorErrors[reason]||sensorErrors.sensor)
  if(panel==='calibrate'||panel==='camera')openPanel('camera',true)
  else {render();alertText(cameraError)}
}
function updateMeter(now){
  if(!input)return
  const valid=input.check(now)
  if(now-(validAt||booted)>45000){onError('timeout');return}
  const progress=input.progress
  const number=valid?Math.round(rawScore*100)+'%':'—'
  const words=!valid?guidance(validationCode,en):input.phase==='rest'?tr('Relaja el rostro','Rest your face'):input.phase==='smile'?tr('Sonríe con comodidad','Smile comfortably'):input.phase==='release'||(!input.armed&&input.phase==='live')?tr('Relaja el gesto','Release'):input.blinkUntil>now?tr('Pausa · parpadeo','Blink pause'):input.candidate!==null?tr('Mantén el gesto','Hold your smile'):tr('En vivo','Live')
  const change=(id,txt)=>{const el=byId(id);if(el&&el.textContent!==txt)el.textContent=txt}
  change('calibNumber',number);change('calibText',words)
  change('score','SmartSpectra · '+number);change('signalStatus',words)
  if(alt)change('altScore','O · '+(valid?Math.round(alternate.level*100)+'%':'—')+' · '+(inTransit()?tr('Vista','View'):tr('Vía','Track')))
  for(const id of ['circle','calibMeter']){
    const el=byId(id)
    if(el){el.style.setProperty('--angle',progress*360+'deg');el.classList.toggle('valid',valid)}
  }
}
let keyStart=0,tapStart=0,longFired=false,gestureStart=0,blockClick=false
function primary(src='button'){
  if(performance.now()-lastPress<175)return
  lastPress=performance.now()
  currentSource=src
  if(panel==='postcard'){perform('next');return}
  if(panel==='album'){perform('again');return}
  if(panel)return
  if(stage==='home'){start();return}
  if(inTransit()){if(performance.now()-shown>450)holdTrain();return}
  if(game?.phase==='choose'&&!interlock)ride()
}
function step(forced=false){
  if((!manual&&!forced)||panel||interlock||game?.phase!=='choose')return
  game.index=(game.index+1)%game.options.length
  game.elapsed=0;updateChoice();audio.ping()
}
function beginHold(kind,now=performance.now()){
  longFired=false
  if(kind==='keyboard')keyStart=now
  if(kind==='tap')tapStart=now
  if(kind==='gesture')gestureStart=now
}
function release(kind,now=performance.now()){ 
  const before=kind==='keyboard'?keyStart:kind==='tap'?tapStart:gestureStart
  keyStart=tapStart=gestureStart=0
  if(before&&!longFired){
    if(now-before>=700)primary(kind)
    else step()
  }
  longFired=false
}
function perform(go){
  if(!go)return
  if(go==='sound'){
    audio.set(!audio.enabled);save('sound',audio.enabled)
    app.querySelector('[data-go="sound"]').outerHTML=soundButton()
    return
  }
  if(go==='lang'){
    en=!en;save('language',en?'en':'es')
    render();if(panel)openPanel(panel,true)
    return
  }
  if(go==='begin'||go==='pick'){primary();return}
  if(go.startsWith('to-')){ride(go.slice(3));return}
  if(go.startsWith('speed-')){
    speed=Number(go.slice(-1));save('speed',speed)
    if(game)game.elapsed=0
    openPanel(panel,true);return
  }
  if(['manual','reduce','voice','contrast','eyes','alt','chooseRide'].includes(go)){
    if(go==='manual'){manual=!manual;save('manual',manual);if(game)game.elapsed=0}
    if(go==='reduce'){reduced=!reduced;save('still',reduced)}
    if(go==='voice'){
      speak=!speak;save('voice',speak)
      if(speak && !speechSynthesis.getVoices().some(x=>x.localService&&x.lang.startsWith(en?'en':'es'))){
        alertText(tr('No se encontró una voz local en este idioma.','No local voice found for this language.'))
      }else if(speak)announce(tr('Voz activada','Voice on'),true)
      else speechSynthesis.cancel()
    }
    if(go==='contrast'){contrast=!contrast;save('contrast',contrast)}
    if(go==='eyes')eyes=!eyes
    if(go==='alt')alt=!alt
    if(go==='chooseRide')chooseRide=!chooseRide
    settings();openPanel(panel,true);setDrive();return
  }
  switch(go){
    case 'free':start(true);break
    case 'time':changeHour();break
    case 'view':cycleMode();break
    case 'hold':holdTrain();break
    case 'skip':view.skip();break
    case 'help':case 'prefs':case 'pause':openPanel(go);break
    case 'close':closePanel(true);break
    case 'camera':
      if(link.active){
        input=new SmileSwitch(hold,threshold);codeReset();openPanel('calibrate');return
      }
      chooseRide=exploring&&stage==='map';cameraError='';openPanel('camera')
      link.detect().then(()=>{if(panel==='camera')openPanel('camera',true)})
      break
    case 'startManual':closePanel();if(stage==='home')start();else render();break
    case 'agree':startSensor();break
    case 'stop':stopSensor();if(panel==='calibrate')closePanel();else if(panel==='prefs'||panel==='pause')openPanel(panel,true);render();alertText(tr('Cámara apagada','Camera off'));break
    case 'undo':undo();break
    case 'hint':
      if(!interlock&&game.phase==='choose'){
        hint=!hint;render()
        if(hint)announce(tr('Ve a ','Head to ')+named(game.hint),true)
      }
      break
    case 'home':toHome();break
    case 'restart':
      if(game){
        const first=game.history[0]?.at??game.at
        if(game.phase==='moving'&&interlock){startTrip(game.line.id,false,game.line.from);break}
        startTrip(game.line.id,false,first)
      }
      break
    case 'next':
      if(game?.line.id===lines.length-1){openPanel('album');audio.ticket()}
      else startTrip(game.line.id+1,false,game.at)
      break
    case 'again':history=[];exploring=false;startTrip(0);break
  }
}
function interrupt(){
  keyStart=tapStart=gestureStart=0
  if(link.active){stopSensor();if(panel==='calibrate')closePanel();render()}
  if(stage==='map'&&!panel)openPanel('pause')
  if(audio.ctx?.state==='running')audio.ctx.suspend().catch(()=>{})
  if(speak)window.speechSynthesis?.cancel()
}
app.addEventListener('input',e=>{
  if(e.target.id==='th'){
    threshold=Number(e.target.value)/100
    byId('thValue').textContent=e.target.value+'%'
  }else if(e.target.id==='hold'){
    hold=Number(e.target.value)
    byId('holdValue').textContent=hold+' ms'
  }else return
  if(input){input.threshold=threshold;input.hold=hold;input.invalidate()}
})
app.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el||el.disabled)return
  if(blockClick&&el.dataset.go==='pick'){blockClick=false;return}
  audio.unlock()
  const go=el.dataset.go
  if(manual&&go==='pick'&&e.detail===0){step();return}
  perform(go)
})
app.addEventListener('pointerdown',e=>{
  if(e.button!==0||!manual||panel||!e.target.closest('[data-go="pick"]'))return
  blockClick=false;audio.unlock()
  e.target.closest('button').setPointerCapture(e.pointerId)
  beginHold('tap',e.timeStamp)
})
window.addEventListener('pointerup',e=>{if(tapStart){release('tap',e.timeStamp);blockClick=true}})
window.addEventListener('pointercancel',()=>{tapStart=0;blockClick=false})
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape'){
    e.preventDefault()
    if(panel==='calibrate')perform('stop')
    else if(panel&&!['postcard','album'].includes(panel))closePanel(true)
    else if(!panel&&stage==='map')openPanel('pause')
    return
  }
  if(e.key==='Tab'&&panel){
    const controls=[...byId('dialog').querySelectorAll('button:not(:disabled),input')]
    const first=controls[0],last=controls.at(-1)
    if(e.shiftKey&&(document.activeElement===first||document.activeElement?.classList.contains('sheet'))){e.preventDefault();last?.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
    return
  }
  if(e.target.tagName==='INPUT')return
  if(panel&&!['postcard','album'].includes(panel))return
  if(e.code==='Space'||e.key==='Enter'){
    if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&(e.key==='Enter'||(panel&&e.target.closest('.sheet'))))return
    e.preventDefault();if(e.repeat)return
    audio.unlock()
    if(!panel&&manual&&stage==='map'&&!interlock&&game.phase==='choose')beginHold('keyboard',e.timeStamp)
    else primary('keyboard')
  }else if(!panel&&stage==='map'&&!e.repeat){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      if(!interlock&&game.phase==='choose'){
        game.index=(game.index+(e.key==='ArrowLeft'?-1:1)+game.options.length)%game.options.length
        game.elapsed=0;updateChoice()
      }
    }else if(e.key.toLowerCase()==='c')perform('view')
    else if(e.key.toLowerCase()==='h'&&!exploring)perform('hint')
    else if(e.key.toLowerCase()==='u'&&!exploring)perform('undo')
    else if(e.key.toLowerCase()==='p')perform('pause')
  }
})
window.addEventListener('keyup',e=>{if(keyStart&&(e.code==='Space'||e.key==='Enter'))release('keyboard',e.timeStamp)})
window.addEventListener('blur',()=>{keyStart=tapStart=0})
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();else prevTick=0})
window.addEventListener('pagehide',interrupt)
window.addEventListener('resize',()=>{view.resize();lastPins='';lastReady=false;fixRender=true})
let fixRender=true,oldFreeze=false,lastDraw=-1,slowCount=0,accum=0
function tick(now){
  const actual=prevTick?Math.max(0,(now-prevTick)/1000):0
  prevTick=now
  const dt=Math.min(.18,actual)
  const freeze=(!!panel&&!['postcard','album'].includes(panel))||document.hidden
  if(input)updateMeter(now)
  if(!freeze){
    if(game?.phase==='choose'&&!interlock){
      const choiceHeld=keyStart||tapStart||gestureStart
      if(manual){
        if(gestureStart&&(!input?.valid)){gestureStart=0}
        else if(gestureStart&&input.level<threshold*.65)release('gesture')
        if(gestureStart&&input?.valid&&!longFired&&now-gestureStart>=700){
          longFired=true
          primary('hold')
          gestureStart=0
        }
      }else if(!input?.frozenAt(now)&&game.scan(dt,whenSpeed())){
        updateChoice()
      }
      const bar=byId('sweep')
      if(bar)bar.style.transform='scaleX('+(manual?(choiceHeld?Math.min(1,(now-choiceHeld)/700):0):game.elapsed/whenSpeed())+')'
    }
    if(inTransit()&&byId('railProgress'))byId('railProgress').style.transform='scaleX('+view.progress+')'
    audio.tick(exploring?period:game?.line.id??0,view.moving&&!view.holding)
  }
  const isStatic=(freeze||reduced)&&!view.moving&&view.ready&&!interlock
  accum=freeze?0:Math.min(.18,accum+dt)
  if(!freeze&&!isStatic&&!view.economical){
    slowCount=Math.max(0,slowCount+(actual>.06?1:-.25))
    if(slowCount>=12){view.lighten();fixRender=true}
  }
  const interval=view.moving||!view.ready?0:view.economical?48:30
  const need=fixRender||!lastReady&&isStatic||freeze!==oldFreeze||!isStatic&&now-lastDraw>=interval
  if(need){
    const delta=accum
    accum=0
    view.frame(delta,freeze)
    fixRender=false;lastReady=isStatic;oldFreeze=freeze;lastDraw=now
  }
  if(!interlock&&stage==='map')pins()
  requestAnimationFrame(tick)
}
settings()
render()
installRecorder({notify:alertText,onStart:()=>{filming=true},onStop:()=>{filming=false}})
link.detect()
requestAnimationFrame(tick)
