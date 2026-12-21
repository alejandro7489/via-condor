import {node,Paint,v,PI,TAU,col,seed,shadows} from './paint.js'
// Herd on the southern overlook. Local +z is the llama's nose.
function makeLlama(parent,x,z,scale,yaw,cream,shade,ribbon,accent,which){
  const actor=node(parent,x,-.148,z)
  actor.rotation.y=yaw;actor.scale.setScalar(scale)
  const fur=new Paint(),wool='#fff2d5',eye='#30262a',snout='#ecd0a0'
  const body=node(actor)
  // The stance widens gently at the hooves. Each leg is a separate rigid chain.
  const legs=[]
  for(const side of [-1,1])for(const back of [-1,1]){
    const pivot=node(actor,.116*side,.444,back*.243)
    const m=new Paint()
    m.cyl(shade,0,-.192,0,.05,.399,.085,9,[0,0,side*.051])
    m.ball(cream,0,-.051,0,.109,.168,.126,null,1)
    m.ball('#573c2d',.016*side,-.404,.014,.067,.059,.081)
    m.make(pivot)
    legs.push(pivot)
  }
  fur.ball(cream,0,.526,-.022,.253,.264,.484,[0,0,0],1)
  for(let i=0;i<7;i++){
    const a=i/7*TAU
    fur.ball(cream,.129*Math.cos(a),.49+.031*Math.cos(a),-.016+.304*Math.sin(a),.147,.181,.166,null,1)
  }
  fur.ball(cream,0,.68,-.452,.104,.142,.113,[-.5,0,0],1)
  // A woven blanket and a mail satchel.
  fur.box(ribbon,0,.649,-.078,.563,.287,.413)
  fur.box(accent,0,.788,-.078,.56,.032,.282)
  for(const a of [-1,1]){
    fur.box('#147b72',a*.281,.588,-.078,.023,.151,.403)
    fur.box(accent,a*.295,.677,-.078,.013,.025,.411)
    for(let i=-2;i<=2;i++){
      fur.box(wool,a*.297,.6,-.078+i*.077,.016,.043,.043,[PI/4,0,0])
      fur.ball(accent,a*.278,.47,-.078+i*.078,.027,.061,.024)
    }
  }
  if(!which){
    fur.box('#9f4e27',.321,.575,-.06,.092,.204,.276)
    fur.box('#ffe8b4',.371,.663,-.06,.018,.117,.238)
    for(const d of [-1,1])fur.rod('#a74427',v(.384,.716,-.06+d*.114),v(.384,.638,-.06),.007)
    fur.box('#c37536',.38,.542,-.06,.021,.119,.279)
    fur.ball(accent,.403,.565,-.065,.016)
  }
  fur.make(body)
  const neck=node(body,0,.639,.286)
  const neckMesh=new Paint()
  neckMesh.rod(cream,v(0,-.084,-.04),v(0,.47,.065),.184,.121,12)
  neckMesh.ball(cream,0,.075,-.01,.19,.192,.163,null,1)
  for(const [i,c] of [ribbon,accent,ribbon].entries()){
    neckMesh.cyl(c,0,.132+i*.05,.011+i*.011,.176-i*.004,.064,.162-i*.004,14,[.163,0,0])
  }
  neckMesh.ball('#ffb633',0,.103,.189,.058,.072,.058,null,1)
  neckMesh.make(neck)
  const head=node(neck,0,.475,.062)
  const m=new Paint()
  m.ball(cream,0,.021,.035,.214,.212,.194,null,1)
  for(let i=-1;i<=1;i++)m.ball(cream,i*.096,.172-Math.abs(i)*.028,.094,.102,.085,.108,null,1)
  m.ball(snout,0,-.039,.195,.148,.111,.127,null,1)
  m.ball('#422e27',0,.008,.31,.047,.031,.023)
  for(const a of [-1,1]){
    m.rod(eye,v(0,-.016,.319),v(0,-.057,.318),.006)
    m.rod(eye,v(0,-.057,.318),v(a*.05,-.071,.306),.006)
    m.rod(eye,v(a*.05,-.071,.306),v(a*.082,-.052,.294),.005)
    m.ball('#eaa07a',a*.156,-.012,.142,.037,.017,.027)
  }
  m.make(head)
  const eyes=node(head,0,.063,.168),iris=new Paint(),ears=[]
  for(const a of [-1,1]){
    iris.ball(eye,a*.128,.002,.009,.032,.049,.033,null,1)
    iris.ball('#fff7d6',a*.13+.007,.021,.041,.011,.014,.009)
    const ear=node(head,.113*a,.142,-.034),p=new Paint()
    p.ball(cream,0,.127,0,.059,.162,.058,null,1)
    p.ball('#e09874',0,.141,.036,.036,.11,.026,null,1)
    p.ball(ribbon,0,.268,-.004,.034,.042,.034)
    p.make(ear);ears.push(ear)
  }
  iris.make(eyes)
  shadows(actor,[[0,.023,-.025,.89,1.191]])
  return (time,pose)=>{
    const t=time+which*2.36
    const grazing=pose?0:Math.pow(Math.max(0,Math.sin(t*.715)),4)
    const gaze=pose?Math.sin(t*.835)*.19-yaw*.78:.3*Math.sin(t*.571)
    head.rotation.y=gaze
    head.rotation.z=.105*Math.sin(t*1.43)
    neck.rotation.x=.043+.028*Math.sin(t*2.78)+grazing*1.26
    neck.rotation.z=.058*Math.cos(t*1.357)
    body.position.y=Math.sin(t*2.15)*.009
    ears[0].rotation.z=.184+.23*Math.pow(Math.max(0,Math.sin(t*3.65)),8)
    ears[1].rotation.z=-.202-.116*Math.sin(t*1.63)
    eyes.scale.y=Math.max(.07,1-1.3*Math.pow(Math.max(0,Math.cos(t*1.658+2.76)),149))
    legs[which%4].rotation.x=.108*Math.sin(t*1.355)
  }
}
export function herd(scene){
  const group=node(scene)
  const adults=[
    makeLlama(group,-6.071,7.942,1.436,-.79,'#fff1d3','#d9b891','#cb3325','#ffcf43',0),
    makeLlama(group,-7.24,8.123,1.009,.69,'#d48d53','#aa6842','#0c6867','#ffd96d',1),
    makeLlama(group,5.59,7.52,1.071,-1.241,'#ffefce','#d29162','#b14334','#ffc945',2)
  ]
  const blooms=new Paint(),r=seed(234981)
  for(let i=0;i<92;i++){
    const x=-8.45+r()*2.9,z=7.64+r()*.95
    if(Math.abs(x+6.075)<.4||Math.abs(x+7.24)<.28||x>-5.91&&z>8.48)continue
    const tip=v(x+r()*.091,-.035+r()*.222,z)
    blooms.rod('#427839',v(x,-.185,z),tip,.012,.009,4)
    for(let k=0;k<5;k++){
      const a=k*TAU/5
      blooms.ball(['#eb4929','#ffb72a','#fff4ad'][i%3],tip.x+.036*Math.cos(a),tip.y+.041*Math.sin(a),tip.z,.033,.038,.017)
    }
    blooms.ball('#ffdc53',tip.x,tip.y,tip.z+.016,.022)
  }
  blooms.make(group)
  return {update(t,photo){for(const animate of adults)animate(t,photo)}}
}
// A burst of paper and woven colours when a letter reaches its town.
export function paper(parent){
  const group=node(parent),r=seed(4501),pieces=[]
  for(let i=0;i<5;i++){
    const g=new Paint()
    for(let j=0;j<13;j++){
      const width=.022+r()*.039
      g.box(['#f8b936','#f25531','#1cb893','#ffefb6','#da3c58'][i],(r()-.5)*6,2.3+r()*5,(r()-.5)*1.13,width,width*1.52,.007,[r()*PI,r()*PI,r()*PI])
    }
    const p=g.make(group,{unlit:true,cast:false})
    pieces.push(p)
  }
  group.visible=false
  return (time,active)=>{
    group.visible=active&&time<4.7
    if(!group.visible)return
    group.position.set(-6.5,0,8.935)
    for(const [i,m] of pieces.entries()){
      m.position.set(.32*Math.sin(2*time+i*.721),.53*Math.sin(time*1.74+i*.93)-time*1.803,0)
      m.rotation.set(0,.069*Math.cos(time*1.81+i*.76),.189*Math.cos(time*1.42+i))
    }
  }
}
