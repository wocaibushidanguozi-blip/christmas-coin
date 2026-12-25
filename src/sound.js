import { TRACKS } from './tracks.js';
const hz=m=>440*Math.pow(2,(m-69)/12);
export class Sound{
  constructor(){this.c=null;this.off=false;this.cur=null;this.last=null;this.sinceRare=0;this.t0=performance.now()/1000}
  now(){return this.c&&this.c.state==='running'?this.c.currentTime:(performance.now()/1000-this.t0)}
  wake(){
    if(!this.c){
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C();if(navigator.audioSession)navigator.audioSession.type='playback'; // iPhone: sound even with the ring switch off

      this.out=c.createGain();this.out.gain.value=this.off?0:1;const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=6;lim.attack.value=.004;lim.release.value=.16;this.out.connect(lim).connect(c.destination);this.lim=lim;
      const n=c.sampleRate*2.8|0,ir=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=((Math.random()*2-1)-lp)*(.75-.55*t);d[i]=lp*Math.pow(1-t,3.2)*Math.min(1,i/600)}}
      this.rev=c.createConvolver();this.rev.buffer=ir;const g=c.createGain();g.gain.value=.55;this.rev.connect(g).connect(this.out);
      const m=c.sampleRate*2,nb=this.noise=c.createBuffer(1,m,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<m;i++)d[i]=Math.random()*2-1;
      const cb=this.crackle=c.createBuffer(1,m*2,c.sampleRate),e=cb.getChannelData(0);let q=0;for(let i=0;i<m*2;i++){q=q*.72+(Math.random()<.00022?(Math.random()*2-1)*.9:0);e[i]=q+(Math.random()*2-1)*.018}
      const fz=this.fizz=c.createBuffer(1,m,c.sampleRate),z=fz.getChannelData(0);let e2=0;for(let i=0;i<m;i++){if(Math.random()<22/c.sampleRate)e2=Math.random();e2*=.994;z[i]=(Math.random()*2-1)*e2}
      const cv=this.curve=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;cv[i]=Math.tanh(x*2.4)}
    }
    if(this.c.state!=='running')this.c.resume();
  }
  toggle(){this.off=!this.off;if(this.out)this.out.gain.setTargetAtTime(this.off?0:1,this.c.currentTime,.05);return this.off}
  env(t,a,d,dst,at=.002,hold=0){const g=this.c.createGain();g.gain.setValueAtTime(1e-5,t);g.gain.linearRampToValueAtTime(a,t+at);if(hold)g.gain.setValueAtTime(a,t+at+hold);g.gain.exponentialRampToValueAtTime(1e-5,t+at+hold+d);g.connect(dst);return g}
  osc(type,f,t,end,dst,det=0){const o=this.c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;o.connect(dst);o.start(t);o.stop(end);return o}
  lp(f,q,dst,type='lowpass'){const b=this.c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(dst);return b}
  part(f,t,a,d,dst,type='sine',at=.002){this.osc(type,f,t,t+at+d+.02,this.env(t,a,d,dst,at))}
  bus(pan=0,wet=.4){const c=this.c,g=c.createGain(),w=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;w.gain.value=wet;g.connect(p);p.connect(this.out);p.connect(w).connect(this.rev);return g}
  nz(t,a,d,dst,type,f,q=.8,at=.001){const s=this.c.createBufferSource();s.buffer=this.noise;s.loop=true;s.connect(this.lp(f,q,this.env(t,a,d,dst,at),type));s.start(t,Math.random()*1.5);s.stop(t+at+d+.02);return s}

  /* ---- coin ---- */
  flick(k=1){if(!this.c)return;const t=this.c.currentTime,b=this.bus(0,.5);[[4210,.07,1.5],[6890,.045,1.0],[9730,.03,.6],[2310,.03,.35]].forEach(([f,a,d])=>this.part(f*(1+Math.random()*.01),t,a*k,d,b));}
  clink(s,x){if(!this.c)return;const t=this.c.currentTime;if(t-(this.lc||0)<.018)return;this.lc=t;const a=Math.min(1,s/13)**1.15*.32,b=this.bus(Math.max(-.6,Math.min(.6,x/4)),.3),r=.97+Math.random()*.06;
    [[3140,1,.34],[5230,.8,.42],[7480,.55,.30],[10900,.35,.16],[1480,.5,.07]].forEach(([f,g,d])=>this.part(f*r,t,a*g*.5,d*(.5+Math.min(1,s/6)),b,'sine',.0008));}
  shimmer(){if(!this.c)return;const t=this.c.currentTime,b=this.bus(0,1);[79,84,86,91,96,98].forEach((m,i)=>this.part(hz(m+5),t+i*.085,.035,2.2,b))}
  sweep(){if(!this.c)return;const t=this.c.currentTime,b=this.bus(0,.8);[96,91,88,84,79,76,72].forEach((m,i)=>this.part(hz(m+5),t+i*.05,.03,1.2,b))}
  // the rocket: a rising hiss with crackle, then a soft burst
  rocket(at,dur,a=1){if(!this.c)return;const c=this.c,t=c.currentTime+Math.max(0,at),b=this.bus(0,.5),g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05*a,t+.12);g.gain.linearRampToValueAtTime(.10*a,t+dur*.85);g.gain.linearRampToValueAtTime(0,t+dur+.03);g.connect(b);
    const s=c.createBufferSource();s.buffer=this.noise;s.loop=true;const f=this.lp(900,3.2,g,'bandpass');f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(6800,t+dur);s.connect(f);s.start(t);s.stop(t+dur+.05);
    const z=c.createBufferSource(),zg=c.createGain();z.buffer=this.fizz;z.loop=true;zg.gain.setValueAtTime(.05*a,t);zg.gain.setValueAtTime(.09*a,t+dur);zg.gain.linearRampToValueAtTime(0,t+dur+1.4);z.connect(this.lp(5000,.8,zg,'highpass'));zg.connect(b);z.start(t);z.stop(t+dur+1.45);
    this.part(120,t+dur,.16*a,.28,b);this.nz(t+dur,.08*a,.5,b,'bandpass',2600,.6);}

  /* ---- instruments ---- */
  ep(m,t,d,a,b){const f=hz(m),g=this.env(t,a,Math.max(.5,d*1.6),b,.004,d*.35),o=this.osc('sine',f,t,t+d*2.2+.7,g);const mg=this.c.createGain();mg.gain.setValueAtTime(f*1.7,t);mg.gain.exponentialRampToValueAtTime(f*.12,t+.5);mg.connect(o.frequency);this.osc('sine',f*1.002,t,t+d*2.2+.7,mg);this.part(f*7,t,a*.10,.12,b)}
  pluck(m,t,d,a,b,cut=2600,type='sawtooth'){const f=hz(m),g=this.env(t,a,d,b,.004),l=this.lp(cut,2.5,g);l.frequency.setValueAtTime(cut*1.8,t);l.frequency.exponentialRampToValueAtTime(cut*.35,t+d);this.osc(type,f,t,t+d+.05,l,-6);this.osc(type,f,t,t+d+.05,l,7)}
  pulse(m,t,d,a,b,type='square'){const f=hz(m),g=this.env(t,a,.05,b,.002,Math.max(.01,d-.05)),o=this.osc(type,f,t,t+d+.1,g);if(d>.25){const v=this.c.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(f*.012,t+.25);v.connect(o.frequency);this.osc('sine',6.5,t,t+d+.1,v)}}
  lead(m,t,d,a,b,from){const f=hz(m),g=this.env(t,a,.16,b,.018,Math.max(.02,d-.04)),l=this.lp(3400,1.2,g);[-9,0,8].forEach(x=>{const o=this.osc('sawtooth',from?hz(from):f,t,t+d+.3,l,x);if(from)o.frequency.exponentialRampToValueAtTime(f,t+.05)});this.osc('triangle',f/2,t,t+d+.3,l)}
  airy(m,t,d,a,b){const f=hz(m),g=this.c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.09);g.gain.setValueAtTime(a,t+Math.max(.1,d*.7));g.gain.linearRampToValueAtTime(0,t+d+.5);g.connect(b);const v=this.c.createGain();v.gain.value=f*.006;this.osc('sine',4.6,t,t+d+.55,v);[['triangle',1,0],['sine',2,4],['sine',1,-8]].forEach(([y,k,x])=>v.connect(this.osc(y,f*k,t,t+d+.55,g,x).frequency));}
  pad(ms,t,d,a,b,cut=1100){const g=this.c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+Math.min(.5,d*.3));g.gain.setValueAtTime(a,t+d*.85);g.gain.linearRampToValueAtTime(0,t+d+.45);const l=this.lp(cut,.8,g);g.connect(b);for(const m of ms)for(const x of[-11,10])this.osc('sawtooth',hz(m),t,t+d+.5,l,x)}
  bass(m,t,d,a,b){const g=this.env(t,a,.08,b,.006,Math.max(.03,d-.06)),l=this.lp(700,3,g);l.frequency.setValueAtTime(1500,t);l.frequency.exponentialRampToValueAtTime(320,t+.16);this.osc('sawtooth',hz(m),t,t+d+.15,l);this.osc('sine',hz(m),t,t+d+.15,g)}
  b808(m,t,d,a,b,to){const w=this.c.createWaveShaper();w.curve=this.curve;const g=this.env(t,a,d*.75,w,.004,d*.3);w.connect(b);const f=hz(m),o=this.osc('sine',f*2.6,t,t+d+.3,g);o.frequency.exponentialRampToValueAtTime(f,t+.035);if(to){o.frequency.setValueAtTime(f,t+d*.68);o.frequency.exponentialRampToValueAtTime(hz(to),t+d*.95)}}
  bell(m,t,a,b){const f=hz(m);[[1,1,2.0],[2,.42,1.3],[2.99,.26,.8],[4.18,.16,.5],[5.43,.09,.25]].forEach(([k,g,d])=>this.part(f*k,t,a*g,d,b))}
  kick(t,a,b){const g=this.env(t,a,.26,b,.001),o=this.osc('sine',150,t,t+.3,g);o.frequency.exponentialRampToValueAtTime(46,t+.09);this.nz(t,a*.2,.012,b,'highpass',2500)}
  snare(t,a,b){this.nz(t,a*.7,.16,b,'bandpass',2300,.6);this.part(190,t,a*.5,.09,b,'triangle')}
  clap(t,a,b){[0,.011,.023].forEach(x=>this.nz(t+x,a*.5,.03,b,'bandpass',1700,.9));this.nz(t+.03,a*.6,.17,b,'bandpass',1500,.7)}
  hat(t,a,b,d=.035){this.nz(t,a,d,b,'highpass',7800)}
  rim(t,a,b){this.part(1720,t,a*.5,.03,b,'triangle');this.nz(t,a*.4,.02,b,'bandpass',3200,2)}
  sleigh(t,a,b){[6100,7350,8900].forEach(f=>this.part(f,t,a*.35,.07,b,'square',.004));this.nz(t,a*.6,.05,b,'highpass',8500)}

  /* ---- recording for screen capture (as in Endless Christmas Tree): S starts, S stops, the sound is saved as a wav ----
     Screen and file are lined up by one white frame and one beep, at the start and at the end. Raw samples are kept, so the tail is never lost. */
  mark(d){const c=this.c,t=c.currentTime+.35,o=c.createOscillator(),g=c.createGain();o.frequency.value=1000;g.gain.value=.5;o.connect(g).connect(d);o.start(t);o.stop(t+.12);
    const b=document.createElement('div');b.style.cssText='position:fixed;inset:0;background:#fff;z-index:99;display:none';document.body.append(b);
    const f=()=>{const n=c.currentTime;if(n>=t)b.style.display='block';if(n>=t+.12)return b.remove();requestAnimationFrame(f)};f();return t}
  async record(done){
    if(this.rec){if(!this.rec.end)this.rec.end=this.mark(this.rec.p)+.5;return false}
    this.wake();const c=this.c;await c.resume();if(this.off)this.toggle();
    const p=c.createScriptProcessor(16384,2,2),L=[],rec=this.rec={p,end:0,n:0,t0:0};
    p.onaudioprocess=e=>{const b=e.inputBuffer;if(!L.length)rec.t0=c.currentTime;L.push([b.getChannelData(0).slice(),b.getChannelData(1).slice()]);rec.n+=b.length;
      if(rec.end&&c.currentTime>rec.end+b.duration*2){p.onaudioprocess=null;this.lim.disconnect(p);p.disconnect();this.rec=null;done(new Blob([wav(L,rec.n,c.sampleRate)],{type:'audio/wav'}))}};
    this.lim.connect(p);p.connect(c.destination);this.mark(p);return true}

  /* ---- the draw ---- */
  pick(){ // never the same twice running; a rare one is guaranteed at least every eleventh bell
    let pool=TRACKS.filter(t=>t.id!==this.last);if(this.sinceRare>=10)pool=pool.filter(t=>t.rare);
    let r=Math.random()*pool.reduce((a,t)=>a+t.w,0),k=pool[0];for(const t of pool){r-=t.w;if(r<=0){k=t;break}}
    this.last=k.id;this.sinceRare=k.rare?0:this.sinceRare+1;return k}
  stop(){if(this.cur){clearInterval(this.cur.timer);if(this.cur.b)this.cur.b.gain.setTargetAtTime(0,this.c.currentTime,.1);this.cur=null}}
  sing(id,delay=.35){
    this.stop();const tr=id?TRACKS.find(t=>t.id===id):this.pick(),t0=this.now()+delay,s={ev:[],notes:[]};
    const at=(t,f)=>s.ev.push([t,f]);const end=tr.play(at,(t)=>s.notes.push(t0+t));s.ev.sort((a,b)=>a[0]-b[0]);
    if(this.c){const b=this.bus(0,tr.wet);b.gain.value=tr.gain;const cur=this.cur={b,i:0};
      const pump=()=>{const lim=this.offline?1e9:this.c.currentTime+.9;while(cur.i<s.ev.length&&t0+s.ev[cur.i][0]<lim){const[t,f]=s.ev[cur.i++];const w=t0+t;if(w>=this.c.currentTime-.05)f(this,Math.max(w,this.c.currentTime),b)}if(cur.i>=s.ev.length)clearInterval(cur.timer)};
      pump();if(!this.offline)cur.timer=setInterval(pump,120)}
    s.notes.sort((a,b)=>a-b);return{id:tr.id,name:tr.name,rare:!!tr.rare,notes:s.notes,end:t0+end};
  }
}
function wav(L,n,sr){const v=new DataView(new ArrayBuffer(44+n*4)),t=(o,x)=>{for(let i=0;i<x.length;i++)v.setUint8(o+i,x.charCodeAt(i))};t(0,'RIFF');v.setUint32(4,36+n*4,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);t(36,'data');v.setUint32(40,n*4,true);
  let o=44;for(const[a,b]of L)for(let i=0;i<a.length;i++){for(const x of[a[i],b[i]]){v.setInt16(o,Math.max(-1,Math.min(1,x))*32767,true);o+=2}}return v}
