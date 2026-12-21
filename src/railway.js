// A route is a real piece of track. The renderer and the route solver use the same graph.
// Coordinates are x,z on the plateau. y=0 is the level of the rail head.
export const towns = {
  flor:  { x:-6.65, z: 5.35, es:'Flor',   en:'Bloom',  color:'#cd4861', icon:'flower' },
  valle: { x:-12.4, z:-0.15, es:'Valle', en:'Valley', color:'#3b835e', icon:'leaf' },
  pico:  { x:-6.25, z:-6.35, es:'Cima',  en:'Peak',   color:'#6a70a6', icon:'peak' },
  sol:   { x: 6.40, z:-6.45, es:'Sol',   en:'Sun',    color:'#c86826', icon:'sun' },
  torre: { x:12.40, z:-0.25, es:'Torre', en:'Tower',  color:'#a55241', icon:'tower' },
  lago:  { x: 6.55, z: 5.55, es:'Lago',  en:'Lake',   color:'#12788a', icon:'wave' },
  paso:  { x:-0.10, z: 0.05, es:'Paso',  en:'Pass',   color:'#465950', icon:'diamond' }
}
export const tracks = [
  ['lago','flor',   3.75,6.52, -2.55,6.36],
  ['flor','valle', -9.8,4.7, -12.15,2.30],
  ['valle','pico', -12.7,-4.4, -9.3,-6.08],
  ['pico','sol', -2.95,-6.57, 2.14,-7.06],
  ['sol','torre', 9.6,-6.02, 12.35,-4.10],
  ['torre','lago', 12.41,2.6, 9.2,5.0],
  ['valle','paso', -7.8,-0.98, -4.4,0.66],
  ['paso','torre', 4.1,-0.56, 8.0,0.56],
  ['pico','paso', -3.45,-5.19, -3.32,-1.48],
  ['lago','paso', 3.05,4.5, 3.45,1.35],
]
export const lines = [
  { id:0, from:'lago', mail:['flor'], closed:[], light:0, name:['La primera carta','First letter'],
    note:['Llegaron tus semillas. En primavera, la ladera será roja.','Your seeds arrived. The hillside will be red in spring.'] },
  { id:1, from:'flor', mail:['pico','valle'], closed:[], light:1, name:['Aire de altura','High country'],
    note:['Con tu lana tejimos bufandas para toda la cuadrilla.','Your wool made enough scarves for the entire crew.'] },
  { id:2, from:'pico', mail:['torre','sol'], closed:[3], light:2, name:['El puente en obras','Bridge repairs'],
    note:['Volvió el relojero. Mañana las campanas darán la hora.','The clockmaker is back. Tomorrow the bells will ring on time.'] },
  { id:3, from:'sol', mail:['valle','lago','paso'], closed:[4,6], light:3, name:['La vía del río','Along the river'],
    note:['El mapa llegó justo a tiempo para cruzar el río.','Your map arrived just in time for the river crossing.'] },
  { id:4, from:'valle', mail:['flor','pico','torre'], closed:[8,5], light:4, name:['Última luz','Last light'],
    note:['Todos recibieron su invitación. La fiesta puede empezar.','Every invitation arrived. Let the festival begin.'] },
]
// No forced re-position after a different successful order. Dispatch next shift from there.
export function neighbors(at, closed=[]) {
  return tracks.flatMap(([a,b],i)=> !closed.includes(i) && (a===at || b===at)
    ? [{id:i,to:a===at?b:a,reverse:b===at}] : [])
}
export function shortest(at, mail, closed=[]) {
  const waiting=mail.filter(x=>x!==at)
  const q=[{at,mail:waiting,path:[]}], visited=new Set()
  for(let i=0;i<q.length;i++){
    const cur=q[i], k=cur.at+'|'+cur.mail.join(',')
    if(visited.has(k)) continue
    if(!cur.mail.length) return cur.path
    visited.add(k)
    for(const {to} of neighbors(cur.at,closed)){
      q.push({at:to,mail:cur.mail.filter(x=>x!==to),path:[...cur.path,to]})
    }
  }
  throw new Error('Unreachable delivery')
}
export const timings=[2,3.25,5.25,8]
export class Journey {
  constructor(id=0, from=lines[id].from,explore=false) {
    this.explore=explore
    this.line=explore?{id:0,from,light:0,name:['Paseo libre','Free ride'],mail:[],closed:[]}:lines[id]
    this.at=from
    this.pending=this.line.mail.filter(x=>x!==from)
    this.initial=[...this.pending]
    this.best=shortest(from,this.pending,this.line.closed).length
    this.history=[]
    this.phase='choose'
    this.resetScan()
  }
  resetScan() {
    this.options=neighbors(this.at,this.line.closed)
    const prev=this.history.at(-1)?.at
    if(prev) this.options.sort((a,b)=>(a.to===prev)-(b.to===prev))
    this.index=0
    this.elapsed=0
    this.elapsedTurn=0
  }
  get visited(){return new Set([...this.history.map(h=>h.at),this.at])}
  get pick(){return this.options[this.index]}
  get perfect(){return !this.pending.length && this.history.length===this.best}
  get hint(){return this.explore?this.options.find(x=>!this.visited.has(x.to))?.to||this.pick.to:shortest(this.at,this.pending,this.line.closed)[0]}
  scan(dt,seconds){
    if(this.phase!=='choose') return false
    this.elapsed+=dt
    this.elapsedTurn+=dt
    if(this.elapsed<seconds) return false
    const steps=Math.floor(this.elapsed/seconds)
    this.elapsed-=steps*seconds
    this.index=(this.index+steps)%this.options.length
    return true
  }
  choose(to=this.pick?.to){
    if(this.phase!=='choose') return null
    const selected=this.options.find(o=>o.to===to)
    if(!selected) return null
    this.phase='moving'
    this.selected=selected
    return selected
  }
  arrive(){
    if(this.phase!=='moving') return false
    this.history.push({at:this.at,edge:this.selected,pending:[...this.pending]})
    this.at=this.selected.to
    const delivered=this.pending.includes(this.at)
    this.pending=this.pending.filter(x=>x!==this.at)
    this.phase=this.explore||this.pending.length?'choose':'stamp'
    this.resetScan()
    return delivered
  }
  back(){
    if(this.phase!=='choose'||!this.history.length) return null
    const {at,edge,pending}=this.history.pop()
    this.at=at; this.pending=pending; this.resetScan()
    return {...edge,to:at,reverse:!edge.reverse}
  }
}
