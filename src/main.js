import * as THREE from 'three';
import { makePhys, makeCoin, launch, rule, up, R, HT, POOL, TOP } from './phys.js';
import { Sound } from './sound.js';
import treeN from './tree_n.jpg'; import treeO from './tree_orm.jpg'; import treeH from './tree_h.png';
import bellN from './bell_n.jpg'; import bellO from './bell_orm.jpg'; import bellH from './bell_h.png';

const MAX=140, V=(x,y,z)=>new THREE.Vector3(x,y,z), $=s=>document.querySelector(s);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const img=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});

const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
$('#stage').append(renderer.domElement);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x020203);
const camera=new THREE.PerspectiveCamera(34,1,.1,80);

let ENV;
/* ---------- what the gold reflects: a dark studio with a few softboxes ---------- */
{
  const e=new THREE.Scene(); e.background=new THREE.Color(0x1d150d);
  const box=(w,h,p,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.copy(p);m.lookAt(0,0,0);e.add(m)};
  box(4,4,V(1.5,9,-1),'#ffe2b0',2.6); box(2.2,6,V(-3.2,7,-6),'#ffe6bd',1.7); box(1.2,6,V(3.6,6,-7),'#ffd9a0',.9); box(1.6,9,V(-9,3,3),'#ffd9a0',7); box(1.0,9,V(9,2,4),'#fff0d8',3.2);
  box(9,2.2,V(0,6,9),'#ffe9c8',4); [.6,1.35,1.95,1.6,.85,.35].forEach((i,k)=>box(2.05,9,V(-5.1+k*2,1.2-k*.2,9.4),'#ffe8c0',i)); box(3,3,V(-5,-1,9),'#8a5a2c',1.4); box(14,1.2,V(0,-5,6),'#5a3416',1.0); box(4,1,V(4,4,-9),'#ffcf90',5);
  const p=new THREE.PMREMGenerator(renderer); ENV=p.fromScene(e,.02).texture;
}

/* ---------- coin ---------- */
const DISP=.46, HMAX=.16, RIM=.062;
function faceGeo(im,flip){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,512,512).data;
  const H=(u,v)=>{const x=clamp(u*512-.5,0,510.99),y=clamp((1-v)*512-.5,0,510.99),i=x|0,j=y|0,a=x-i,b=y-j,s=(m,n)=>d[(n*512+m)*4];return((s(i,j)*(1-a)+s(i+1,j)*a)*(1-b)+(s(i,j+1)*(1-a)+s(i+1,j+1)*a)*b)/255*HMAX};
  const NR=48,NS=132,pos=[],uv=[],nor=[],ix=[];
  for(let i=0;i<=NR;i++)for(let j=0;j<=NS;j++){
    const r=i/NR,t=j/NS*Math.PI*2,x=r*Math.cos(t),y=r*Math.sin(t),u=x*.4985+.5,v=y*.4985+.5;
    const h=i===NR?RIM*.4*DISP:H(u,v)*DISP, top=HT+(h-RIM*DISP)*R;
    pos.push(flip?-x*R:x*R,flip?-top:top,-y*R); nor.push(0,flip?-1:1,0); uv.push(u,v);
  }
  for(let i=0;i<NR;i++)for(let j=0;j<NS;j++){const a=i*(NS+1)+j,b=a+NS+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));o.setIndex(ix);return o;
}
function edgeGeo(){
  const n=80,k=8,N=n*k,pos=[],nor=[],ix=[],y1=HT-RIM*.6*DISP*R; const ys=[[-y1,0],[-y1+.007,1],[y1-.007,1],[y1,0]];
  for(let i=0;i<=N;i++){const t=i/N*Math.PI*2,p=i%k/k*Math.PI*2,c=Math.cos(t),s=Math.sin(t),amp=.012;
    ys.forEach(([y,b],q)=>{const r=(1-(b?amp*(.5-.5*Math.cos(p)):amp*1.0))*R,sl=b?-amp*.5*Math.sin(p)*n:0;
      const nn=V(c+s*sl,(q===0?-.8:q===3?.8:0),s-c*sl).normalize();pos.push(c*r,y,s*r);nor.push(nn.x,nn.y,nn.z)})}
  for(let i=0;i<N;i++)for(let q=0;q<3;q++){const a=i*4+q,b=a+4;ix.push(a,a+1,b,b,a+1,b+1)}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));o.setIndex(ix);return o;
}
const GOLD=new THREE.Color().setRGB(1.0,.765,.36);
function faceMat(n,o){
  const t=(im)=>{const x=new THREE.Texture(im);x.anisotropy=8;x.needsUpdate=true;return x};
  const orm=t(o),m=new THREE.MeshStandardMaterial({color:GOLD,metalness:1,roughness:1,normalMap:t(n),roughnessMap:orm,aoMap:orm,aoMapIntensity:1,envMap:ENV,envMapIntensity:.8});
  m.normalScale.set(1,1);
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    { float pat=texture2D(aoMap,vAoMapUv).r; diffuseColor.rgb*=mix(vec3(.20,.105,.05),vec3(1.),smoothstep(.12,.95,pat)); }`)};
  return m;
}
/* ---------- light + stage ---------- */
const spot=new THREE.SpotLight(0xffe3b8,230,0,Math.atan(POOL/TOP)*1.01,.16,2);
spot.position.set(0,TOP,0);spot.target.position.set(0,0,0);spot.castShadow=true;spot.shadow.mapSize.set(2048,2048);spot.shadow.camera.near=1;spot.shadow.camera.far=10;spot.shadow.bias=-.0006;spot.shadow.radius=2.2;
scene.add(spot,spot.target);
const U={nt:{value:null},time:{value:0},tint:{value:new THREE.Color('#ffdca6')},power:{value:1},haze:{value:1},snow:{value:0}};
const NT=(()=>{const n=32,d=new Uint8Array(n**3).map(()=>Math.random()*256),t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RedFormat;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t})();U.nt.value=NT;
/* floor grain: a soft tiling texture with mipmaps, so it never shimmers or forms a pattern */
const GRAIN=(()=>{const n=512,v=new Float32Array(n*n);for(const[q,a]of[[8,.30],[32,.25],[128,.25],[512,.20]]){const g=Array.from({length:q*q},()=>Math.random()),k=q/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x*k,Y=y*k,i=X|0,j=Y|0,f=X-i,h=Y-j,u=f*f*(3-2*f),w=h*h*(3-2*h),I=(i+1)%q,J=(j+1)%q;v[y*n+x]+=a*((g[j*q+i]*(1-u)+g[j*q+I]*u)*(1-w)+(g[J*q+i]*(1-u)+g[J*q+I]*u)*w)}}
  const d=new Uint8Array(n*n*4);v.forEach((x,i)=>d.fill(Math.min(255,x*255),i*4,i*4+4));const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();
const NOISE=`uniform highp sampler3D nt;float n3(vec3 x){vec3 i=floor(x),f=fract(x);return texture(nt,(i+f*f*(3.-2.*f)+.5)/32.).r;}`;
{
  const m=new THREE.MeshStandardMaterial({color:0x6f6257,roughness:.62,metalness:0,envMapIntensity:0});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{grain:{value:GRAIN},snow:U.snow,tint:U.tint,power:U.power});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float snow,power;uniform vec3 tint;uniform sampler2D grain;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      float gr=texture2D(grain,vW.xz*.42).r,big=texture2D(grain,vW.zx*.055+.3).r*.6+texture2D(grain,vW.xz*.16).r*.4;gr=.5+(gr-.5)*1.5;big=.5+(big-.5)*2.1;
      diffuseColor.rgb*=.72+.55*gr; float sn=smoothstep(1.-snow*1.05,1.35-snow*1.0,big*.8+gr*.32); 
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.80,.90)*(.86+.2*gr),sn*step(.001,snow));`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float rr=length(vW.xz); totalEmissiveRadiance+=tint*power*diffuseColor.rgb*(.22*exp(-max(rr-${POOL.toFixed(2)},0.)*.85));`)};
  const f=new THREE.Mesh(new THREE.PlaneGeometry(70,70),m);f.rotation.x=-Math.PI/2;f.receiveShadow=true;scene.add(f);
}
/* the triangle: a cone of light, five smooth samples deep */
{
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:U,
   vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 vW;uniform float time,power,haze;uniform vec3 tint;${NOISE}
   const float H=${TOP.toFixed(2)},K=${(POOL/TOP).toFixed(5)};
   void main(){
     vec3 ro=cameraPosition,rd=normalize(vW-ro),o=ro-vec3(0,H,0);
     float k2=K*K,a=dot(rd.xz,rd.xz)-k2*rd.y*rd.y,b=dot(o.xz,rd.xz)-k2*o.y*rd.y,c=dot(o.xz,o.xz)-k2*o.y*o.y,D=sqrt(max(b*b-a*c,0.));
     float t0=distance(vW,ro),t1=max(t0,(-b+D)/a);if(rd.y<0.)t1=min(t1,-ro.y/rd.y);
     float L=max(t1-t0,0.),sum=0.;
     for(int i=0;i<5;i++){vec3 p=ro+rd*(t0+L*(float(i)+.5)/5.);float y=H-p.y;sum+=smoothstep(1.,.72,length(p.xz)/(K*y+1e-4))*1.5/(.42+y*.44)*mix(.3,1.,smoothstep(.1,2.4,p.y));}
     float n=n3((ro+rd*(t0+L*.35))*1.1+vec3(time*.05,-time*.09,0.))+n3((ro+rd*(t0+L*.65))*1.7+vec3(0.,-time*.07,time*.05));
     gl_FragColor=vec4(tint*sum*L*.2*(.70+.25*n)*.15*power*haze,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;
   }`});
  const c=new THREE.Mesh(new THREE.ConeGeometry(POOL,TOP,96,1,true),m);c.position.y=TOP/2;c.renderOrder=5;scene.add(c);
}
/* snow in five kinds (after Nakaya's snow crystals and the Japanese snow words); each tree brings the next one */
const PX={value:1},H0=9.4;
const KINDS=[ // sp: fall speed, r: size, n: share of flakes, lift: brightness, sway, swirl: rad/s round the light, shape 1 = crystal, tw: twinkle
  {name:'Powder snow',   sp:[.75,1.7], r:[.012,.030],n:.62,lift:1,   sway:.22,swirl:0,   shape:0,tw:0},
  {name:'Snow crystals', sp:[.34,.62], r:[.075,.175],n:.075,lift:1.0,sway:.34,swirl:.03,shape:1,tw:0},
  {name:'Big soft flakes',sp:[.55,.95],r:[.045,.105],n:.21,lift:.62, sway:.42,swirl:0,   shape:0,tw:0},
  {name:'Snow whirl',    sp:[.9,1.9],  r:[.012,.030],n:1,  lift:1,   sway:.12,swirl:1.25,shape:0,tw:0},
  {name:'Diamond dust',  sp:[.10,.24], r:[.012,.024],n:.62,lift:1.9, sway:.30,swirl:.05,shape:2,tw:1}];
const layers=[];
{
  const NS=9000,g=new THREE.BufferGeometry(),a=new Float32Array(NS*4);for(let i=0;i<NS*4;i++)a[i]=Math.random();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NS*3),3));g.setAttribute('s',new THREE.BufferAttribute(a,4));
  for(const k of KINDS){
    const u={time:U.time,px:PX,tint:U.tint,on:{value:-99},off:{value:-99},level:{value:0},sp:{value:new THREE.Vector2(...k.sp)},sz:{value:new THREE.Vector2(...k.r)},sway:{value:k.sway},swirl:{value:k.swirl},lift:{value:k.lift}};
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,defines:{SHAPE:k.shape,TW:k.tw},
     vertexShader:`attribute vec4 s;uniform float time,on,off,level,px,sway,swirl,lift;uniform vec2 sp,sz;varying float vA,vB,vR,vT;varying vec3 vC;
     void main(){
       float id=fract(s.x*7.31+s.w*3.17),v=mix(sp.x,sp.y,s.w*s.w),H=${H0.toFixed(1)},per=H/v,c=time/per+s.y,f=fract(c),born=time-f*per;
       float rad=sqrt(s.x)*7.2,ang=s.z*6.2832+floor(c)*2.4+time*swirl*(1.25-rad*.11); vec3 p=vec3(cos(ang)*rad,H*(1.-f),sin(ang)*rad);
       p.x+=sin(time*(.5+s.y)+s.z*40.)*sway+sin(p.y*.8+s.w*30.)*sway*.8; p.z+=cos(time*(.4+s.x)+s.y*40.)*sway; p.y+=sin(time*.9+s.x*50.)*swirl*.18;
       float front=H*1.1*(1.-(time-on)/1.4); // it arrives as a curtain dropping from the lamp
       float vis=step(id,level)*step(on,time)*smoothstep(front-.2,front+1.1,p.y)*step(born,off)*(1.-smoothstep(off,off+4.5,time))*smoothstep(0.,.03,f)*smoothstep(0.,.05,p.y);
       float y=${TOP.toFixed(2)}-p.y,q=length(p.xz)/(${(POOL/TOP).toFixed(4)}*max(y,.02));
       float lit=smoothstep(1.06,.86,q)*step(0.,y),spill=.085*exp(-max(length(p.xz)-${(POOL/TOP).toFixed(4)}*max(y,0.),0.)*.55);
       vA=vis*lift*(lit*(.55+2.6/(1.+y*y*.10))+spill); vT=time*(.5+s.x)*(s.y>.5?1.:-1.)+s.z*6.28; vR=abs(cos(time*(.6+s.y*.7)+s.x*30.)); vC=vec3(1.);
       #if TW
         float w=pow(max(0.,sin(time*(1.6+3.*s.x)+s.z*60.)),14.); vA*=.10+3.4*w; vC=mix(vec3(.72,.86,1.),vec3(1.,.86,.62),step(.55,s.y));
       #endif
       vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float r=mix(sz.x,sz.y,pow(s.z,2.4));
       #if TW
         r*=1.+2.2*w;
       #endif
       float d=r*2.*projectionMatrix[1][1]*px/-mv.z; vB=clamp(d/2.2,0.,1.); vA*=vB*vB*mix(1.,.35,smoothstep(7.,3.,-mv.z)); gl_PointSize=max(d*1.5,2.2);
       if(vis<=0.)gl_Position=vec4(2,2,2,1);
     }`,
     fragmentShader:`uniform vec3 tint;varying float vA,vB,vR,vT;varying vec3 vC;
     void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=length(p),a;
       #if SHAPE==1
         float cs=cos(vT),sn=sin(vT);p=mat2(cs,-sn,sn,cs)*p;p.x/=max(vR,.28);d=length(p);float an=atan(p.y,p.x);an=abs(mod(an+.5236,1.0472)-.5236);vec2 q=d*vec2(cos(an),sin(an));float w=max(fwidth(d),.02);
         float e=q.y-.055; for(int i=0;i<3;i++){float b=.34+.22*float(i),l=.30-.07*float(i);vec2 z=q-vec2(b,0.),n=vec2(.5,.866);float t=clamp(dot(z,n),0.,l);e=min(e,length(z-n*t)-.038);} e=max(e,q.x-.93); e=min(e,abs(q.x-.20)-.035);
         a=smoothstep(w,-w,e)*.95+.10*smoothstep(1.,.0,d);
       #elif SHAPE==2
         a=smoothstep(.5,.0,d)+.8*max(0.,1.-abs(p.x)*9.)*max(0.,1.-abs(p.y))+.8*max(0.,1.-abs(p.y)*9.)*max(0.,1.-abs(p.x));
       #else
         a=pow(smoothstep(1.,.1,d),2.6);
       #endif
       gl_FragColor=vec4(mix(tint,vec3(1.),.6)*vC*a*min(vA,1.2)*.55,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
    const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=6;pts.visible=false;scene.add(pts);layers.push({...k,u,pts});
  }
}
let kind=-1,snowOff=-99,snowOn=-99;
function letItSnow(){ // a second tree while it is snowing changes the kind, and thickens it
  layers.forEach(l=>{if(l.u.off.value>T)l.u.off.value=T-1.2});
  kind=(kind+1)%layers.length;const l=layers[kind];streak=T<snowOff?Math.min(streak+1,4):0;if(T>=snowOff)snowOn=T;
  l.u.on.value=T;l.u.off.value=snowOff=T+34;l.u.level.value=l.n*(.72+.07*streak);return l.name;
}

/* a rocket with a tail (after the nobori, the rising tail of a Japanese shell) climbs the triangle and lights the bulbs it passes */
const NB=66,bulb={pos:new Float32Array(NB*3),col:new Float32Array(NB*3),a:new Float32Array(NB)};
const pointCloud=(geo,mat,order)=>{const p=new THREE.Points(geo,mat);p.frustumCulled=false;p.renderOrder=order;scene.add(p);return geo};
const attrs=(o)=>{const g=new THREE.BufferGeometry();for(const k in o)g.setAttribute(k,new THREE.BufferAttribute(o[k][0],o[k][1]));return g};
const bulbGeo=pointCloud(attrs({position:[bulb.pos,3],c:[bulb.col,3],a:[bulb.a,1]}),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{px:PX},
   vertexShader:`attribute vec3 c;attribute float a;uniform float px;varying vec3 vC;varying float vA;void main(){vC=c;vA=a;vec4 mv=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=a>.002?.84*projectionMatrix[1][1]*px/-mv.z:0.;if(a<=.002)gl_Position=vec4(2,2,2,1);}`,
   fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float core=smoothstep(.15,.03,d),halo=pow(max(1.-d,0.),5.);gl_FragColor=vec4((vC*(core*1.7+halo*.62)+vec3(1.,.95,.85)*smoothstep(.13,.02,d)*1.3)*vA,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),7);
const NP=16000,sp={p:new Float32Array(NP*3),v:new Float32Array(NP*3),c:new Float32Array(NP*3),l:new Float32Array(NP*4)};let spI=0,spFrom=-1,spN=0;
for(let i=0;i<NP;i++)sp.l[i*4]=-99;
const spGeo=pointCloud(attrs({position:[sp.p,3],v:[sp.v,3],c:[sp.c,3],l:[sp.l,4]}),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{px:PX,time:U.time},
   vertexShader:`attribute vec3 v,c;attribute vec4 l;uniform float px,time;varying vec3 vC;void main(){float t=time-l.x,u=t/l.y;if(t<0.||u>=1.){gl_Position=vec4(2,2,2,1);return;}
     float k=(1.-exp(-t*2.6))/2.6;vec3 p=position+v*k-vec3(0,l.w*t*t,0);p.y=max(p.y,.03);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
     float r=l.z*(1.-.65*u),d=r*2.*projectionMatrix[1][1]*px/-mv.z,b=clamp(d/2.4,0.,1.);gl_PointSize=max(d,2.4);
     float f=pow(1.-u,1.15)*(.75+.5*sin(time*40.+position.x*90.+position.y*70.));vC=mix(vec3(1.,.84,.55)*1.15,c,smoothstep(0.,.30,u))*f*b*b;}`,
   fragmentShader:`varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(pow(max(1.-d,0.),2.4)*.95),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),8);
const rnd=(a,b)=>a+Math.random()*(b-a),PAL=['#ffb347','#ff3a2a','#ffd98a','#25c46a','#fff0cf'].map(c=>new THREE.Color(c));
function spark(x,y,z,vx,vy,vz,c,born,life,size,g){const i=spI;spI=(spI+1)%NP;spN++;sp.p.set([x,y,z],i*3);sp.v.set([vx,vy,vz],i*3);sp.c.set([c.r*1.5,c.g*1.5,c.b*1.5],i*3);sp.l.set([born,life,size,g],i*4)}
const TURNS=5.2;
function spiral(u,dir,ph,o){const y=.35+(TOP-.5)*(1-Math.pow(1-u*.997,.80)),r=Math.max(0,(TOP-y)*POOL/TOP*.985),t=ph+dir*Math.pow(1-u,.66)*Math.PI*2*TURNS;return o.set(Math.cos(t)*r,y,Math.sin(t)*r)}
let show=null,rockets=[];const A=V(),B=V();
function fire(from,t0,dur,c,big){rockets.push({from,t0,dur,c,big,u:0,dir:big?1:(Math.random()<.5?-1:1),ph:big?Math.PI*.5:rnd(0,6.28)});snd.rocket(t0-T,dur,big?1:.4)}
function flyRockets(){
  spFrom=spI;spN=0;
  for(const k of rockets){const e=clamp((T-k.t0)/k.dur);if(T<k.t0)continue;const u1=e*(.72+.28*e),u0=k.u;
    const at=(u,o)=>{spiral(u,k.dir,k.ph,o);if(k.from&&u<.07)o.lerp(k.from,1-ss(0,.07,u));return o};
    const n=Math.min(500,Math.ceil((u1-u0)*(k.big?2200:1000)));
    for(let i=0;i<n;i++){const f=(i+Math.random())/n,u=u0+(u1-u0)*f,b=T-(1-f)*(1/60);at(u,A);
      spark(A.x+rnd(-.02,.02),A.y+rnd(-.02,.02),A.z+rnd(-.02,.02),rnd(-.1,.1),rnd(-.14,.05),rnd(-.1,.1),k.c,b,rnd(.5,1.25)*(k.big?1:.7),rnd(.05,.10)*(k.big?1:.75),.05);
      if(Math.random()<(k.big?.42:.25))spark(A.x,A.y,A.z,rnd(-.9,.9),rnd(-1.1,.4),rnd(-.9,.9),Math.random()<.3?PAL[(Math.random()*5)|0]:k.c,b,rnd(.5,1.5),rnd(.018,.036),.5)}
    at(u1,A);spark(A.x,A.y,A.z,0,0,0,PAL[2],T,.05,k.big?.24:.15,0);
    k.u=u1;if(k.big&&show)show.lit=Math.max(show.lit,u1);
    if(e>=1){k.dead=true;const N=k.big?420:110;for(let i=0;i<N;i++){const z=rnd(-1,1),t=rnd(0,6.283),q=Math.sqrt(1-z*z),v=(k.big?rnd(2.2,4.6):rnd(1.2,2.6));spark(0,TOP-.12,0,Math.cos(t)*q*v,z*v*.8+.3,Math.sin(t)*q*v,i%3?k.c:PAL[i%5],T,rnd(.8,2.1),rnd(.022,.05),.42)}if(k.big&&show)show.star=T}
  }
  rockets=rockets.filter(k=>!k.dead);
  if(spN)for(const k in spGeo.attributes){const a=spGeo.attributes[k],z=a.itemSize;if(spFrom+spN<=NP)a.addUpdateRange(spFrom*z,spN*z);else{a.addUpdateRange(spFrom*z,(NP-spFrom)*z);a.addUpdateRange(0,(spFrom+spN-NP)*z)}a.needsUpdate=true}
}
function hangLights(song,from){
  for(let i=0;i<NB;i++){const last=i===NB-1,u=i/(NB-1);last?A.set(0,TOP-.18,0):spiral(u,1,Math.PI*.5,A);bulb.pos.set([A.x,A.y,A.z],i*3);const c=last?PAL[4]:PAL[i%5];bulb.col.set([c.r,c.g,c.b],i*3);bulb.a[i]=0}
  bulbGeo.attributes.position.needsUpdate=bulbGeo.attributes.c.needsUpdate=true;
  show={...song,lit:0,star:0,ni:0,hit:new Float32Array(5).fill(-9),next:T+7.5};rockets=[];fire(from,T+.05,1.35,PAL[0],true);
}

/* ---------- state ---------- */
let world,coins=[],hand=null,cool=0,tally={tree:0,bell:0},streak=0,styleBag=[];const snd=new Sound();
let faceA,faceB,edge,proxy;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),ONE=V(1,1,1),Yax=V(0,1,0);
const focus={p:V(0,0,0),w:0,until:-1},seen={};let camP=V(0,5,17),camL=V(0,3,0),T=0;
const qFront=new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
function newHand(){hand={t:0,wind:-1,style:null,o:null,yaw:0}}
function wide(){ // frame the whole triangle in any window shape; on a phone it starts below the labels
  const w=innerWidth,h=innerHeight;
  if(camera.aspect<.8){const top=100,k=Math.min((h*.80-top)/10.2,w/6.5),d=h/(k*.6115);return{p:V(0,5.3*d/17.2,d),l:V(0,8.7-(h/2-top)/k,0)}}
  return{p:V(0,5.3*20.2/17.2,20.2),l:V(0,2.98,0)};
}
let lift=0; // room for the hint under the coin until the first toss
function handPose(){
  const k=1-Math.pow(1-clamp(hand.t/.3),3), port=camera.aspect<.8;
  const dist=port?11:10.6,h=Math.tan(camera.fov*Math.PI/360)*dist;
  lift+=((document.body.classList.contains('played')?0:34/innerHeight*2*h)-lift)*.06;let y=-h+.80+lift-(1-k)*2.1-focus.w*.42+Math.sin(T*1.6)*.025;
  let w=0; if(hand.wind>=0){w=ss(0,.08,hand.wind);y-=.17*Math.sin(w*Math.PI*.5)}
  const p=V(0,y,-dist).applyMatrix4(camera.matrixWorld);
  const yaw=hand.yaw*(1-w);
  const q=camera.quaternion.clone().multiply(Q2.setFromAxisAngle(Yax,yaw)).multiply(qFront);
  if(w>0){const g=new THREE.Quaternion().setFromAxisAngle(Yax,0).multiply(qFront);q.slerp(g,w)}
  return{p,q};
}
let next=null;const READY=.1; // a tap that comes too early (or during a close look) is kept and thrown the moment it can be
function toss(style,o){
  if(!hand||hand.wind>=0||hand.t<READY||focus.w>.04){next=[style,o];focus.until=-1;return false}
  next=null;
  if(!style){if(!styleBag.length)styleBag=['high','wobble','high','wobble'].sort(()=>Math.random()-.5);style=styleBag.pop()}
  hand.style=style;hand.o=o;hand.wind=0;
  // unwind to the nearest upright turn so the wind-up never spins backwards
  hand.yaw=((hand.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  focus.until=-1;document.body.classList.add('played');return true;
}
function release(){
  const{p,q}=handPose();const c={body:makeCoin(world,p,q),spin:0,spinTo:0,born:T};launch(c,hand.style,hand.o||{});coins.push(c);document.body.classList.add('some');
  snd.flick();
  if(coins.length>62){const x=coins.shift();world.removeRigidBody(x.body)}
  newHand();hand.t=-.04;
}
function result(c){
  const q=c.body.rotation(),head=up(q)>0,p=c.body.translation();c.head=head;
  // turn the coin on its own axis so the picture reads upright to you
  Q.set(q.x,q.y,q.z,q.w);const f=V(0,0,-1).applyQuaternion(Q);let a=Math.atan2(f.x,-f.z);c.spinTo=head?a:-a;c.spinAt=T;
  const first=!seen[head];seen[head]=true;
  if(first&&!next&&hand.wind<0&&coins[coins.length-1]===c){focus.p.set(p.x,p.y,p.z);focus.until=T+(head?1.15:.8)}
  const el=$(head?'#nt':'#nb');
  if(head){tally.tree++;el.textContent=tally.tree;
    say(letItSnow());snd.shimmer();
  }else{tally.bell++;el.textContent=tally.bell;const g=snd.sing(c.want);say(g.name,g.rare);hangLights(g,V(p.x,p.y+.1,p.z))}
  c.flash=T;
}
const tWarm=new THREE.Color('#ffd9a0'),tSnow=new THREE.Color('#cbdcff'),tSong=new THREE.Color('#ffc988'),tmp=new THREE.Color();
let acc=0;
let sayT;function say(t,rare){const e=$('#say');e.textContent=t;e.classList.toggle('rare',!!rare);e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),4200)}
/* start over: the light takes every coin back up */
function startOver(){
  next=null;if(!coins.length)return;snd.stop();snd.sweep();
  coins.forEach((c,i)=>{const p=c.body.translation(),q=c.body.rotation();gone.push({p:V(p.x,p.y,p.z),q:new THREE.Quaternion(q.x,q.y,q.z,q.w).multiply(Q2.setFromAxisAngle(Yax,c.spin)),t:-Math.min(.9,i*.035)-Math.random()*.1,a:V(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).normalize(),w:rnd(7,13)});world.removeRigidBody(c.body)});
  coins=[];tally={tree:0,bell:0};$('#nt').textContent=$('#nb').textContent=0;streak=0;kind=-1;snowOff=Math.min(snowOff,T);layers.forEach(l=>l.u.off.value=Math.min(l.u.off.value,T-1));
  if(show)show.end=Math.min(show.end,snd.now());rockets=[];focus.until=-1;$('#say').classList.remove('on');document.body.classList.remove('some');
}
const gone=[];
function advance(dt){
  T+=dt;U.time.value=T;
  if(hand){hand.t+=dt;if(next&&hand.wind<0&&hand.t>=READY&&focus.w<=.04)toss(...next);if(hand.wind>=0){hand.wind+=dt;if(hand.wind>.08)release()}else hand.yaw+=dt*.85*(1+.75*Math.cos(hand.yaw*2+Math.PI))}
  acc+=dt;while(acc>=1/120){acc-=1/120;world.step();for(const c of coins){const h=rule(c,1/120);if(h)snd.clink(h,c.body.translation().x);if(c.done&&c.head===undefined)result(c)}}
  // camera
  const foc=T<focus.until;focus.w+=((foc?1:0)-focus.w)*(1-Math.exp(-dt*(foc?5:next?14:3.6)));
  const W=wide(),fp=focus.p.clone().add(V(-focus.p.x*.25,3.75,2.5)),k=focus.w;
  const tall=Math.max(1,.62/camera.aspect);fp.sub(focus.p).multiplyScalar(tall).add(focus.p);
  camP.copy(W.p).lerp(fp,k*.93);camL.copy(W.l).lerp(focus.p.clone().add(V(0,0,.28)),k);
  camera.position.copy(camP);camera.position.x+=Math.sin(T*.21)*.16*(1-k);camera.lookAt(camL);camera.updateMatrixWorld();
  // mood
  const snowing=T<snowOff,sings=show&&snd.now()<show.end;
  tmp.copy(snowing?tSnow:tWarm);if(sings)tmp.lerp(tSong,snowing?.3:1);U.tint.value.lerp(tmp,1-Math.exp(-dt*1.6));spot.color.copy(U.tint.value);
  U.snow.value=clamp(U.snow.value+(snowing&&T>snowOn+3?dt*.028*(1+streak*.4):-dt*.02),0,.8);
  let beat=0;
  flyRockets();for(const l of layers)l.pts.visible=T<l.u.off.value+4.6;
  if(show){const now=snd.now(),over=now-show.end;
    while(show.ni<show.notes.length&&show.notes[show.ni]<=now){show.hit[show.ni%5]=show.notes[show.ni];show.ni++}
    for(const h of show.hit)beat=Math.max(beat,Math.exp(-(now-h)*7));
    if(T>show.next&&over<-3){show.next=T+5.2;fire(null,T,1.5,PAL[(Math.random()*4)|0],false)}
    const fade=over>0?Math.max(0,1-over/4):1;
    for(let i=0;i<NB-1;i++){const on=clamp((show.lit*(NB-1)-i)/1.5);bulb.a[i]=on*fade*(.62+1.7*Math.exp(-Math.max(0,now-show.hit[i%5])*4.2))*(1-.45*focus.w)}
    bulb.a[NB-1]=show.star?fade*(1.9+2.5*Math.exp(-(T-show.star)*2)+.25*Math.sin(T*3)):0;bulbGeo.attributes.a.needsUpdate=true}
  U.haze.value=1-.86*focus.w;U.power.value=1+.12*beat+.02*Math.sin(T*1.3);spot.intensity=230*U.power.value;
  // write instances
  let n=0,na=0,nb=0;const put=(p,q,s=ONE,side=0)=>{M.compose(p,q,s);if(side>=0)faceA.setMatrixAt(na++,M);if(side<=0)faceB.setMatrixAt(nb++,M);edge.setMatrixAt(n,M);proxy.setMatrixAt(n++,M)};
  if(hand&&hand.t>0){const h=handPose();put(h.p,h.q)}
  for(const g of gone){g.t+=dt;const e=Math.max(0,g.t)/1.15,k=e*e;const y=g.p.y+(TOP-.1-g.p.y)*k,s=Math.min(1,(TOP-y)/(TOP-g.p.y+.01)*1.0),tw=k*3;
    A.set((g.p.x*Math.cos(tw)-g.p.z*Math.sin(tw))*s,y,(g.p.x*Math.sin(tw)+g.p.z*Math.cos(tw))*s);Q.setFromAxisAngle(g.a,g.w*k).multiply(g.q);B.setScalar(Math.min(1,s*2.2+.02));put(A,Q,B);g.dead=e>=1}
  for(let i=gone.length;i--;)if(gone[i].dead)gone.splice(i,1);
    for(const c of coins){const p=c.body.translation(),q=c.body.rotation();
    if(c.spinAt!==undefined)c.spin=c.spinTo*ss(0,.5,T-c.spinAt);
    Q.set(q.x,q.y,q.z,q.w);if(c.spin)Q.multiply(Q2.setFromAxisAngle(Yax,c.spin));
    const P=V(p.x,p.y,p.z);put(P,Q,ONE,c.locked?(up(q)>.3?1:up(q)<-.3?-1:0):0);}
  faceA.count=na;faceB.count=nb;edge.count=proxy.count=n;for(const m of[faceA,faceB,edge,proxy])m.instanceMatrix.needsUpdate=true
}
function size(){ // phones draw at their full 3x
  const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,w*h<5e5?3:2));renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  const s=renderer.getDrawingBufferSize(new THREE.Vector2());PX.value=s.y/2;
}
const draw=()=>renderer.render(scene,camera);

(async()=>{
  const[a,b,c,d,e,f]=await Promise.all([treeN,treeO,treeH,bellN,bellO,bellH].map(img));world=await makePhys();
  const im=(g,m)=>{const x=new THREE.InstancedMesh(g,m,MAX);x.frustumCulled=false;x.count=0;x.receiveShadow=true;scene.add(x);return x};
  faceA=im(faceGeo(c,false),faceMat(a,b));faceB=im(faceGeo(f,true),faceMat(d,e));
  edge=im(edgeGeo(),new THREE.MeshStandardMaterial({color:GOLD.clone().multiplyScalar(.82),metalness:1,roughness:.3,envMap:ENV,envMapIntensity:.8}));
  proxy=im(new THREE.CylinderGeometry(R,R,HT*1.7,72),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));proxy.castShadow=true;proxy.receiveShadow=false;
  size();addEventListener('resize',size);newHand();layers.forEach(l=>l.pts.visible=true);hand.t=1;advance(0);layers.forEach(l=>l.pts.visible=true);draw();hand.t=0;
  // tap = a surprise throw; flick upwards = your own throw
  let dn=null;const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{snd.wake();dn={x:e.clientX,y:e.clientY,t:performance.now()}});
  addEventListener('pointerup',e=>{if(!dn)return;snd.wake();const dx=e.clientX-dn.x,dy=dn.y-e.clientY,dt=Math.max(16,performance.now()-dn.t);dn=null;
    if(dy>36){const v=clamp(dy/dt/2.4,.0,1);toss('high',{peak:4.0+3.0*v,tx:clamp(dx/innerWidth*4,-1.1,1.1),spin:12+26*v*(.85+Math.random()*.3)})}
    else if(Math.abs(dx)>50)toss('wobble',{tx:clamp(dx/innerWidth*4,-1.1,1.1)});
    else toss()});
  $('#again').onclick=e=>{snd.wake();startOver();e.currentTarget.blur()};
  addEventListener('keydown',async e=>{if(e.code!=='KeyS'||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;const ti=document.title;
    if(await snd.record(b=>{const a=document.createElement('a'),d=new Date();a.href=URL.createObjectURL(b);a.download=`christmas-coin-sound-${String(d.getHours()).padStart(2,0)}${String(d.getMinutes()).padStart(2,0)}.wav`;a.click();document.title=ti}))document.title='● REC '+ti});
  addEventListener('keydown',e=>{if(e.key>='1'&&e.key<='5'){snd.wake();const g=snd.sing(+e.key);say(g.name,g.rare);hangLights(g,null);return}
    if(e.code==='Space'&&!e.repeat&&e.target===document.body){e.preventDefault();snd.wake();toss()}});
  $('#mute').onclick=()=>{snd.wake();const m=snd.toggle();$('#mute').textContent=m?'Sound off':'Sound on';$('#mute').setAttribute('aria-pressed',!m)};
  document.body.classList.add('ready');
  window.COIN={renderer,focus,scene,advance,draw,toss,snd,startOver,letItSnow,hangLights,layers,get coins(){return coins},get T(){return T},stop:false,camera,force(h){const c=coins[coins.length-1];c.force=h}};
  let last=performance.now();(function loop(now){requestAnimationFrame(loop);if(window.COIN.stop)return;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;advance(dt);draw()})(last);
})();
