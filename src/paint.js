import * as T from 'three'
export const PI=Math.PI,TAU=2*PI,v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const mix=(a,b,f)=>a+(b-a)*f
export const ease=t=>t*t*(3-2*t)
export function seed(s){
  return ()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s); s=s+0x6D2B79F5|0;return ((s^s>>>14)>>>0)/4294967296}
}
export function pick(r,a){return a[Math.floor(r()*a.length)]}
const colors=new Map(),geos=new Map(),unitY=v(0,1,0)
export function col(c){
  if(c?.isColor)return c
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
}
export const tint=(c,f)=>col(c).clone().multiplyScalar(f)
const mat=new T.Matrix4(),rot=new T.Quaternion(),scale=v(),pos=v(),p=v(),n=v(),normal=new T.Matrix3()
const euler=new T.Euler()
function cached(k,create){
  if(!geos.has(k)){
    let g=create()
    if(g.index)g=g.toNonIndexed()
    geos.set(k,g)
  }
  return geos.get(k)
}
// Repeated primitives become one vertex-coloured draw per rigid object, not per brick.
export class Paint{
  constructor(){this.p=[];this.n=[];this.c=[];this.uv=[]}
  geo(g,c,x,y,z,sx,sy,sz,angles){
    if(angles?.isQuaternion)rot.copy(angles)
    else if(angles)rot.setFromEuler(euler.set(...angles))
    else rot.identity()
    mat.compose(pos.set(x,y,z),rot,scale.set(sx,sy,sz))
    normal.getNormalMatrix(mat)
    const a=g.attributes,cc=col(c)
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(mat)
      n.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize()
      this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(cc.r,cc.g,cc.b)
    }
    return this
  }
  box(c,x,y,z,w,h,d,ang){return this.geo(cached('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,ang)}
  cyl(c,x,y,z,r,h,top=r,count=10,ang){
    const f=Math.round(top/r*100)/100
    return this.geo(cached('cyl'+f+'_'+count,()=>new T.CylinderGeometry(f,1,1,count)),c,x,y,z,r,h,r,ang)
  }
  ball(c,x,y,z,rx,ry=rx,rz=rx,ang,detail=0){
    return this.geo(cached('ball'+detail,()=>new T.IcosahedronGeometry(1,detail)),c,x,y,z,rx,ry,rz,ang)
  }
  ring(c,x,y,z,r,b,ang=[PI/2,0,0],count=24){
    const f=Math.round(b/r*1000)/1000
    return this.geo(cached('ring'+f+'_'+count,()=>new T.TorusGeometry(1,f,6,count)),c,x,y,z,r,r,r,ang)
  }
  rod(c,a,b,r,r2=r,count=6){
    const o=v().subVectors(b,a)
    if(o.lengthSq()<.0000001)return
    const m=a.clone().lerp(b,.5)
    this.cyl(c,m.x,m.y,m.z,r,o.length(),r2,count,new T.Quaternion().setFromUnitVectors(unitY,o.normalize()))
  }
  bar(c,a,b,w,d=w){
    const o=v().subVectors(b,a),m=a.clone().lerp(b,.5)
    if(o.lengthSq()<.0000001)return
    this.box(c,m.x,m.y,m.z,w,o.length(),d,new T.Quaternion().setFromUnitVectors(unitY,o.normalize()))
  }
  tri(c,a,b,d){
    n.subVectors(d,b).cross(p.subVectors(a,b)).normalize()
    const cc=col(c)
    for(const t of [a,b,d]){
      this.p.push(t.x,t.y,t.z);this.n.push(n.x,n.y,n.z);this.c.push(cc.r,cc.g,cc.b)
    }
  }
  quad(c,a,b,d,e){this.tri(c,a,b,d);this.tri(c,d,e,a)}
  make(parent,opt={}){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    const args={vertexColors:true,side:opt.double?T.DoubleSide:T.FrontSide}
    const material=opt.material||(opt.unlit?new T.MeshBasicMaterial(args):new T.MeshLambertMaterial(args))
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=opt.cast??!opt.unlit
    mesh.receiveShadow=opt.receive??!opt.unlit
    this.p=[];this.n=[];this.c=[]
    parent?.add(mesh)
    return mesh
  }
}
export const node=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
}
export function fadeMap(soft=true){
  const a=document.createElement('canvas');a.width=a.height=96
  const ctx=a.getContext('2d')
  const g=ctx.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'#fff')
  g.addColorStop(soft?.35:.65,soft?'#ffffff70':'#ffffffe8')
  g.addColorStop(1,'#ffffff00')
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  return new T.CanvasTexture(a)
}
let glowMap
export function glow(parent,x,y,z,r,color,opacity=1){
  glowMap??=fadeMap()
  const a=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,depthWrite:false,transparent:true,opacity,blending:T.AdditiveBlending}))
  parent.add(a);a.position.set(x,y,z);a.scale.set(r,r,1)
  return a
}
export function shadows(parent,points){
  const g=new T.PlaneGeometry(1,1),map=fadeMap(false)
  const mat=new T.MeshBasicMaterial({color:'#48260d',map,transparent:true,depthWrite:false,opacity:.25})
  const mesh=new T.InstancedMesh(g,mat,points.length)
  const t=new T.Object3D()
  for(const [i,[x,y,z,rx,rz]] of points.entries()){
    t.position.set(x,y,z);t.scale.set(rx,rz,1);t.rotation.x=-PI/2
    t.updateMatrix()
    mesh.setMatrixAt(i,t.matrix)
  }
  parent.add(mesh)
  return mesh
}
