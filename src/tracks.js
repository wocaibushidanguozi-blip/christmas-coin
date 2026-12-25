/* Public-domain carol melodies, each given a present-day arrangement.  n: melody as [midi|null, beats] */
import { SONGS } from './songs.js';
const mel=i=>SONGS[i].mel.map(([m,d])=>[m,d]);           // written around G4 = 67 (tonic C -> 67)
const K=67, h=()=>(Math.random()-.5);
const CH={Cmaj9:[0,4,7,11,14],C9:[0,4,7,10,14],Cmaj7:[0,4,7,11],Am7:[9,12,16,19],Am9:[9,12,16,19,23],Fmaj7:[5,9,12,16],Fmaj9:[5,9,12,16,19],Em7:[4,7,11,14],Dm7:[2,5,9,12],Dm9:[2,5,9,12,16],D9:[2,6,9,12,16],G13:[7,11,17,21],Gsus:[7,12,14,17],Fm6:[5,8,12,14]};
const voice=(n,lo=55)=>CH[n].slice(1).map(x=>{let m=K-12+x;while(m<lo)m+=12;while(m>lo+15)m-=12;return m}), root=(n,lo=36)=>{let m=K-36+CH[n][0];while(m<lo)m+=12;while(m>=lo+12)m-=12;return m};

export const TRACKS=[
{id:1,name:'Jingle Bells, lo-fi',w:26,gain:.93,wet:.28,play(at,note){
  const q=60/80,e=q/2,sw=s=>s*q/4+(s%2?q*.045:0),ch='Cmaj9 Am9 Fmaj9 Em7 Dm9 Am7 D9 G13 Cmaj9 Am9 Fmaj9 C9 Dm9 Em7 G13 Cmaj9'.split(' '),L=32*q;
  at(0,(s,t,b)=>{const x=s.c.createBufferSource();x.buffer=s.crackle;x.loop=true;const g=s.c.createGain();g.gain.value=.16;x.connect(g).connect(b);x.start(t);x.stop(t+L+2.5)});
  let u=0;for(const[m,d]of mel(0)){const t=u*e+(u%1?e*.12:0)+Math.max(0,h()*.016);note(t);at(t,(s,w,b)=>{s.ep(m+3-5,w,d*e*.9,.17,b);if(d>=1)s.bell(m+3+7,w,.016,b)});u+=d}
  ch.forEach((c,i)=>{const t=i*2*q;voice(c,52).forEach((m,j)=>at(t+j*.014,(s,w,b)=>s.ep(m-2,w,q*1.5,.055,b)));at(t,(s,w,b)=>s.bass(root(c)-2,w,q*.9,.20,b));at(t+q*1.55,(s,w,b)=>s.bass(root(c)-2+(i%2?7:12),w,q*.35,.13,b))});
  for(let B=0;B<8;B++)for(let s=0;s<16;s++){const t=B*4*q+sw(s);if([0,7,10].includes(s)||(B%2&&s===14))at(t,(k,w,b)=>k.kick(w,s?.36:.48,b));if(s===4||s===12)at(t+.012,(k,w,b)=>k.snare(w,.22,b));if(s%2===0||(B%4===3&&s>12))at(t,(k,w,b)=>k.hat(w,.045+.03*(s%4===2)+.01*h(),b));if(s%4===2)at(t,(k,w,b)=>k.sleigh(w,.02,b))}
  voice('Cmaj9',52).forEach((m,j)=>at(L+j*.05,(s,w,b)=>s.ep(m-2,w,2,.07,b)));return L+2.2}},

{id:2,name:'Deck the Halls, city pop',w:24,gain:.95,wet:.26,play(at,note){
  const q=60/122,ch='Fmaj9 Am7 Dm9 Cmaj9 Fmaj9 Am7 Dm9 Cmaj9 Dm9 Em7 Am9 G13 Fmaj9 Am7 Fm6 Cmaj9'.split(' '),L=64*q,tr=-2;
  let u=0,prev=null;mel(3).forEach(([m,d],i)=>{if(u>=56&&u<58&&m===K+9)m=K+8;const t=u*q,p=prev;note(t);at(t,(s,w,b)=>{s.lead(m+tr,w,d*q*.86,.058,b,p&&i%4===0?p+tr:0);s.bell(m+tr+12,w,.03,b)});prev=m;u+=d});
  ch.forEach((c,i)=>{const t=i*4*q,r=root(c)+tr;for(const x of[0,1.5,2.5,3.5])at(t+x*q,(s,w,b)=>voice(c,57).forEach(m=>s.ep(m+tr,w,x===0?q*1.1:q*.3,.042,b)));
    at(t,(s,w,b)=>s.pad(voice(c,60).map(m=>m+tr),w,4*q,.010,b,1800));
    [[0,.7,0],[.75,.2,0],[1.5,.4,12],[2,.35,7],[2.5,.4,0],[3,.2,12],[3.5,.4,10]].forEach(([x,d,o])=>at(t+x*q,(s,w,b)=>s.bass(r+(o===10?(CH[c][3]-CH[c][0]):o),w,d*q,.19,b)));
    for(let k=0;k<4;k++){at(t+k*q,(s,w,b)=>s.kick(w,.42,b));if(k%2)at(t+k*q,(s,w,b)=>{s.clap(w,.20,b);s.snare(w,.13,b)});at(t+(k+.5)*q,(s,w,b)=>s.hat(w,.085,b,.13));for(const y of[0,.25,.75])at(t+(k+y)*q,(s,w,b)=>s.hat(w,.03,b));at(t+(k+.5)*q,(s,w,b)=>s.sleigh(w,.025,b))}
    if(i%4===3)[3,3.25,3.5,3.75].forEach((x,k)=>at(t+x*q,(s,w,b)=>s.snare(w,.10+.04*k,b)))});
  at(L,(s,w,b)=>{voice('Cmaj9',57).forEach(m=>s.ep(m+tr,w,1.8,.06,b));s.bass(root('Cmaj9')+tr,w,1.2,.2,b);s.kick(w,.4,b);s.hat(w,.09,b,.9)});return L+2.2}},

{id:3,name:'We Wish You, 8-bit',w:22,gain:1.32,wet:.10,play(at,note){
  const q=60/196,TR={C:[0,4,7],F:[5,9,12],G:[7,11,14],D:[2,6,9],E:[4,8,11],a:[9,12,16]},cs=SONGS[1].ch,tr=0;
  for(let r=0;r<2;r++){const o=r*48;let u=0;mel(1).forEach(([m,d],i,A)=>{const last=i===A.length-1;if(last&&!r)d=2;const t=(o+u)*q;note(t);at(t,(s,w,b)=>{s.pulse(m+tr+(r?12:0),w,d*q*.8,r?.075:.095,b);if(r)s.pulse(m+tr,w+.03,d*q*.7,.05,b);else s.pulse(m+tr,w+q*.75,d*q*.5,.022,b)});u+=d});
    cs.forEach((c,i)=>{const t=(o+1+i*3)*q,k=TR[c];for(let j=0;j<12;j++)at(t+j*q/4,(s,w,b)=>s.pulse(K+tr+k[j%3]-(j%6>2?0:12),w,q*.2,.028,b));
      [0,1,2].forEach(j=>at(t+j*q,(s,w,b)=>s.pulse(K-24+tr+(j?k[2]%12:k[0]%12),w,q*.7,.20,b,'triangle')));at(t,(s,w,b)=>s.kick(w,.34,b));[1,2].forEach(j=>at(t+j*q,(s,w,b)=>s.nz(w,.09,.05,b,'highpass',3000)));at(t+2.5*q,(s,w,b)=>s.nz(w,.05,.03,b,'highpass',6000))})}
  const E=97*q;[0,4,7,12,16,19,24].forEach((n,i)=>{at(E+i*.055,(s,w,b)=>s.pulse(K+n,w,.05,.08,b))});return E+1.2}},

{id:4,name:'Silent Night, dream pop',w:18,gain:.92,wet:.85,play(at,note){
  const q=60/126,ch='Cmaj9 Am9 Cmaj9 Am9 G13 Em7 Fmaj9 Cmaj9 Fmaj9 Fm6 Cmaj9 Am9 Fmaj9 Fm6 Cmaj9 Am9 Dm9 G13 Am9 Cmaj9 Fmaj9 G13 Fm6 Cmaj9'.split(' '),L=72*q,tr=-4;
  let u=0;for(const[m,d]of mel(2)){const B=u/3|0;const mm=(ch[B]==='Fm6'&&(m-K+24)%12===9)?m-1:m,t=u*q;note(t);at(t,(s,w,b)=>{s.airy(mm+tr,w,d*q*.95,.10,b);s.bell(mm+tr+12,w,.022,b)});u+=d}
  ch.forEach((c,i)=>{const t=i*3*q,v=voice(c,55).map(m=>m+tr);at(t,(s,w,b)=>{s.pad(v,w,3*q,.020,b,900+i*28);s.bass(root(c)+tr,w,2.6*q,.13,b)});for(let j=0;j<6;j++)at(t+j*q/2,(s,w,b)=>s.pluck(v[[0,2,1,3,2,1][j]%v.length]+12,w,.5,.028,b,1800,'triangle'));
    if(i>=4){at(t,(s,w,b)=>s.kick(w,.30,b));if(i%2)at(t,(s,w,b)=>s.snare(w,.12,b));for(let j=0;j<3;j++)at(t+j*q,(s,w,b)=>s.hat(w,.022,b,.06))}});
  return L+3}},

{id:5,name:'Carol of the Bells, drill',w:8,rare:true,gain:.60,wet:.24,play(at,note){
  const q=60/158,G=67,low=[43,41,39,38],mot=[[3,1],[2,.5],[3,.5],[0,1]],bars=28,L=bars*3*q;
  for(let B=0;B<bars;B++){const T=B*3*q,sec=B<4?0:B<12?1:B<16?2:B<24?3:4;let u=0;
    for(const[n,d]of mot){const t=T+u*q;note(t);const up=sec===2?4:0,third=n===3?7:n===2?5:3;
      at(t,(s,w,b)=>{const top=G+(up?third:n);s.bell(top+12,w,sec===0?.085:.05,b);if(sec)s.pluck(top,w,.22,.075,b,3000);if(sec===3){s.pluck(top+12,w,.2,.05,b,4200);s.pluck(G+third,w,.2,.045,b,2600)}});u+=d}
    const r=low[B%4],nx=low[(B+1)%4],dark=[[55,58,62],[57,60,65],[55,58,63],[54,57,62]][B%4];
    if(sec!==0&&sec!==4||B===24)at(T,(s,w,b)=>s.b808(r-(r>41?12:0)+12-0,w,2.5*q,.30,b,B%2?nx-(nx>41?12:0)+12:0));
    if(sec>=1)at(T,(s,w,b)=>s.pad(dark,w,3*q,sec===3?.022:.014,b,sec===3?1700:800));
    if(sec===1||sec===3){at(T,(s,w,b)=>s.kick(w,.5,b));if(B%2===0)at(T+2.5*q,(s,w,b)=>s.kick(w,.4,b));else at(T+1.5*q,(s,w,b)=>s.kick(w,.38,b));
      if(B%2)at(T,(s,w,b)=>{s.clap(w,.30,b);s.snare(w,.2,b)});if(B%4===2)at(T+2.75*q,(s,w,b)=>s.rim(w,.16,b));
      const roll=B%4===3;for(let j=0;j<9;j++)at(T+j*q/3,(s,w,b)=>s.hat(w,j%3?.035:.07,b));if(roll)for(let j=0;j<8;j++)at(T+2*q+j*q/8,(s,w,b)=>s.hat(w,.03+.005*j,b,.02))}
    if(sec===2){for(let j=0;j<(B<14?3:B<15?6:12);j++)at(T+j*3*q/(B<14?3:B<15?6:12),(s,w,b)=>s.snare(w,.05+.015*(B-12)+.004*j,b))}}
  at(L,(s,w,b)=>{[67,70,74,79].forEach(m=>s.bell(m,w,.06,b));s.b808(31+12,w,2,.3,b)});return L+2.4}}
];
