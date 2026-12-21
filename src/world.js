import * as T from 'three'
import {node,PI,v,clamp,ease,mix} from './paint.js'
import {landscape} from './landscape.js'
import {railway} from './tracks.js'
import {locomotive} from './locomotive.js'
import {towns,neighbors} from './railway.js'
import {herd,paper} from './herd.js'
import {survey,planLift} from './clearance.js'
import {scale,cameraFor,lens,routePath,viewModes} from './ride.js'
const sunlight=[
  ['#e7f7ff','#c8967f','#fff1c8','#a1d2d5',1.38,2.44],
  ['#ebfaff','#edbd99','#fff0c6','#d5e3d7',1.82,2.08],
  ['#dfebff','#d8a37d','#ffdb98','#e4d0b7',1.695,2.03],
  ['#efccf9','#eda98f','#ffab53','#f5ae93',1.407,2.34],
  ['#afcbff','#aa8ab9','#ffce89','#70728c',.96,1.427]
]
export function world(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.12,170)
  const hemi=new T.HemisphereLight('#ffffff','#ffffff',1.48),sun=new T.DirectionalLight('#fff5df',2.32)
  sun.position.set(-15,21,11)
  sun.castShadow=true
  const sc=sun.shadow.camera
  Object.assign(sc,{near:.2,far:78,left:-20,right:20,top:18,bottom:-18});sc.updateProjectionMatrix()
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.normalBias=.024;sun.shadow.bias=-.00034;sun.shadow.radius=2
  scene.add(sun,hemi,sun.target)
  const fill=new T.DirectionalLight('#fff4e2',.51)
  fill.position.set(1,6,-6);scene.add(fill)
  scene.fog=new T.FogExp2('#e5d7b8',.023)
  const terrain=node(scene),moving=node(scene)
  const train=locomotive(moving)
  const rail=railway(terrain,moving), land=landscape(scene,rail.curves,terrain)
  const herdActors=herd(terrain),confetti=paper(moving)
  let souvenir=false,arrivalT=0
  const clearance=survey(terrain)
  let plate=null,dirty=true,slow=false
  // The map camera is fixed. Render the town and its shadows once per lighting
  // change, leaving frame time to the locomotive, switch arrows and native SDK.
  function render(){
    if(story!==1||!overview||shot!=='map'||souvenir){
      if(plate&&story===0&&!overview){plate.dispose();plate=null}
      renderer.render(scene,camera)
      return
    }
    const sky=scene.background
    if(!plate||dirty){
      const size=renderer.getDrawingBufferSize(new T.Vector2())
      if(plate){plate.dispose()}
      plate=new T.WebGLRenderTarget(size.x,size.y,{samples:slow?0:2,colorSpace:T.SRGBColorSpace})
      plate.texture.colorSpace=T.SRGBColorSpace
      moving.visible=false
      renderer.setRenderTarget(plate)
      renderer.shadowMap.needsUpdate=true
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      moving.visible=true
      dirty=false
    }
    scene.background=plate.texture
    terrain.visible=false
    renderer.shadowMap.enabled=false
    renderer.render(scene,camera)
    renderer.shadowMap.enabled=true
    scene.background=sky
    terrain.visible=true
  }
  let W=1,H=1,ratio=1,portrait=false,day=-1,travel=null
  let story=0,overview=false,anim=0,reduce=false,route=null
  let zoom=1,elapsed=0,aimX=0,aimY=0,panX=0,panY=0
  const look=v(),eye=v(),home=v(),map=v(),mapAim=v()
  function cropSky(){
    if(!scene.background)return
    const u=Math.min(1,ratio/(1536/896)),w=Math.min(1,(1536/896)/ratio)
    scene.background.repeat.set(u,w)
    scene.background.offset.set(.73*(1-u),.81*(1-w))
  }
  function season(i){
    if(day===i)return
    dirty=true
    day=i
    land.season(i);cropSky()
    const [sky,ground,beam,haze,strength,bright]=sunlight[i]
    hemi.color.set(sky);hemi.groundColor.set(ground);sun.color.set(beam)
    hemi.intensity=strength;sun.intensity=bright;scene.fog.color.set(haze)
    fill.intensity=i===4?.38:.6
    renderer.shadowMap.needsUpdate=true
  }
  function resize(){
    W=canvas.clientWidth;H=canvas.clientHeight
    if(!W||!H)return
    dirty=true
    const pixels=slow?Math.min(1,Math.sqrt(1040000/(W*H))):Math.min(1.8,Math.max(1.14,window.devicePixelRatio||1),Math.sqrt(2300000/(W*H)))
    renderer.setPixelRatio(pixels)
    renderer.setSize(W,H,false)
    ratio=W/H;portrait=ratio<.87
    camera.aspect=ratio
    cropSky()
    camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate=true
  }
  function framing(t){
    // Move the lens as well as the eye, from a locomotive close-up to a readable map.
    const f=ease(clamp(t)),k=reduce?0:1
    const ar=Math.max(ratio,.352)
    const narrow=ar<.87, small=ar<1.24
    const sy=Math.min(1,ar/1.58)
    const baseY=narrow?1.31:1.61
    const dx=narrow?1.37:-1.29*sy
    home.set(dx-3.872,baseY+(narrow?.95:.692),6.08+(narrow?11.27:9.31))
    home.x+=k*(.164*Math.sin(anim*.217)+panX*.335)
    home.y+=k*(.046*Math.sin(anim*.417)+panY*.095)
    const aim=v(dx,baseY,6.08)
    const hfov=narrow?49.5:Math.max(27,Math.min(51,38.3*Math.pow(1.64/ar,.69)))
    const mfov=26,half=Math.tan(mfov*PI/360)
    // Map is rotated on a phone to fit the long axis of the railway.
    const hFit=narrow?Math.max(34.2,18.45/ar):Math.max(20.64,30.42/ar)
    const distance=hFit/2/half/zoom
    const a=narrow?1.12:.909
    mapAim.set(narrow?-.44:0,0,narrow?0:-.22)
    map.set(narrow?-distance*Math.cos(a):0,distance*Math.sin(a),narrow?0:distance*Math.cos(a)).add(mapAim)
    eye.copy(home).lerp(map,f);eye.y+=Math.sin(f*PI)*3.25
    look.copy(aim).lerp(mapAim,f)
    camera.position.copy(eye)
    camera.fov=mix(hfov,mfov,f)
    camera.lookAt(look)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    scene.fog.density=mix(.024,Math.min(.0045,.188/distance),f)
    scene.fog.density*=(day===4?1.16:1)
  }
  function pose(path,distance,size=scale,delta=0){
    const head=path.position(distance)
    train.place(head.c,head.t,head.d,size,delta,path.rear(distance,size))
  }
  let mode='cinema',counter=0,arrived=null,shot='map',skip=false,held=false
  let lookSide=0,lookHeight=0,drag=null,turned=0
  const initialPath=routePath(rail.curves,{id:0,to:'flor',reverse:false},5)
  function atStation(where){
    if(arrived&&arrived.to===where){pose(arrived,arrived.length);return}
    const sel=neighbors(where,route?.line.closed)[0]
    const c=routePath(rail.curves,sel)
    pose(c,0)
  }
  function setHome(){
    overview=false;travel=null;route=null;arrived=null;shot='map';counter=0;held=false;lookSide=lookHeight=0
    season(0);rail.close([]);rail.highlight(null)
    renderer.shadowMap.needsUpdate=true
  }
  function open(j,first=false){
    overview=true;route=j;travel=null;shot='map';held=false;lookSide=lookHeight=0
    season(j.line.light);rail.close(j.line.closed);rail.highlight(null)
    if(first||j.line.id===0&&!j.history.length)counter=0
    if(!first || reduce || j.at!=='lago'){
      story=1;atStation(j.at)
    }else story=0
    dirty=true
    renderer.shadowMap.needsUpdate=true
  }
  function ride(choice,done,quick=false){
    const path=routePath(rail.curves,choice,arrived?.id)
    const number=counter
    if(!quick)counter++
    const dur=reduce?.022:quick?1.25:mode==='map'?2.96:4.28+path.length*.121
    travel={...path,number,dur,done,quick,elapsed:0,last:0,u:0}
    skip=false;held=false;lookSide=lookHeight=0;turned=0
    renderer.shadowMap.needsUpdate=true
  }
  function updateTrain(dt){
    if(story<1||!overview){
      const t=mix(.424,0,ease(story))
      pose(initialPath,t*initialPath.length,mix(1,scale,ease(story)))
    }else if(travel){
      const f=travel
      f.elapsed=skip||reduce?f.dur:Math.min(f.elapsed+(held?0:dt),f.dur)
      const t=clamp(f.elapsed/f.dur)
      const u=f.u=mix(t,ease(t),.81)
      pose(f,u*f.length,scale,(u-f.last)*f.length/scale)
      f.last=u
      if(t>=1){
        travel=null;arrived=f;shot='map';skip=false
        f.done()
      }
    }
    shot=travel&&!travel.quick?cameraFor(mode,travel,reduce):'map'
    train.update(anim,day===4?1:0,reduce,story<.5,shot==='cab')
  }
  function direct(){
    if(souvenir){
      const narrow=ratio<.87
      const s=reduce?1:ease(clamp(arrivalT/3.03))
      camera.position.set(narrow?-6.721:-7.94+.32*s,narrow?1.18:1.13-.15*s,narrow?11.94:12.27-.34*s)
      camera.fov=narrow?66:clamp(42.4/Math.pow(ratio/1.689,.46),39.8,55)
      camera.lookAt(narrow?-6.69:-7.512,narrow?-.34:.83,7.94)
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
      scene.fog.density=.033
      return
    }
    if(shot==='map'||!travel){framing(story);return}
    const {eye,aim,fov,roll,fog}=lens(shot,travel,travel.u,ratio)
    const key=shot+ratio
    if(travel.planKey!==key){
      travel.lift=planLift(lens,shot,travel,ratio,clearance)
      travel.planKey=key
    }
    eye.y+=travel.lift(travel.u)
    if(held && !reduce){
      if(shot==='cab'){
        aim.sub(eye).applyAxisAngle(v(0,1,0),clamp(lookSide,-1.17,1.17)).add(eye)
        aim.y+=lookHeight
      }else{
        const offset=eye.clone().sub(aim)
        const angle=lookSide+.155*Math.sin(turned*.53)
        offset.applyAxisAngle(v(0,1,0),angle)
        eye.copy(aim).add(offset);eye.y+=lookHeight
        const pt=travel.position(travel.u*travel.length)
        eye.y=Math.max(.72,eye.y,Math.min(9,clearance(eye,pt.point,pt.tangent)))
      }
    }
    camera.fov=fov
    camera.position.copy(eye)
    camera.lookAt(aim)
    camera.rotateZ(roll)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    scene.fog.density=fog*(day===4?1.11:1)
  }
  let completed
  function frame(dt,freeze=false){
    if(!freeze){
      if(!reduce)anim+=dt
      elapsed+=dt
      if(held)turned+=dt
      panX=mix(panX,aimX,Math.min(1,dt*3));panY=mix(panY,aimY,Math.min(1,dt*3))
      const before=story
      if(overview)story=reduce?1:clamp(story+dt/1.6)
      else story=reduce?0:clamp(story-dt/1.3)
      renderer.shadowMap.autoUpdate=false
      if(story!==before&&story<1)renderer.shadowMap.needsUpdate=true
      updateTrain(dt)
      if(souvenir)arrivalT+=dt
      herdActors.update(anim,souvenir)
      confetti(arrivalT,souvenir&&!reduce)
      direct()
      if(overview && story===1 && completed){const cb=completed;completed=null;cb()}
      land.update(anim,story>.6&&shot==='map'&&!souvenir)
      rail.update(anim,reduce)
    }else direct()
    render()
  }
  const project=(x,y,z)=>{
    const p=v(x,y,z).project(camera)
    return [(p.x+1)*W*.5,(1-p.y)*H*.5]
  }
  function pin(at,y=1.29){
    const t=towns[at];return project(t.x,y,t.z)
  }
  resize();season(0)
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){
    aimX=e.offsetX/W-.5;aimY=e.offsetY/H-.5
  }})
  canvas.addEventListener('pointerdown',e=>{
    if(!held||reduce||shot==='map')return
    drag={x:e.clientX,y:e.clientY,turn:lookSide,h:lookHeight}
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(drag&&held){
      lookSide=drag.turn+(e.clientX-drag.x)/W*PI*1.65
      lookHeight=clamp(drag.h+(e.clientY-drag.y)/H*4,-1.04,4.2)
    }
  })
  for(const code of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(code,()=>{drag=null})
  return {
    resize,frame,pin,ride,
    home(){completed=null;setHome()},
    map(j,first,ready){open(j,first);completed=ready},
    show(selection){rail.highlight(selection)},
    set reduced(x){reduce=x},
    set mode(x){if(viewModes.includes(x)){mode=x;shot=travel&&!travel.quick?cameraFor(mode,travel,reduce):'map'}},
    get mode(){return mode},
    get shot(){return shot},
    get holding(){return held},
    set holding(b){held=!!travel&&b;lookHeight=lookSide=0;turned=0;drag=null},
    light(i){season(i)},
    set postcard(x){souvenir=x;arrivalT=0;confetti(0,false);renderer.shadowMap.needsUpdate=true},
    get progress(){return travel?.u??0},
    skip(){skip=true},
    get economical(){return slow},
    lighten(){if(!slow){slow=true;resize()}},
    get isMap(){return story===1&&shot==='map'},
    get moving(){return !!travel},
    get overview(){return overview},
    get ready(){return story===(overview?1:0)},
    get triangleCount(){return renderer.info.render.triangles},
    get drawCalls(){return renderer.info.render.calls}
  }
}
