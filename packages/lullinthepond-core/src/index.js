/* ---------- Simulation: plain data and pure-ish functions, no drawing ---------- */
const TAU=Math.PI*2, R0=18;
/* What each difficulty changes.
   slack: how much more food than strictly needed the generator guarantees
   speed: ambient drift · cost: share of you spent per puff · edge: tie-break in your favour
   sap: how fast larger ones drain you · eco: how fast the others eat each other
   clear: safe distance to danger at the start · rew: rewinds per pond (-1 = unlimited) */
const LEVELS=[
 {n:'Drowsy',slack:2.4,speed:5, cost:.006,edge:1.06,sap:0, eco:0,  clear:150,hunt:[0,0],hs:0, frogs:0,rew:-1,refill:1,
  d:'Nothing can swallow you. Large ones take a sip and nudge you off. Plenty of food, and the pond waits for you.'},
 {n:'Gentle',slack:1.8,speed:9, cost:.008,edge:1.04,sap:9,eco:0,  clear:110,hunt:[0,0],hs:0, frogs:0,rew:-1,refill:1,
  d:'Large ones can swallow you, but slowly enough to slip away. The others leave each other alone. Rewind as often as you like.'},
 {n:'Steady',slack:1.5,speed:13,cost:.009,edge:1.03,sap:16,eco:.14,clear:85,hunt:[0,1],hs:20,frogs:3,rew:-1,refill:1,
  d:'The others eat each other too, so waiting has a price. Frogs sit on the lily pads and bite if you touch them. Sometimes there is a hunter.'},
 {n:'Lively',slack:1.32,speed:17,cost:.010,edge:1.01,sap:25,eco:.22,clear:72,hunt:[1,2],hs:24,frogs:6,rew:-1,refill:0,
  d:'Faster water, less food to spare, and a hunter or two that you can turn on once you outgrow them. Rewind as often as you like.'},
 {n:'Fierce',slack:1.18,speed:22,cost:.0115,edge:1,sap:42,eco:.36,clear:60,hunt:[2,4],hs:30,frogs:7,rew:-1,refill:0,
  d:'Only just enough food, several hunters, and quick bites. Every puff counts. Rewind as often as you like.'}];
const DRIFT={...LEVELS[0],n:'Drift',cost:.004,speed:7};
const KINDS={
 still:{n:'Still water',s:'No currents here. Just drift.'},
 current:{n:'Slow currents',s:'The water moves. Let it carry you.'},
 shoals:{n:'Shoals',s:'Small ones travel together. Get in their way.'},
 stones:{n:'Stepping stones',s:'Bounce off the stones for free.'},
 night:{n:'Night water',s:'You only light up what is close.'},
 bloom:{n:'Plankton bloom',s:'Crowded and rich.'},
 giants:{n:'Sleeping giants',s:'Slip between them. You need not eat them.'},
 shy:{n:'Shy water',s:'Some flee, but they tire quickly.'}};
const KN=Object.keys(KINDS);

function rnd(w){w.s=w.s+0x6D2B79F5|0;let t=Math.imul(w.s^w.s>>>15,1|w.s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const U=(w,a,b)=>a+(b-a)*rnd(w), I=(w,a,b)=>Math.floor(U(w,a,b+1));
const pick=(w,a)=>a[Math.floor(rnd(w)*a.length)];
const lvl=w=>w.drift?DRIFT:LEVELS[w.d];

function mote(w,x,y,r,k='m'){
  const a=U(w,0,TAU),s=lvl(w).speed*U(w,.4,1.3)*(k==='c'?0:1)/Math.sqrt(Math.max(r,8)/R0);
  return{x,y,r,k,ux:Math.cos(a)*s,uy:Math.sin(a)*s,vx:Math.cos(a)*s,vy:Math.sin(a)*s,ph:U(w,0,TAU),age:0,e:1};
}
/* Lily pads are rooted: they stay put and everyone swims past them freely. Frogs live on them. */
function lilies(w){
  w.pads=[];const frogs=w.m.filter(q=>q.k==='frog'),n=frogs.length?Math.round(frogs.length*1.6)+2:0;
  for(let i=0,t=0;i<n&&t<900;t++){const r=U(w,25,38),near=w.pads.length&&rnd(w)<.55?pick(w,w.pads):null,a=U(w,0,TAU),
      d=near?near.r+r+U(w,14,110):Math.sqrt(rnd(w))*(w.R-r),x=(near?near.x:0)+Math.cos(a)*d,y=(near?near.y:0)+Math.sin(a)*d;
    if(Math.hypot(x,y)+r+14>w.R||Math.hypot(x-w.p.x,y-w.p.y)<r+100)continue;
    if(w.stones.some(o=>Math.hypot(x-o.x,y-o.y)<r+o.r+8)||w.pads.some(o=>Math.hypot(x-o.x,y-o.y)<r+o.r+10))continue;
    w.pads.push({x,y,r,ph:U(w,0,TAU),fl:rnd(w)<.35?U(w,0,TAU):-1});i++}
  w.m=w.m.filter(q=>q.k!=='frog');const free=w.pads.map((_,i)=>i);
  for(const q of frogs){if(!free.length)break;const i=free.splice(I(w,0,free.length-1),1)[0],o=w.pads[i];
    Object.assign(q,{x:o.x,y:o.y,pad:i,vx:0,vy:0,ux:0,uy:0,face:U(w,0,TAU),to:0,hop:U(w,1,5),aim:0,calm:0,air:0,next:-1});q.to=q.face;w.m.push(q)}
}
/* Frogs cannot be eaten. They sit, turn towards another pad, then leap to it, over everything.
   Touch a sitting one and it takes a single bite and dives. */
const LEAP=340;
function padFree(w,i,me){const o=w.pads[i];return !w.m.some(q=>q!==me&&q.k==='frog'&&!q.dive&&q.pad===i)&&Math.hypot(o.x-w.p.x,o.y-w.p.y)>w.p.r+o.r+35}
function frogStep(w,q,dt){
  if(q.dive){q.dive-=dt;if(q.dive<=0)q.r=0;return}
  if(q.air){const f=q.air;f.t=Math.min(1,f.t+dt/f.d);q.x=f.x+(f.X-f.x)*f.t;q.y=f.y+(f.Y-f.y)*f.t;
    if(f.t>=1){q.air=0;q.calm=.4;w.ev.push({t:'land',x:q.x,y:q.y})}return} // a moment's grace after landing
  q.calm-=dt;q.hop-=dt;
  if(q.hop<.8&&!q.aim){q.aim=1;q.next=-1;let best=1e9;w.pads.forEach((o,i)=>{const d=Math.hypot(o.x-q.x,o.y-q.y);if(i===q.pad||d>LEAP)return;const c=d*U(w,.4,1.6);if(c<best&&padFree(w,i,q)){best=c;q.next=i}});
    q.to=q.next>=0?Math.atan2(w.pads[q.next].y-q.y,w.pads[q.next].x-q.x):q.face+U(w,-1.5,1.5)}
  if(q.aim)q.face+=Math.atan2(Math.sin(q.to-q.face),Math.cos(q.to-q.face))*Math.min(1,dt*8);
  if(q.hop<0){q.aim=0;q.hop=U(w,2.2,5.2);
    if(q.next>=0&&padFree(w,q.next,q)){const o=w.pads[q.next],d=Math.hypot(o.x-q.x,o.y-q.y);q.air={x:q.x,y:q.y,X:o.x,Y:o.y,t:0,d:.5+d/430};q.pad=q.next}}
}
/* Walk the food chain: eat everything smaller in order, losing some to thrust.
   Where a step is too tight for this difficulty, add food just below it. */
function ladder(w,rs,slack,eff=.72){
  rs.sort((a,b)=>a-b);let m=R0*R0;const add=[];
  for(const r of rs){const a=r*r;let g=0;
    while(m<a*slack&&g++<60){const f=U(w,.08,.34)*m/Math.max(slack,1.25);add.push(Math.sqrt(f));m+=eff*f}
    m+=eff*a}
  return{rs:rs.concat(add).sort((a,b)=>a-b),m};
}
function free(w,x,y,r,gap){
  if(Math.hypot(x,y)+r+4>w.R)return false;
  for(const s of w.stones)if(Math.hypot(x-s.x,y-s.y)<r+s.r+gap)return false;
  for(const q of w.m)if(Math.hypot(x-q.x,y-q.y)<r+q.r+gap)return false;
  return true;
}
function place(w,r,dmin,dmax){
  for(let i=0;i<260;i++){const a=U(w,0,TAU),d=Math.sqrt(rnd(w))*(w.R-r),x=Math.cos(a)*d,y=Math.sin(a)*d,
    pd=Math.hypot(x-w.p.x,y-w.p.y)-r-w.p.r;
    if(pd<dmin||pd>dmax)continue;if(free(w,x,y,r,i<160?5:1))return[x,y]}
  return null;
}
function vortices(w,power){const n=I(w,2,4),v=[];let sg=rnd(w)<.5?1:-1;
  for(let i=0;i<n;i++){const a=i/n*TAU+U(w,-.4,.4),d=n>2?U(w,.35,.55):.45;v.push({x:Math.cos(a)*d,y:Math.sin(a)*d,s:sg*power*U(w,.8,1.2),w:U(w,.24,.36)});sg=-sg}
  return v}
function flow(w,x,y,o){o[0]=o[1]=0;if(!w.vort.length)return o;
  const X=x/w.R,Y=y/w.R,f=Math.max(0,1-(X*X+Y*Y)**2);
  for(const v of w.vort){const dx=X-v.x,dy=Y-v.y,g=v.s*Math.exp(-(dx*dx+dy*dy)/(2*v.w*v.w))/v.w*1.65*f;o[0]-=dy*g;o[1]+=dx*g}
  return o}

function makePond(d,seed,force){
  const w={s:seed|0,seed,d,drift:false,R:600,m:[],stones:[],pads:[],vort:[],shoals:[],night:false,t:0,puffs:0,ev:[],state:'play',hurt:0,cd:0,eaten:0,rew:LEVELS[d].rew,stuck:false,chk:0};
  rnd(w);const L=LEVELS[d],kind=force||pick(w,KN);w.kind=kind;w.pal=kind==='night'?4:I(w,0,3);
  const tw=kind!=='still'&&rnd(w)<.35?pick(w,['current','night','stones','shy'].filter(k=>k!==kind)):null;w.twist=tw;
  const has=k=>kind===k||tw===k;
  w.goal=kind==='giants'?pick(w,['size','lanterns']):pick(w,['grow','size','elder','lanterns']);
  // sizes
  const g=U(w,1.12,1.19),top=R0*(kind==='bloom'?U(w,2.7,3.3):U(w,3.1,4.1));let rs=[];
  for(let r=R0*U(w,.8,.95);r<top;r*=g){rs.push(r*U(w,.96,1.04));if(rnd(w)<.55)rs.push(r*U(w,.9,1.05))}
  rs.push(top);
  for(let i=I(w,24,34)+(kind==='bloom'?40:0);i--;)rs.push(R0*U(w,.3,.68));
  const hunters=I(w,...L.hunt);
  const lad=ladder(w,rs,L.slack);rs=lad.rs;
  let giants=kind==='giants'?I(w,3,5):0;
  let sum=rs.reduce((a,r)=>a+r*r,0);
  w.R=Math.max(430,Math.sqrt(sum/(kind==='bloom'?.08:.052)+giants*22000));
  const pa=U(w,0,TAU),pd=U(w,.1,.55)*w.R;
  w.p={x:Math.cos(pa)*pd,y:Math.sin(pa)*pd,vx:0,vy:0,r:R0};
  if(has('stones'))for(let i=0,n=I(w,3,6);i<n;i++){const r=U(w,34,80),q=place(w,r,70,1e9);if(q)w.stones.push({x:q[0],y:q[1],r,ph:U(w,0,TAU)})}
  if(has('current'))w.vort=vortices(w,16+7*d);
  w.night=has('night');if(w.night)w.pal=4;
  for(;giants-->0;){const r=top*U(w,1.35,1.9),q=place(w,r,L.clear,1e9);if(q){const o=mote(w,...q,r);o.giant=1;o.ux*=.4;o.uy*=.4;w.m.push(o)}}
  // place large to small; keep danger away and a first meal close
  let near=0;const e=L.edge;
  for(let i=rs.length;i--;){const r=rs[i],safe=r<R0*e*.97;
    let q=safe?(near<6&&i<24?place(w,r,10,210):place(w,r,6,1e9)):place(w,r,L.clear,1e9);
    q=q||place(w,r,4,1e9);if(!q)continue;if(safe)near++;w.m.push(mote(w,...q,r))}
  const by=w.m.filter(q=>!q.giant).sort((a,b)=>a.r-b.r);
  if(has('shy'))for(const q of by)if(q.r>R0*.4&&q.r<top*.8&&rnd(w)<.3)q.k='shy';
  if(kind==='shoals'){const n=I(w,2,3);for(let i=0;i<n;i++){const a=U(w,0,TAU);w.shoals.push({x:Math.cos(a)*w.R*.5,y:Math.sin(a)*w.R*.5,a:U(w,0,TAU)})}
    let j=0;for(const q of by)if(q.r<R0*.75){q.k='shoal';q.sh=j++%n;q.ox=U(w,-85,85);q.oy=U(w,-40,40)}}
  let hn=hunters;for(const q of by)if(hn>0&&q.r>R0*1.12&&q.r<R0*1.8&&q.k==='m'&&Math.hypot(q.x-w.p.x,q.y-w.p.y)>190){q.k='hunter';hn--}
  for(let i=L.frogs;i--;){const r=R0*U(w,.36,.6),q=place(w,r,90,1e9);if(q)w.m.push(mote(w,...q,r,'frog'))}
  // goals
  w.cap=top*(d>2?1.3:1.12);
  if(w.goal==='elder'){const q=by[by.length-1];q.elder=1;q.k='m';q.ux*=.4;q.uy*=.4}
  if(w.goal==='size')w.target=Math.min(top*.92,Math.sqrt(lad.m/L.slack)*.9);
  if(w.goal==='lanterns'){const n=d<2?3:d<4?4:5,c=by.filter(q=>q.r>R0*.6&&q.r<=top*.92&&q.k!=='hunter');w.lan=n;w.got=0;
    for(let i=0;i<n;i++){const q=c[Math.min(c.length-1,Math.round((i+.6)/n*(c.length-1)))];if(q&&!q.lan)q.lan=1;else w.lan--}}
  lilies(w);
  for(const q of w.m)q.age=2;
  return w;
}
function makeDrift(seed){
  const w={s:seed|0,seed,d:0,drift:true,R:640,RT:640,m:[],stones:[],pads:[],vort:[],shoals:[],night:false,t:0,puffs:0,ev:[],state:'play',hurt:0,cd:0,eaten:0,rew:-1,chk:0,kind:'still',pal:0,opened:0,cap:1e9,goal:'none'};
  rnd(w);w.pal=I(w,0,3);w.p={x:0,y:0,vx:0,vy:0,r:R0};
  for(let i=0;i<72;i++)seedDrift(w,12);
  for(const q of w.m)q.age=2;return w;
}
function seedDrift(w,dmin){const p=w.p.r,big=rnd(w)<.24,r=big?p*U(w,1.12,2.3):p*(rnd(w)<.75?U(w,.2,.55):U(w,.55,.92)),q=place(w,r,big?90:dmin,1e9);
  if(q){const o=mote(w,...q,r);if(rnd(w)<.12&&!big)o.k='shy';w.m.push(o)}}
/* The endless pond: once you are large, everything shrinks around you and new water opens up. */
function openUp(w){const s=20/w.p.r;for(const q of[w.p,...w.m]){q.x*=s;q.y*=s;q.r*=s;q.vx*=s;q.vy*=s}
  w.m=w.m.filter(q=>q.r>3);w.R*=s;w.opened++;
  const prev=w.kind;do w.kind=pick(w,['still','current','night','shy','bloom']);while(w.kind===prev);
  w.vort=w.kind==='current'?vortices(w,24):[];w.night=w.kind==='night';w.pal=w.night?4:(w.pal+I(w,1,3))%4;w.ev.push({t:'open',s});}

function puff(w,dx,dy){
  const p=w.p,L=lvl(w),h=Math.hypot(dx,dy);if(!h||p.r<5||w.state!=='play')return false;dx/=h;dy/=h;
  const a=p.r*p.r*L.cost,er=Math.sqrt(a);p.r=Math.sqrt(p.r*p.r-a);
  const al=p.vx*dx+p.vy*dy,dv=9.5*Math.sqrt(p.r/R0)*Math.min(1,Math.max(.12,1-al/190));
  p.vx+=dx*dv;p.vy+=dy*dv;w.puffs++;
  const c=mote(w,p.x-dx*(p.r+er+1),p.y-dy*(p.r+er+1),er,'c');c.vx=p.vx-dx*115;c.vy=p.vy-dy*115;w.m.push(c);
  if(w.m.length>270){const i=w.m.findIndex(q=>q.k==='c');if(i>=0)w.m.splice(i,1)}
  w.ev.push({t:'puff'});return true;
}
const eats=(w,q)=>w.p.r*lvl(w).edge>q.r;
function give(o,da,q){const A=o.r*o.r,n=A+da;o.vx=(A*o.vx+da*q.vx)/n;o.vy=(A*o.vy+da*q.vy)/n;o.r=Math.sqrt(n)}
function shrink(q,dr){const a=q.r*q.r;q.r=Math.max(0,q.r-dr);if(q.r<1.4)q.r=0;return a-q.r*q.r}
function part(a,b,nx,ny,o,bounce){ // push two circles apart and exchange speed along the normal
  const A=a.r*a.r,B=b.r*b.r,s=A+B;a.x-=nx*o*B/s;a.y-=ny*o*B/s;b.x+=nx*o*A/s;b.y+=ny*o*A/s;
  const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const j=-(1+bounce)*rv/s;a.vx-=nx*j*B;a.vy-=ny*j*B;b.vx+=nx*j*A;b.vy+=ny*j*A}
  for(const[q,g]of[[a,1],[b,-1]])if(q.ux!==undefined){const d=(q.ux*nx+q.uy*ny)*g;if(d>0){q.ux-=2*d*nx*g;q.uy-=2*d*ny*g}}}
function solid(w,q,rest){
  const d=Math.hypot(q.x,q.y),R=w.R;if(d+q.r>R&&d>0){const nx=q.x/d,ny=q.y/d,k=Math.max(0,R-q.r);q.x=nx*k;q.y=ny*k;
    const v=q.vx*nx+q.vy*ny;if(v>0){q.vx-=(1+rest)*v*nx;q.vy-=(1+rest)*v*ny}
    if(q.ux!==undefined){const u=q.ux*nx+q.uy*ny;if(u>0){q.ux-=2*u*nx;q.uy-=2*u*ny}}}
  for(const s of w.stones){const dx=q.x-s.x,dy=q.y-s.y,e=Math.hypot(dx,dy)||1,o=q.r+s.r-e;if(o>0){const nx=dx/e,ny=dy/e;q.x+=nx*o;q.y+=ny*o;
    const v=q.vx*nx+q.vy*ny;if(v<0){q.vx-=(1+rest)*v*nx;q.vy-=(1+rest)*v*ny}
    if(q.ux!==undefined){const u=q.ux*nx+q.uy*ny;if(u<0){q.ux-=2*u*nx;q.uy-=2*u*ny}}}}}
const F=[0,0];
function step(w,dt){
  const p=w.p,L=lvl(w);w.t+=dt;if(p.r)w.seen=p.r;w.hurt=Math.max(0,w.hurt-dt*2);w.cd-=dt;
  for(const s of w.shoals){s.a+=Math.sin(w.t*.31+s.x*.01)*.5*dt;const v=16+L.speed*.9;s.x+=Math.cos(s.a)*v*dt;s.y+=Math.sin(s.a)*v*dt;
    if(Math.hypot(s.x,s.y)>w.R*.72)s.a+=((Math.atan2(-s.y,-s.x)-s.a+TAU*5+Math.PI)%TAU-Math.PI)*1.2*dt}
  for(const q of w.m){q.age+=dt;if(q.k==='frog'){frogStep(w,q,dt);continue}let tx=q.ux,ty=q.uy,k=q.k==='c'?1.3:.6;
    const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy)||1,gap=d-p.r-q.r,food=eats(w,q);
    if(q.k==='hunter'&&w.state==='play'){
      if(gap<230&&!food){const l=Math.min(1.2,gap/80),ax=dx+p.vx*l,ay=dy+p.vy*l,h=Math.hypot(ax,ay)||1;tx=ax/h*L.hs;ty=ay/h*L.hs;q.on=1}
      else if(gap<120&&food){tx=-dx/d*L.hs*.8;ty=-dy/d*L.hs*.8;q.on=0}else q.on=0}
    else if(q.k==='shy'){if(food&&gap<70&&q.e>0&&!q.rest){q.e-=dt*.42;tx=-dx/d*46;ty=-dy/d*46;k=2;if(q.e<=0)q.rest=1}else{q.e=Math.min(1,q.e+dt*.14);if(q.e>.9)q.rest=0}}
    else if(q.k==='shoal'){const s=w.shoals[q.sh],c=Math.cos(s.a),n=Math.sin(s.a),ex=s.x+q.ox*c-q.oy*n-q.x,ey=s.y+q.ox*n+q.oy*c-q.y,h=Math.hypot(ex,ey)||1,v=Math.min(48,h*.7);tx=ex/h*v;ty=ey/h*v;k=1.4}
    flow(w,q.x,q.y,F);q.vx+=(tx+F[0]-q.vx)*k*dt;q.vy+=(ty+F[1]-q.vy)*k*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;solid(w,q,.9)}
  if(w.state!=='dead'){flow(w,p.x,p.y,F);const k=w.vort.length?.24:.03;p.vx+=(F[0]-p.vx)*k*dt;p.vy+=(F[1]-p.vy)*k*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;solid(w,p,.85)}
  // you against the others
  if(w.state==='play')for(const q of w.m){if(!q.r||q.dive||q.air||q.calm>0||q.age<.35)continue;const dx=q.x-p.x,dy=q.y-p.y,rr=p.r+q.r;
    if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;const d=Math.hypot(dx,dy)||.01,o=rr-d;if(o<=0)continue;
    if(q.k==='frog'){p.r=Math.sqrt(Math.max(0,p.r*p.r-q.r*q.r));w.hurt=1;q.dive=.8;q.pad=-1;w.ev.push({t:'frog'})}
    else if(eats(w,q)){const r=q.r,a=shrink(q,Math.min(o,(55+p.r)*dt));give(p,w.drift?a*.4:a,q);
      if(!q.r){w.eaten++;w.ev.push({t:'eat',r:r,q:Math.min(1,(q.r0||r)/p.r)});if(q.lan){w.got++;w.ev.push({t:'lan'})}if(q.elder)w.elderGone=1}
      else if(!q.r0)q.r0=r}
    else if(!L.sap){part(p,q,dx/d,dy/d,o,.9);if(w.cd<0&&!w.drift){w.cd=.8;if(p.r>R0*.8)p.r=Math.sqrt(p.r*p.r*.97);w.hurt=.6}if(w.cd<0){w.cd=.5;w.ev.push({t:'bump'})}}
    else{const a=shrink(p,Math.min(o,L.sap*dt));if(q.r<w.cap&&!q.elder)give(q,a,p);w.hurt=1;w.ev.push({t:'hurt'});
      if(p.r<4){p.r=0;w.state='dead';break}}
    if(p.r<4&&w.state==='play'){p.r=0;w.state='dead';break}}
  // the others among themselves
  const M=w.m,n=M.length;
  for(let i=0;i<n;i++){const a=M[i];if(!a.r||a.k==='frog')continue;for(let j=i+1;j<n;j++){const b=M[j];if(!b.r||b.k==='frog')continue;const dx=b.x-a.x,rr=a.r+b.r;if(dx>rr||dx<-rr)continue;const dy=b.y-a.y;if(dy>rr||dy<-rr)continue;
    const d=Math.hypot(dx,dy)||.01,o=rr-d;if(o<=0)continue;const big=a.r>=b.r?a:b,sm=big===a?b:a;
    if(L.eco&&!sm.lan&&!sm.elder&&!big.elder&&!big.giant&&big.k!=='frog'&&sm.k!=='frog'&&big.r<w.cap&&big.r>sm.r*1.06&&big.k!=='shoal')give(big,shrink(sm,Math.min(o,30*L.eco*dt)),sm);
    else part(a,b,dx/d,dy/d,o*.5,.8)}}
  for(const q of M)if(q.k==='c'&&q.age>14)shrink(q,dt*1.5);
  if(M.some(q=>!q.r))w.m=M.filter(q=>q.r>0);
  if(w.drift){w.R+=(w.RT-w.R)*Math.min(1,dt*.35);if(w.p.r>66)openUp(w);
    if((w.chk-=dt)<0){w.chk=.3;const c=w.m.reduce((s,q)=>s+(q.k!=='c'),0);if(c<78)seedDrift(w,60);if(w.m.length>120)for(const q of w.m)if(q.k!=='c'&&q.r<w.p.r*.12)q.k='c'}}
  else if(w.state==='play'){const g=progress(w);if(g.done)w.state='won';
    else if((w.chk-=dt)<0){w.chk=1.5;if(!canWin(w)){if(L.refill){for(let i=0;i<3;i++){const r=p.r*U(w,.4,.75),q=place(w,r,70,1e9);if(q)w.m.push(mote(w,...q,r))}}else w.stuck=true}else w.stuck=false;
      // only after it has held for a few checks, since a larger one being eaten can shrink into reach
      w.hungry=w.stuck&&starved(w)?(w.hungry||0)+1:0;if(w.hungry>=3)w.state='starved'}}
}
function biggest(w){let r=0;for(const q of w.m)if(q.k!=='frog'&&q.r>r)r=q.r;return r}
function progress(w){const r=w.p.r;
  if(w.goal==='grow'){const b=biggest(w);return{f:b?r/b:1,done:r>b}}
  if(w.goal==='size')return{f:(r-0)/w.target,done:r>=w.target};
  if(w.goal==='elder'){if(w.elderGone)return{f:1,done:true};const e=w.m.find(q=>q.elder);return{f:e?Math.min(1,r*lvl(w).edge/e.r):1,done:!e}}
  if(w.goal==='lanterns')return{f:w.got/w.lan,done:w.got>=w.lan};
  return{f:0,done:false}}
/* Nothing edible is left, and swallowing every stray puff would not change that. */
function starved(w){const e=lvl(w).edge;let m=w.p.r**2;for(const q of w.m)if(q.k==='c'&&eats(w,q))m+=q.r*q.r;
  const reach=Math.sqrt(m)*e;return !w.m.some(q=>q.k!=='frog'&&q.k!=='c'&&q.r<reach)}
function canWin(w){const L=lvl(w);let m=w.p.r**2;const need=w.goal==='size'?w.target:w.goal==='grow'?biggest(w):Math.max(0,...w.m.filter(q=>q.lan||q.elder).map(q=>q.r));
  for(const q of w.m.filter(q=>q.k!=='frog').sort((a,b)=>a.r-b.r)){if(Math.sqrt(m)*L.edge>=need)return true;if(q.r>=Math.sqrt(m)*L.edge)return false;m+=q.r*q.r*.9}
  return Math.sqrt(m)*L.edge>=need}

/* A modest automatic player: runs the pond behind the menu, and tests the generator. */
function bot(w,skill=1){
  const p=w.p,sp=Math.sqrt(p.r/R0);let ax=0,ay=0,bad=0;
  for(const q of w.m){if(q.k!=='frog'&&eats(w,q)||q.age<.3||q.dive||q.air)continue;const dx=q.x-p.x,dy=q.y-p.y,vx=q.vx-p.vx,vy=q.vy-p.vy,vv=vx*vx+vy*vy+.01,
    T=Math.min(2.6*skill,Math.max(0,-(dx*vx+dy*vy)/vv)),cx=dx+vx*T,cy=dy+vy*T,cd=Math.hypot(cx,cy)||1,gap=cd-p.r-q.r;
    if(gap<8){const s=(8-gap+4)/(T+.4);ax-=cx/cd*s;ay-=cy/cd*s;bad=1}}
  if(bad)return Math.hypot(ax,ay)>2?[ax,ay]:null;
  let best=0,t=null;for(const q of w.m){if(q.k==='frog'||!eats(w,q)||q.r*1.03>p.r*lvl(w).edge||q.r<p.r*.12)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);
    let s=(q.r*q.r+(q.lan||q.elder?p.r*p.r:0))/(d+60);
    for(const z of w.m)if(z.r>p.r&&!eats(w,z)){const h=Math.hypot(z.x-q.x,z.y-q.y)-z.r-p.r;if(h<p.r)s*=.15}
    if(s>best){best=s;t=q}}
  if(!t)return null;const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy)||1,v=(34+14*skill)*sp,ex=dx/d*v+t.vx*.8-p.vx,ey=dy/d*v+t.vy*.8-p.vy;
  return Math.hypot(ex,ey)>16*sp?[ex,ey]:null;
}

export { TAU, R0, LEVELS, KINDS, rnd, U, lvl, makePond, makeDrift, step, puff, flow, eats, biggest, progress, canWin, starved, bot, lilies };
