// Original pentatonic phrases, two plucked strings, winds and a little steam.
// All voices are synthesized in the browser, after the first user action.
export class AudioTrack {
  constructor(){this.ctx=null;this.enabled=true;this.beat=0;this.playing=false}
  unlock(){
    if(!this.enabled)return
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return
      const c=this.ctx=new AC()
      this.out=c.createGain();this.out.gain.value=.47;this.out.connect(c.destination)
      const delay=c.createDelay(.6);delay.delayTime.value=.264
      const wet=c.createGain();wet.gain.value=.194
      const mix=c.createGain();mix.connect(delay);delay.connect(wet);wet.connect(this.out);wet.connect(delay);mix.connect(this.out)
      this.bus=mix
      const n=this.noise=c.createBuffer(1,Math.floor(c.sampleRate*.42),c.sampleRate)
      const data=n.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      this.clock=c.currentTime+.18
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  set(on){
    this.enabled=on
    if(on)this.unlock()
    if(this.ctx)this.out.gain.setTargetAtTime(on?.47:0,this.ctx.currentTime,.044)
    if(on)this.ping()
  }
  pluck(hz,delay=0,volume=.18,len=1,type='sine',sweep=0,attack=.007){
    if(!this.ctx||!this.enabled)return
    const c=this.ctx,time=c.currentTime+delay
    const a=c.createOscillator(),g=c.createGain()
    a.type=type;a.frequency.setValueAtTime(hz,time)
    if(sweep)a.frequency.exponentialRampToValueAtTime(hz+sweep,time+len*.62)
    g.gain.setValueAtTime(.0001,time)
    g.gain.exponentialRampToValueAtTime(volume,time+attack)
    g.gain.exponentialRampToValueAtTime(.0001,time+len)
    a.connect(g);g.connect(this.bus);a.start(time);a.stop(time+len+.035)
  }
  strings(hz,t,vol){
    this.pluck(hz,t,vol,1.56,'triangle')
    this.pluck(hz*1.006,t+.018,vol*.66,1.3)
    this.pluck(hz*2,t,vol*.38,.46)
    this.pluck(hz*3,t,vol*.19,.19)
  }
  steam(s=.06,d=.226,t=0,center=840){
    if(!this.ctx||!this.enabled)return
    const c=this.ctx,time=c.currentTime+t
    const f=c.createBiquadFilter(),src=c.createBufferSource(),g=c.createGain()
    f.type='bandpass';f.frequency.value=center;f.Q.value=1.83
    src.buffer=this.noise;src.loop=true
    g.gain.setValueAtTime(.0001,time)
    g.gain.linearRampToValueAtTime(s,time+.017)
    g.gain.exponentialRampToValueAtTime(.0001,time+d)
    src.connect(f);f.connect(g);g.connect(this.bus);src.start(time);src.stop(time+d+.02)
  }
  ping(){this.pluck(784,0,.089,.34);this.pluck(1174.66,.073,.039,.294)}
  ticket(){
    this.steam(.45,.15,0,365)
    this.pluck(124,0,.34,.13,'triangle',-71)
    ;[392,493.88,587.33,783.99,987.77].forEach((x,i)=>this.strings(x,.148+.112*i,.096))
  }
  start(){
    this.steam(.34,1.35,0,1600)
    for(const hz of [587.3,739.99,880])this.pluck(hz*.91,.041,.077,1.17,'sine',hz*.096,.101)
  }
  tick(route=0,isTravel=false,option=0){
    if(!this.enabled||!this.ctx||!this.playing)return
    const now=this.ctx.currentTime
    if(isTravel&&(!this.chug||now>this.chug)){
      this.steam(.186,.228,0,520)
      this.pluck(156,0,.079,.113,'triangle',-78)
      this.chug=now+.228
    }
    if(now<this.clock)return
    this.clock=now+.37
    const score=[0,7,12,16,19,16,12,7,-3,4,9,14,16,0,9,7,-5,2,7,14,19,14,7,2,0,7,12,16,14,12,7,4]
    const b=this.beat++%score.length
    const hz=146.832*Math.pow(2,(score[b]+[0,2,0,-3,-5][route])/12)
    this.strings(hz,0,b%4===0?.081:.048)
    if(b%8===0)this.pluck(hz*.5,0,.122,3.25,'sine',0,.024)
    if(b===3||b===6||b===10||b===12)this.pluck(hz*2,.056,.034,1.84,'sine',.44,.168)
  }
}
