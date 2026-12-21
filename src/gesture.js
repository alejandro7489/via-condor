// The score is a switch position, never a claim about how the player feels.
// Only two short calibration windows exist in memory. There is no saved face profile.
const clamp = x=>Math.max(0,Math.min(1,x))
function percentile(list,q){
  const a=[...list].sort((x,y)=>x-y)
  return a[Math.floor((a.length-1)*q)]
}
export class SmileSwitch {
  constructor(hold=280,threshold=.65){
    this.threshold=clamp(threshold)
    this.hold=hold
    this.blinkUntil=0
    this.blinkCount=0
    this.phase='rest'
    this.last=-Infinity
    this.samples=[]
    this.low=0
    this.high=1
    this.level=0
    this.progress=0
    this.invalidate()
  }
  invalidate(){
    this.valid=false
    this.armed=false
    this.candidate=null
    this.neutral=null
    this.since=null
    this.progress=0
    this.level=0
    this.samples=[]
  }
  blink(now){
    // Never select on a blink. Give the player back the time the option was out of sight.
    if(this.phase!=='live'||!this.valid||now<this.blinkUntil+480)return false
    this.blinkUntil=now+490
    this.blinkCount++
    return true
  }
  frozenAt(now){return this.freeze||now<this.blinkUntil}
  check(now){
    if(now-this.last>520 && this.valid) this.invalidate()
    return this.valid
  }
  input(value,now){
    if(!Number.isFinite(now)||now<=this.last)return null
    this.check(now)
    this.last=now
    if(!Number.isFinite(value)||value<0||value>1){ this.invalidate();return null }
    this.valid=true
    if(this.phase==='rest'){
      this.since??=now
      this.samples.push(value)
      this.progress=clamp((now-this.since)/1500)
      this.level=value
      if(this.progress===1 && this.samples.length>=6){
        this.low=percentile(this.samples,.8)
        this.samples=[]
        this.progress=0
        this.since=null
        if(this.low>.89)return 'retry'
        this.phase='smile'
        return 'smile'
      }
    } else if(this.phase==='smile'){
      this.level=clamp((value-this.low)/(1-this.low))
      if(value-this.low<.1){this.since=null;this.samples=[];this.progress=0;return null}
      this.since??=now
      this.samples.push(value)
      this.progress=clamp((now-this.since)/600)
      if(this.progress===1 && this.samples.length>=3){
        this.high=percentile(this.samples,.65)
        this.phase='release'
        this.samples=[]
        this.progress=0
        return 'release'
      }
    } else {
      this.level=clamp((value-this.low)/(this.high-this.low))
      if(!this.armed){
        if(this.level<=Math.min(.32,this.threshold*.52))this.neutral??=now
        else this.neutral=null
        this.progress=this.neutral==null ? 0 : clamp((now-this.neutral)/360)
        if(this.progress===1){
          this.armed=true
          this.progress=0
          if(this.phase==='release'){this.phase='live';return 'ready'}
        }
      } else {
        if(this.level>=this.threshold)this.candidate??=now
        if(this.level<this.threshold*.79)this.candidate=null
        this.progress=this.candidate===null?0:clamp((now-this.candidate)/this.hold)
        if(this.progress===1){
          this.armed=false
          this.candidate=null
          this.neutral=null
          this.progress=0
          return 'press'
        }
      }
    }
    return null
  }
  get freeze(){return !this.valid||!this.armed||this.candidate!==null}
}


// An optional second switch. It is deliberately stricter than the calibrated
// primary control. It may only move the highlight or change the camera.
export class SecondSwitch {
  constructor(){this.reset()}
  reset(){this.armed=false;this.start=null;this.neutral=null;this.last=-Infinity;this.level=0}
  input(value,now){
    if(!Number.isFinite(value)||value<0||value>1){this.reset();return false}
    if(now<=this.last)return false
    if(now-this.last>520)this.reset()
    this.last=now;this.level=value
    if(value<.23){
      this.neutral??=now
      if(now-this.neutral>=350)this.armed=true
    }else this.neutral=null
    if(!this.armed)return false
    if(value<.51)this.start=null
    if(value>=.68)this.start??=now
    if(this.start!==null&&now-this.start>=320){
      this.start=null;this.armed=false
      return true
    }
    return false
  }
}
