import RAPIER from '@dimforge/rapier3d-compat';
export const R=.62, HT=.062, G=26, POOL=2.95, TOP=8.7;
export { RAPIER };
export async function makePhys(){
  await RAPIER.init();
  const w=new RAPIER.World({x:0,y:-G,z:0}); w.timestep=1/120;
  w.createCollider(new RAPIER.ColliderDesc(new RAPIER.HalfSpace({x:0,y:1,z:0})).setFriction(.55).setRestitution(.22));
  return w;
}
export function makeCoin(w,p,q){
  const b=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setLinearDamping(.05).setAngularDamping(.12));
  w.createCollider(RAPIER.ColliderDesc.cylinder(HT,R).setFriction(.42).setRestitution(.16).setDensity(6),b);
  return b;
}
const rnd=(a,b)=>a+Math.random()*(b-a), sgn=()=>Math.random()<.5?-1:1;
// launch from S; o: {peak, tx, spin} come from a swipe
export function launch(c,style,o={}){
  const b=c.body,S=b.translation();
  {
    const peak=o.peak??(style==='high'?rnd(5.7,6.6):rnd(4.3,5.1));
    const vy=Math.sqrt(2*G*Math.max(.4,peak-S.y)),t=vy/G+Math.sqrt(2*peak/G);
    const a=rnd(0,6.283),r=Math.sqrt(Math.random())*.95,tx=(o.tx??0)+Math.cos(a)*r,tz=.25+Math.sin(a)*r;
    b.setLinvel({x:(tx-S.x)/t,y:vy,z:(tz-S.z)/t},true);
    if(style==='high') b.setAngvel({x:-(o.spin??rnd(24,38)),y:rnd(-1,1),z:rnd(-1.5,1.5)},true);
    else b.setAngvel({x:-rnd(14,22),y:rnd(7,13)*sgn(),z:rnd(7,13)*sgn()},true);
  }
  c.air=true; c.still=0; c.age=0; c.done=false; c.rest=0; c.pv=b.linvel(); c.hit=0;
}
export function up(q){return 1-2*(q.x*q.x+q.z*q.z)} // y of the coin's axis
// one fixed step of house rules; returns impact strength (0 = none)
export function rule(c,dt){
  const b=c.body; if(c.locked)return 0;
  const v=b.linvel(),p=b.translation(),pv=c.pv; c.age+=dt; let hit=0;
  const d=Math.hypot(v.x-pv.x,v.y-pv.y+G*dt,v.z-pv.z);
  if(d>.55&&c.age-c.hit>.025){hit=d;c.hit=c.age}
  let nx=v.x,nz=v.z,ch=false;
  if(hit&&c.air&&p.y<1.2){ nx*=.3;nz*=.3;ch=true;c.air=false;b.setAngularDamping(2.6); }
  if(!c.air&&p.y<1.3&&!c.done){
    const r=Math.hypot(p.x,p.z);
    if(r>1.7){const k=(r-1.6)*9*dt;nx-=p.x/r*k;nz-=p.z/r*k;ch=true}
  }
  if(ch)b.setLinvel({x:nx,y:v.y,z:nz},true);
  if(c.done){ // called: bleed off the last wobble, then lock it for good
    c.rest+=dt;const a=b.angvel(),k=Math.exp(-dt*Math.min(26,c.rest*30));
    b.setLinvel({x:v.x*k,y:v.y,z:v.z*k},true);b.setAngvel({x:a.x*k,y:a.y*k,z:a.z*k},true);
    if(c.rest>.5&&Math.abs(v.y)<.15||c.rest>1.2){b.setBodyType(RAPIER.RigidBodyType.Fixed,false);c.locked=true}
  }
  c.pv=b.linvel();
  const a=b.angvel(),sp=Math.hypot(v.x,v.y,v.z)+Math.hypot(a.x,a.y,a.z)*.35;
  if(!c.air&&!c.done){
    // an edge-balanced coin gets a nudge
    const u=Math.abs(up(b.rotation()));
    if(sp<.35&&u<.35&&p.y>.4){b.applyTorqueImpulse({x:rnd(-.2,.2),y:0,z:rnd(-.25,.25)},true)}
    else if(u>.955&&Math.abs(v.y)<.8||sp<.16){c.still+=dt}else c.still=Math.max(0,c.still-dt*2);
    if(c.still>.1||c.age>3.2){c.done=true;b.collider(0).setRestitution(0)}
  }
  return hit;
}

