// Lull in the Pond: drawing, sound, input and the flow of the game.
// The rules live in @famerlo/lullinthepond-core. What differs between the
// website and the iOS app lives in platform.js.
import { TAU, R0, LEVELS, KINDS, lvl, makePond, makeDrift, step, puff, flow, eats, biggest, progress, bot } from '@famerlo/lullinthepond-core'
import { CROWN, picture, title, hint, stars } from './goals.js'
import { load, save as store, clean, ready, haptic, wireLinks } from './platform.js'

const F=[0,0]; // scratch vector for flow()
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const PAL=[['#2aa7b5','#0c6379','#d9c7a0','#a8906a','#8fae72','#55804f'],['#3c7fce','#1c3f86','#d3c6a6','#99907f','#7fa078','#476f58'],['#8a63b4','#44306f','#cdb0a8','#8f7484','#85829a','#55567a'],['#2f9e85','#0f5b52','#d6cb9c','#988c68','#9cb06a','#5f7f45'],['#173a5e','#081a30','#55606c','#3d4858','#1d3540','#10242e']];
const st=load(),save=()=>store(st);
let w,mode='menu',speed=1,slow=false,userZoom=1,cam={x:0,y:0,z:1},snaps=[],snapT=0,intro=false,started=false,fx=[],down=false,puffT=0,sayT=0,open=0,endT=0,now=0,colNow=null;
const mouse={x:0,y:0,seen:false},stage=$('stage');let W=0,H=0,D=1,hudBoxes=[];
/* The pond fills the window. The Famerlo footer lies over it, and is only there when you are not playing. */
function size(){D=Math.min(2,devicePixelRatio||1);W=stage.clientWidth;H=stage.clientHeight;cv.width=W*D;cv.height=H*D;boxes()}
/* Where the controls are, so that the arrows at the edge can stay clear of them. */
function boxes(){hudBoxes=['goal','tr','bl'].map(i=>$(i).getBoundingClientRect()).filter(b=>b.width)}
new ResizeObserver(()=>document.documentElement.style.setProperty('--foot',$('famerlo').offsetHeight+'px')).observe($('famerlo'));
new ResizeObserver(()=>{size();if(w)draw(0)}).observe(stage);size(); // resizing clears the canvas: redraw at once, so turning the phone does not flash
/* Mouse or finger: decides the wording, and follows whatever was used last. */
let touch=matchMedia('(pointer:coarse)').matches;const Tap=()=>touch?'Tap':'Click';
function setTouch(t){if(t===touch&&document.body.dataset.input)return;touch=t;document.body.dataset.input=t?'touch':'mouse'}setTouch(touch);

/* ---- light on water: one tile, drawn twice ---- */
const tile=document.createElement('canvas');tile.width=tile.height=256;{const t=tile.getContext('2d'),im=t.createImageData(256,256),k=TAU/256;
for(let y=0;y<256;y++)for(let x=0;x<256;x++){const X=x*k,Y=y*k,a=X*2+1.3*Math.sin(Y*2+Math.sin(X)),b=Y*2+1.2*Math.sin(X*3-1+Math.cos(Y*2)),
v=Math.abs(Math.sin(a)+Math.sin(b)+.7*Math.sin(X+Y+Math.sin(Y*3)))/2.7,c=Math.pow(1-v,7),i=(y*256+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=c*255}t.putImageData(im,0,0)}
const pat=g.createPattern(tile,'repeat');
const specks=Array.from({length:110},()=>({x:Math.random()*2-1,y:Math.random()*2-1,l:Math.random()}));
/* The bank, laid out once: stones with gaps, tufts of reed, flowers and soft patches of grass. a = angle, d = distance in pond radii */
const Rn=(a,b)=>a+(b-a)*Math.random(),bank={stones:[],reeds:[],flowers:[],patches:[],blades:[]};
for(let a=0;a<TAU-.03;){const z=Math.random()<.22?Rn(.02,.03):Rn(.008,.017);a+=z*.95;bank.stones.push({a,d:1.012+Rn(0,.022),s:z,q:Rn(.7,.95),t:Rn(-.5,.5),c:Math.random()});a+=z*.95+(Math.random()<.3?Rn(.04,.15):Rn(.002,.02))}
for(let i=0;i<24;i++){const a=(i+Rn(-.4,.4))/24*TAU,l=Rn(.05,.09);bank.reeds.push({a,ph:Rn(0,TAU),b:Array.from({length:Rn(5,9)|0},(_,j)=>({o:Rn(-.02,.02),l:l*Rn(.6,1.15),n:Rn(-1,1),cat:Math.random()<.16&&j>1,c:Math.random()}))})}
for(let i=0;i<44;i++)bank.flowers.push({a:Rn(0,TAU),d:Rn(1.065,1.3),s:Rn(.0045,.0075),c:['#fff6e6','#ffe07a','#f7bcd2'][Math.random()*3|0]});
for(let i=0;i<70;i++)bank.patches.push({a:Rn(0,TAU),d:Rn(1.08,2.3),s:Rn(.05,.17),t:Rn(0,3),c:i%2});
for(let i=0;i<210;i++)bank.blades.push({a:Rn(0,TAU),d:1.05+Rn(0,1)**1.7*.9,s:Rn(.012,.024),t:Rn(-.5,.5)});

/* ---- sound: a slow pentatonic wash and a pluck per meal ---- */
let ac,out,echo,padT=0,lastEat=0;const SC=[0,3,5,7,10,12,15,17,19,22];
function audio(){if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=st.snd?.5:0;out.connect(ac.destination);
echo=ac.createDelay(1);echo.delayTime.value=.42;const f=ac.createGain();f.gain.value=.42;echo.connect(f);f.connect(echo);echo.connect(out)}catch{ac=null}}
function tone(fr,vol,att,dur,type='sine'){if(!ac||!st.snd)return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.value=fr;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+att);v.gain.exponentialRampToValueAtTime(.0001,t+att+dur);o.connect(v);v.connect(out);v.connect(echo);o.start(t);o.stop(t+att+dur+.05)}
const root=()=>[110,98,123.5,103.8,87.3][w?w.pal:0];
function pads(dt){if((padT-=dt)>0||!ac)return;padT=2.6+Math.random()*2.6;const n=SC[Math.random()*7|0];tone(root()*2**(n/12),.09,1.6,4.5,'triangle');if(Math.random()<.5)tone(root()*2**(SC[2+Math.random()*7|0]/12)*2,.035,2,4)}
function sounds(){for(const e of w.ev){
  if(e.t==='eat'&&now-lastEat>.05){lastEat=now;const n=SC[Math.max(0,Math.min(9,Math.round(9-e.q*8)))];if(e.q>.1)tone(root()*4*2**(n/12),.1,.008,.7)}
  if(e.t==='eat'&&mode==='play'&&e.q>.35)buzz('light');
  if(e.t==='puff')tone(150+Math.random()*30,.05,.005,.12);if(e.t==='hurt'&&mode==='play')buzz('warning',1.2);
  if(e.t==='lan'){buzz('medium',0);[0,7,12,19].forEach((n,i)=>setTimeout(()=>tone(root()*4*2**(n/12),.08,.01,1.2),i*90))}
  if(e.t==='frog'){if(mode==='play')buzz('warning',0);tone(118,.07,.01,.1,'sawtooth');setTimeout(()=>tone(96,.08,.01,.16,'sawtooth'),130);if(!st.frog&&mode==='play'){st.frog=1;save();say('A frog took a bite and dived. The lily pads are harmless, but you can\'t eat the frogs.',5)}}if(e.t==='bump')tone(90,.12,.01,.25);
  if(e.t==='land'&&Math.hypot(e.x-w.p.x,e.y-w.p.y)<260)tone(210,.03,.005,.1);
  if(e.t==='open'){cam.z/=e.s;cam.x*=e.s;cam.y*=e.s;open=1;[0,5,12].forEach((n,i)=>setTimeout(()=>tone(root()*2*2**(n/12),.08,.4,2.5),i*260));if(mode==='play')say('The pond opens up. '+KINDS[w.kind].n+'.',4);snaps=[]}
}
  w.ev.length=0}

let lastBuzz=0;function buzz(kind,gap=.12){if(now-lastBuzz<gap)return;lastBuzz=now;haptic(kind)}

/* ---- flow of the game ---- */
function say(t,s=4){$('say').textContent=t;$('say').classList.add('on');sayT=s}
function begin(nw){w=nw;snaps=[structuredClone(w)];snapT=0;started=false;intro=true;userZoom=1;speed=1;slow=false;endT=0;colNow=null;cam.x=w.p.x;cam.y=w.p.y;cam.z=zoomFor()*.6;mode='play';show();
  say(w.drift?'As you grow, the pond opens up. '+how():KINDS[w.kind].s+' '+how(),8)}
const how=()=>st.steer?Tap()+' behind yourself to push off.':Tap()+' where you want to go.';
const seedNew=()=>(Math.random()*1e6|0)+1;
function newPond(){let n,i=0;do n=makePond(st.d,seedNew());while(i++<12&&last&&(n.kind===last.kind||n.goal===last.goal&&i<8));last={kind:n.kind,goal:n.goal};begin(n)}let last=null;
function again(){begin(w.drift?makeDrift(seedNew()):makePond(w.d,w.seed))}
function rewind(){if(!w||mode==='menu'||mode==='pause'||w.state==='won'||w.state==='starved')return;if(w.rew===0){if(mode==='play')say('No rewinds on this difficulty, or none left.',2.5);return}
  if(!snaps.length)return;const left=w.rew,k=Math.max(0,snaps.length-(w.state==='dead'?7:6));w=structuredClone(snaps[k]);snaps.length=Math.max(1,k+1);snapT=0;w.rew=left<0?-1:left-1;mode='play';slow=false;endT=0;speed=1;started=intro=false;show();
  say(w.rew<0?`Rewound a few seconds. The pond waits for your ${Tap().toLowerCase()}.`:`Rewound. ${w.rew} left. The pond waits for your ${Tap().toLowerCase()}.`,4)}
function show(){$('menu').hidden=mode!=='menu';$('hud').hidden=mode==='menu';$('hud').classList.toggle('behind',mode==='pause'||mode==='end');$('hud').classList.toggle('intro',intro);$('intro').hidden=!intro||mode!=='play';$('famerlo').hidden=mode==='play';$('card').hidden=mode!=='pause'&&mode!=='end';
  document.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===speed));
  $('sndt').textContent=st.snd?'Sound on':'Sound off';$('snd').setAttribute('aria-label',st.snd?'Sound on':'Sound off');$('snd').classList.toggle('muted',!st.snd);$('rew').hidden=w.rew===0;$('rew').textContent=w.rew>0?`Rewind (${w.rew})`:'Rewind';
  if(mode!=='menu'){$('gt').textContent=$('it').textContent=title(w);$('gi').innerHTML=$('ii').innerHTML=$('ci').innerHTML=picture(w.goal);$('is').textContent=hint(w);$('ik').textContent=w.drift?'':pondName();
    $('bar').hidden=w.drift||w.goal==='lanterns';$('stars').hidden=w.goal!=='lanterns';showStars()}
  LEVELS.forEach((l,i)=>{$('d'+i).setAttribute('aria-pressed',i===st.d);$('e'+i).setAttribute('aria-pressed',i===st.d)});$('dd').textContent=$('cdd').textContent=LEVELS[st.d].d+(st.wins[st.d]?` ${st.wins[st.d]} cleared so far.`:'');
  document.querySelectorAll('[data-steer]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.steer===st.steer));boxes()}
const pondName=()=>KINDS[w.kind].n+(w.twist?' with '+{current:'currents',night:'night',stones:'stones',shy:'shy ones'}[w.twist]:'');
let starsNow='';function showStars(){if(w.goal!=='lanterns'||starsNow===w.got+'/'+w.lan)return;starsNow=w.got+'/'+w.lan;$('stars').innerHTML=stars(w.got,w.lan);$('stars').setAttribute('aria-label',`${w.got} of ${w.lan} stars caught`)}
/* The card when paused or finished. acts: what to do with this pond. Below or above it: another pond, with the
   difficulty for it. `next` names that button, and puts it first when this pond is over. */
const home=$('home'); // kept here: emptying #cb takes it out of the page, where $() can't find it
function card(t,s,acts,next){$('ct').textContent=t;$('cs').textContent=s;$('cb').replaceChildren(...acts.filter(Boolean).map(([n,f],i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=f;if(!i&&!next)b.className='go';return b}));
  $('new').textContent=next||'New pond';$('new').classList.toggle('go',!!next);$('cd').hidden=w.drift;$('cst').hidden=mode!=='pause';$('ch').after(...next?[$('cd'),$('cb')]:[$('cb'),$('cd')]);(next?$('cb'):$('ce')).append(home);$('ce').hidden=!!next;$('card').classList.toggle('paused',mode==='pause');
  show();$('card').scrollTop=0;cardAt=performance.now();if(!touch)$('card').querySelector('.go').focus({preventScroll:true})}
/* The card and the footer appear where you were just tapping: ignore a tap that was meant for the pond. */
let cardAt=0;for(const i of['card','famerlo'])$(i).addEventListener('click',e=>{if(mode==='end'&&e.detail&&performance.now()-cardAt<450){e.stopPropagation();e.preventDefault()}},true);
function menu(){mode='menu';w=makeDrift(seedNew());colNow=null;cam={x:0,y:0,z:zoomFor()};show()}
function pause(){if(mode==='pause'){mode='play';show();return}if(mode!=='play')return;mode='pause';release();slow=false;
  card('Paused',w.drift?'Endless drift.':`${title(w)}. ${LEVELS[w.d].n} pond, ${clock()} in.`,[['Carry on',pause],!w.drift&&['Restart this pond',again]])}
/* How to play, and about Famerlo. Lies on top of the start screen. */
let aboutFrom=null;
function about(){aboutFrom=document.activeElement;$('about').hidden=false;$('about').querySelector('.prose').scrollTop=0;$('menu').inert=true;$('aboutx').focus({preventScroll:true,focusVisible:false})}
function closeAbout(){$('about').hidden=true;$('menu').inert=false;aboutFrom?.focus?.({preventScroll:true,focusVisible:false})}
const clock=()=>{const s=Math.round(w.t);return s<60?s+(s===1?' second':' seconds'):`${s/60|0} min ${s%60} s`};
function finish(){mode='end';release();buzz(w.state==='won'?'success':'warning',0);
  if(w.state==='won'){st.wins[w.d]++;save();card(pickOne(['Lovely.','The pond is yours.','Nicely drifted.']),`${clock()}, ${w.puffs} puffs, ${w.eaten} absorbed.`,[['Play this one again',again]],'Next pond')}
  else if(w.state==='starved')card('Nothing left to eat','Everyone else is larger than you now. The others eat too, so go for the nearby food early.',[['Same pond again',again]],'New pond');
  else card('Swallowed','You can go back a few seconds and drift another way.',[w.rew!==0&&['Rewind',rewind],['Same pond again',again]])}
const pickOne=a=>a[Math.random()*a.length|0];

/* ---- input ---- */
$('seg').innerHTML=LEVELS.map((l,i)=>`<button id="d${i}">${l.n}</button>`).join('');
$('cseg').innerHTML=LEVELS.map((l,i)=>`<button id="e${i}">${l.n}</button>`).join('');
LEVELS.forEach((l,i)=>$('d'+i).onclick=$('e'+i).onclick=()=>{st.d=i;save();show()});
document.querySelectorAll('[data-steer]').forEach(b=>b.onclick=()=>{st.steer=+b.dataset.steer;save();show()});
$('new').onclick=newPond;home.onclick=menu;
$('play').onclick=()=>{audio();newPond()};$('drift').onclick=()=>{audio();begin(makeDrift(seedNew()))};
$('howto').onclick=about;document.querySelectorAll('[data-goal]').forEach(e=>e.innerHTML=picture(e.dataset.goal));$('aboutx').onclick=closeAbout;wireLinks(()=>{if(mode==='play')pause()});
$('pause').onclick=pause;$('rew').onclick=rewind;$('snd').onclick=sound;
function sound(){st.snd=st.snd?0:1;save();audio();if(out)out.gain.value=st.snd?.5:0;show()}
function setSpeed(s){speed=s;show()}document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>setSpeed(+b.dataset.s));
const toWorld=(x,y)=>[(x-W/2-off())/cam.z+cam.x,(y-H/2)/cam.z+cam.y];
const off=()=>mode==='menu'&&W>760?Math.min(230,W*.17):0;
function doPuff(){const[x,y]=toWorld(mouse.x,mouse.y),s=st.steer?-1:1;if(puff(w,(x-w.p.x)*s,(y-w.p.y)*s)){started=true;puffT=.17;if(intro){intro=false;show()}}}
/* Mouse: left puffs, right slows time. Touch: one finger puffs, two fingers slow time and pinch to zoom.
   A finger waits a moment before the first puff, since a puff costs some of you and it may be the start of a pinch. */
const fingers=new Map(),HOLD=70;let pinch=null,press=0,keySlow=false;
const zoomTo=z=>{userZoom=Math.max(.25,Math.min(2.5,z))};
const spread=()=>{const[a,b]=[...fingers.values()];return Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))};
function aim(e){const b=stage.getBoundingClientRect();mouse.x=e.clientX-b.left;mouse.y=e.clientY-b.top;mouse.seen=true}
function release(){clearTimeout(press);press=0;fingers.clear();pinch=null;down=false;slow=keySlow}
cv.addEventListener('pointerdown',e=>{setTouch(e.pointerType!=='mouse');if(document.activeElement!==document.body)document.activeElement?.blur?.();
  if(mode!=='play')return;audio();try{cv.setPointerCapture(e.pointerId)}catch{}
  if(!touch){aim(e);if(e.button===2){slow=true;return}if(e.button===0){down=true;doPuff()}return}
  if(e.isPrimary)release(); // a finger whose end we never heard about
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(fingers.size===1&&!pinch){aim(e);press=setTimeout(()=>{press=0;if(mode==='play'){down=true;doPuff()}},HOLD)}
  else if(fingers.size===2){clearTimeout(press);press=0;down=false;slow=true;pinch={d:spread(),z:userZoom}}});
addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){aim(e);if(!(e.buttons&1))down=false;if(!(e.buttons&2)&&!keySlow)slow=false;return}
  const f=fingers.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;
  if(pinch){if(fingers.size>=2)zoomTo(pinch.z*spread()/pinch.d)}else aim(e)});
addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){if(e.button===2)slow=keySlow;else down=false;return}
  if(!fingers.delete(e.pointerId))return;
  if(press){clearTimeout(press);press=0;if(mode==='play')doPuff()}
  down=false;slow=keySlow;if(!fingers.size)pinch=null; // after a pinch, the finger left behind does not steer
  if(ac)audio()});
addEventListener('pointercancel',release);
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();zoomTo(userZoom*Math.exp(-e.deltaY*(e.deltaMode?.04:.0013)))},{passive:false});
for(const t of['gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault()); // Safari's own page zoom
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();
  if(!$('about').hidden){if(k==='escape')closeAbout();return}
  if(k===' '&&mode==='play'){e.preventDefault();slow=keySlow=true;return}if(e.repeat)return;
  if(k==='escape'||k==='p')pause();else if(k==='z')rewind();else if(k==='m')sound();else if(mode==='play'||mode==='end'){if(k==='r')again();if(k==='n'&&!w.drift)newPond()}
  if(mode==='play'&&'123'.includes(k))setSpeed([.4,1,2][k-1])});
addEventListener('keyup',e=>{if(e.key===' '){if(mode==='play')e.preventDefault();slow=keySlow=false}});
addEventListener('blur',()=>{keySlow=false;release();if(mode==='play'&&started)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')pause();ac?.suspend()}else if(ac)audio()});

/* ---- drawing ---- */
const mix=(a,b,t)=>{const f=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=Array.isArray(a)?a:f(a),B=Array.isArray(b)?b:f(b);return A.map((v,i)=>v+(B[i]-v)*t)},rgb=(c,a=1)=>`rgba(${c.map(v=>v|0)},${a})`;
/* On a phone the short side alone would make everything tiny, so let the long side count too.
   Zooming out stops when the whole pond fits. Windows at least 580 px both ways are unaffected. */
function zoomFor(){const r=Math.max(w.p.r,8),short=Math.min(H,W)/2,half=Math.max(short,Math.min(290,Math.sqrt(W*H)/2)),view=Math.min(w.R*1.04,150+r*8.5),z=half/view*(mode==='menu'?1:userZoom),min=short/(w.R*1.08);return Math.max(min,Math.min(4,z))}
function blob(x,y,r,sr,ph,amp,k,sq=0,an=0){const n=Math.max(14,Math.min(56,sr*.7+k*2|0));g.beginPath();for(let i=0;i<=n;i++){const a=i/n*TAU,q=r*(1+amp*Math.sin(a*k+ph)+.012*Math.sin(a*3+now*1.3+ph)),c=Math.cos(a),s=Math.sin(a),e=1+sq*Math.cos(2*(a-an));g.lineTo(x+c*q*e,y+s*q*e)}g.closePath()}
function eyes(x,y,r,a,col,lid,one){const c=Math.cos(a),s=Math.sin(a),n=one?[0]:[-.26,.26];for(const o of n){const ex=x+c*r*.3-s*r*o*1.2,ey=y+s*r*.3+c*r*o*1.2,er=r*(one?.24:.15);
  if(lid){g.strokeStyle=col;g.lineWidth=r*.07;g.lineCap='round';g.beginPath();g.arc(ex,ey-er*.3,er,.25,Math.PI-.25);g.stroke()}
  else{g.fillStyle='#fffdf2';g.beginPath();g.arc(ex,ey,er,0,TAU);g.fill();g.fillStyle=col;g.beginPath();g.arc(ex+c*er*.35,ey+s*er*.35,er*.58,0,TAU);g.fill()}}}
function star(x,y,r,rot){g.beginPath();for(let i=0;i<10;i++){const a=rot+i*Math.PI/5,q=i%2?r*.46:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
const LEG=[[[-.55,.4],[.05,1],[-.7,1.08],[-.3,1.42]],[[-.6,.35],[-1.15,.72],[-1.75,.5],[-2.25,.72]]],ARM=[[[.4,.45],[.55,1],[.98,1.16]],[[.4,.45],[.2,.9],[-.2,1.12]]];
function limb(P,ext,sd){g.beginPath();P[0].forEach((a,i)=>g.lineTo(a[0]+(P[1][i][0]-a[0])*ext,sd*(a[1]+(P[1][i][1]-a[1])*ext)))}
function drawFrog(q,al,sr){const p=w.p,t=q.dive?1-q.dive/.8:0,up=q.air?Math.sin(q.air.t*Math.PI):0,ext=Math.min(1,up*2.2);
  if(up){g.globalAlpha=al*.28;g.fillStyle='#001018';g.beginPath();g.ellipse(q.x+q.r*up*1.6,q.y+q.r*up*2.2,q.r*1.2,q.r*.9,0,0,TAU);g.fill()}
  if(q.dive){g.strokeStyle='#f3fff0';g.lineWidth=1.8/cam.z;for(const o of[0,.25]){const u=t-o;if(u>0){g.globalAlpha=al*.8*(1-u);g.beginPath();g.arc(q.x,q.y,q.r*(.8+u*3),0,TAU);g.stroke()}}
    if(t<.4&&p.r){const a=Math.atan2(p.y-q.y,p.x-q.x);q.face=a;g.globalAlpha=al;g.strokeStyle='#ff7fa5';g.lineWidth=q.r*.3;g.lineCap='round';g.beginPath();g.moveTo(q.x+Math.cos(a)*q.r*.8,q.y+Math.sin(a)*q.r*.8);g.lineTo(p.x-Math.cos(a)*p.r*.7,p.y-Math.sin(a)*p.r*.7);g.stroke()}
    al*=Math.max(0,1-Math.max(0,t-.25)*2.4)}
  g.globalAlpha=al;if(sr<3.2){g.fillStyle='#b4e336';g.strokeStyle='#17300f';g.lineWidth=1/cam.z;g.beginPath();g.arc(q.x,q.y,q.r,0,TAU);g.fill();g.stroke();return}
  g.save();g.translate(q.x,q.y);g.rotate(q.face);const k=q.r*(1.12+up*.55)*(1-t*.35),c=q.aim?.09:.02*Math.sin(now*3+q.ph);g.scale(k*(1-c),k*(1+c));g.lineCap=g.lineJoin='round';
  for(const[col,lw]of[['#17300f',.46],['#9ccf2b',.25]]){g.strokeStyle=col;g.lineWidth=lw;for(const sd of[-1,1]){limb(LEG,ext,sd);g.stroke();limb(ARM,ext,sd);g.stroke()}}
  g.fillStyle='#b4e336';g.strokeStyle='#17300f';g.lineWidth=.13;g.beginPath();g.ellipse(0,0,1,.76,0,0,TAU);g.fill();g.stroke();
  g.fillStyle='#24481a';for(const[x,y,z]of[[-.52,.12,.17],[-.12,-.36,.15],[-.05,.3,.13],[-.5,-.3,.1],[.2,-.02,.11]]){g.beginPath();g.arc(x,y,z,0,TAU);g.fill()}
  const near=p.r&&Math.hypot(p.x-q.x,p.y-q.y)<150+p.r,la=near?Math.atan2(p.y-q.y,p.x-q.x)-q.face:0;
  for(const sd of[-1,1]){g.fillStyle='#fffbe0';g.beginPath();g.arc(.62,.46*sd,.3,0,TAU);g.fill();g.stroke();g.fillStyle='#17300f';g.beginPath();g.arc(.62+Math.cos(la)*.1,.46*sd+Math.sin(la)*.1,.15,0,TAU);g.fill()}
  g.restore()}
function drawPad(o,f){const{r}=o,a=o.ph+(calm?0:Math.sin(now*.5+o.ph)*.05);g.save();g.translate(o.x,o.y);g.globalAlpha=.22*f;g.fillStyle='#001018';g.beginPath();g.arc(r*.1,r*.15,r,0,TAU);g.fill();
  g.rotate(a);g.scale(r,r);g.globalAlpha=f;g.lineJoin=g.lineCap='round';
  g.beginPath();g.moveTo(.12,0);g.arc(0,0,1,.24,TAU-.24);g.closePath();g.fillStyle='#2c7a43';g.fill();g.strokeStyle='#14492b';g.lineWidth=.07;g.stroke();
  g.beginPath();g.arc(0,0,.86,.34,TAU-.34);g.strokeStyle='#4fa35a';g.lineWidth=.07;g.stroke();
  g.beginPath();for(let i=1;i<8;i++){const b=i*TAU/8;g.moveTo(Math.cos(b)*.16,Math.sin(b)*.16);g.lineTo(Math.cos(b)*.7,Math.sin(b)*.7)}g.strokeStyle='#409352';g.lineWidth=.045;g.stroke();
  if(o.fl>=0){g.translate(Math.cos(Math.PI+o.fl*.2)*.78,Math.sin(Math.PI+o.fl*.2)*.78);for(const[n,l,c]of[[8,.42,'#f7b3cf'],[6,.29,'#ffe6f0']]){g.fillStyle=c;for(let i=0;i<n;i++){g.save();g.rotate(i*TAU/n+l);g.beginPath();g.ellipse(l*.55,0,l*.5,l*.24,0,0,TAU);g.fill();g.restore()}}g.fillStyle='#ffd23f';g.beginPath();g.arc(0,0,.1,0,TAU);g.fill()}
  g.restore()}
function drawMote(q,fade){const p=w.p,sr=q.r*cam.z,al=Math.min(1,q.age*1.2+(q.k==='c'?.6:0))*fade,x=q.x,y=q.y,r=q.r;g.globalAlpha=al;
  if(q.k==='frog'){drawFrog(q,al,sr);return}
  const food=w.state==='won'||(p.r||w.seen||R0)*lvl(w).edge>q.r,ra=q.r/(p.r||w.seen||R0);
  if(sr<3.2){g.fillStyle=food?'#d2fff0':'#ff8068';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();return}
  const close=!food&&ra<1.18,body=food?'#c4fbe8':close?'#ffa36b':'#f4553f',rim=food?'#effffa':'#ffd9c9';
  blob(x,y,r,sr,q.ph+now*(food?.2:.5),food?.008:close?.03:.05,food?3:Math.min(22,10+(r/7|0)));
  g.fillStyle=body;g.globalAlpha=al*(food?.62:.8);g.fill();g.globalAlpha=al;g.strokeStyle=rim;g.lineWidth=Math.max(1.4/cam.z,r*.05);g.stroke();
  // shade and shine, light from upper left
  g.globalAlpha=al*.2;g.fillStyle=food?'#0b6b66':'#6e0f18';g.beginPath();g.arc(x,y,r*.93,-.5,2.1);g.arc(x-r*.24,y-r*.24,r*.86,1.95,-.35,true);g.fill();
  g.globalAlpha=al*.75;g.fillStyle='#fff';g.beginPath();g.ellipse(x-r*.42,y-r*.48,r*.2,r*.11,-.75,0,TAU);g.fill();g.globalAlpha=al;
  if(sr>8){if(q.elder)eyes(x,y,r,Math.PI/2,'#4b0c14',true);
    else if(q.k==='hunter')eyes(x,y,r,Math.atan2(p.y-q.y,p.x-q.x),'#3b0710',!q.on&&!food,true);
    else if(q.k==='shy')eyes(x,y,r,Math.atan2(q.vy,q.vx),'#114a4e',!!q.rest);
    else if(!q.lan){g.globalAlpha=al*.4;g.fillStyle=food?'#2b9d8f':'#8f1626';g.beginPath();g.arc(x+Math.cos(q.ph)*r*.2,y+Math.sin(q.ph)*r*.2,r*.24,0,TAU);g.fill();g.globalAlpha=al}}
  if(q.lan){star(x,y,Math.max(r*.5,7/cam.z),now*.3+q.ph);g.fillStyle='#ffd23f';g.fill();g.strokeStyle='#5a3d00';g.lineWidth=Math.max(1.2/cam.z,r*.03);g.stroke()}
}
const crowned=()=>{const m=biggest(w);return w.m.find(q=>q.r===m&&q.k!=='frog')};
/* The largest one wears a crown. Always large enough to see, also on a small one far out. */
function crown(q){const s=Math.max(q.r*.42,9/cam.z);g.globalAlpha=1;g.beginPath();for(const[x,y]of CROWN)g.lineTo(q.x+x*s,q.y-q.r*.93+y*s);g.closePath();g.fillStyle='#ffd23f';g.fill();g.lineJoin='round';g.strokeStyle='#5a3d00';g.lineWidth=Math.max(1.6/cam.z,s*.12);g.stroke()}
/* The sleeper breathes a z or two. */
function zzz(q,r){g.strokeStyle='#f3fbf6';g.lineCap=g.lineJoin='round';for(const i of[0,1]){const u=calm?.4+i*.25:(now*.22+i*.5)%1,s=r*(.13+u*.1),x=q.x+r*(.72+u*.42),y=q.y-r*(.78+u*.55);g.globalAlpha=Math.min(1,u*5,(1-u)*2.5)*.9;g.lineWidth=s*.34;g.beginPath();g.moveTo(x-s,y-s);g.lineTo(x+s,y-s);g.lineTo(x-s,y+s);g.lineTo(x+s,y+s);g.stroke()}g.globalAlpha=1}
function drawPlayer(){const p=w.p;if(!p.r)return;const v=Math.hypot(p.vx,p.vy),a=Math.atan2(p.vy,p.vx),sq=Math.min(.07,v/1500),hurt=w.hurt>.3&&(calm||Math.sin(now*30)>0),r=p.r;
  g.globalAlpha=.16;g.fillStyle='#fff3b0';g.beginPath();g.arc(p.x,p.y,r*1.32+Math.sin(now*1.6)*r*.04,0,TAU);g.fill();g.globalAlpha=1;
  blob(p.x,p.y,r,r*cam.z,now,.01,4,sq,a);g.fillStyle=hurt?'#ff9d6b':'#ffd23f';g.fill();g.strokeStyle='#fff6cf';g.lineWidth=Math.max(1.8/cam.z,r*.07);g.stroke();
  g.globalAlpha=.28;g.fillStyle='#c26a00';g.beginPath();g.arc(p.x,p.y,r*.93,-.5,2.1);g.arc(p.x-r*.24,p.y-r*.24,r*.86,1.95,-.35,true);g.fill();
  g.globalAlpha=.9;g.fillStyle='#fff';g.beginPath();g.ellipse(p.x-r*.42,p.y-r*.52,r*.2,r*.11,-.75,0,TAU);g.fill();g.globalAlpha=1;
  let ea=v>6?a:Math.PI/2;const blink=now%4.7<.14||w.state==='won'||w.state==='starved';eyes(p.x,p.y,r,ea,'#4a2f00',blink)}
/* Points to what the goal is about when it is out of sight: a star, the sleeper, or whoever wears the crown */
function arrow(q,king){const[z,cx,cy]=[cam.z,W/2+off(),H/2],x=(q.x-cam.x)*z+cx,y=(q.y-cam.y)*z+cy,m=34;if(x>-q.r*z&&x<W+q.r*z&&y>-q.r*z&&y<H+q.r*z)return;
  const a=Math.atan2(y-cy,x-cx),k=Math.min((W/2-(hudBoxes[0]?.left??16)-18)/Math.abs(Math.cos(a)||1e-6),(H/2-m)/Math.abs(Math.sin(a)||1e-6)),X=cx+Math.cos(a)*k;let Y=cy+Math.sin(a)*k;
  if(hudBoxes[0])Y=Math.max(Y,hudBoxes[0].top+20); // below the Dynamic Island
  for(const b of hudBoxes)if(X>b.left-24&&X<b.right+24&&Y>b.top-24&&Y<b.bottom+24)Y=b.top<H/2?b.bottom+24:b.top-24;
  g.save();g.translate(X,Y);g.fillStyle=eats(w,q)?'#c4fbe8':'#ff7059';g.beginPath();g.arc(0,0,13,0,TAU);g.fill();if(q.elder)eyes(0,0,13,Math.PI/2,'#4b0c14',true);else{if(king){g.beginPath();for(const[x,y]of CROWN)g.lineTo(x*7,4.5+y*8);g.closePath()}else star(0,0,8,-Math.PI/2);g.fillStyle='#4a3300';g.fill()}g.rotate(a);g.fillStyle=eats(w,q)?'#c4fbe8':'#ff7059';g.beginPath();g.moveTo(21,0);g.lineTo(13,-6);g.lineTo(13,6);g.fill();g.restore()}
function draw(rt){const pl=PAL[w.pal],k=colNow?Math.min(1,rt*.8):1;colNow=pl.map((c,i)=>colNow?mix(colNow[i],c,k):mix(c,c,0));const[ci,co,cs,cp,cb,cl]=colNow,z=cam.z,ox=W/2+off(),oy=H/2;
  g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.fillStyle=rgb(cb);g.fillRect(0,0,W,H);
  g.setTransform(D*z,0,0,D*z,D*(ox-cam.x*z),D*(oy-cam.y*z));
  const vx0=cam.x-ox/z,vy0=cam.y-oy/z,vx1=vx0+W/z,vy1=vy0+H/z,vis=(x,y,r)=>x+r>vx0&&x-r<vx1&&y+r>vy0&&y-r<vy1;
  // the bank behind the water: grass, a strip of sand, stones
  const B=w.R,at=(o,f)=>{const x=Math.cos(o.a)*o.d*B,y=Math.sin(o.a)*o.d*B;if(vis(x,y,o.s*B*2))f(x,y,o.s*B)};
  for(const o of bank.patches)at(o,(x,y,z)=>{g.globalAlpha=.16;g.fillStyle=o.c?rgb(cl):'#ffffff';if(!o.c)g.globalAlpha=w.night?.02:.07;g.beginPath();g.ellipse(x,y,z,z*.6,o.t,0,TAU);g.fill()});
  g.globalAlpha=.55;g.strokeStyle=rgb(cl);g.lineCap='round';g.lineWidth=B*.0028;g.beginPath();for(const o of bank.blades)at(o,(x,y,z)=>{for(const k of[-.45,0,.45]){g.moveTo(x+k*z*.5,y);g.lineTo(x+z*(k+o.t*.5),y-z*(1-Math.abs(k)*.5))}});g.stroke();g.globalAlpha=1;
  for(const o of bank.flowers)at(o,(x,y,z)=>{g.globalAlpha=w.night?.3:.9;g.fillStyle=o.c;g.beginPath();for(let i=0;i<5;i++){const a=i*TAU/5+o.a;g.moveTo(x,y);g.arc(x+Math.cos(a)*z*.8,y+Math.sin(a)*z*.8,z*.62,0,TAU)}g.fill();g.fillStyle='#d98e1f';g.beginPath();g.arc(x,y,z*.5,0,TAU);g.fill()});g.globalAlpha=1;
  g.fillStyle=rgb(cs);g.beginPath();for(let i=0;i<=180;i++){const a=i/180*TAU,q=B*(1.044+.011*Math.sin(a*5+1)+.007*Math.sin(a*13)+.004*Math.sin(a*29));g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();
  for(const o of bank.stones)at(o,(x,y,z)=>{const tn=o.a+Math.PI/2+o.t;g.fillStyle='rgba(20,20,10,.2)';g.beginPath();g.ellipse(x+z*.14,y+z*.2,z*1.03,z*o.q,tn,0,TAU);g.fill();
    g.fillStyle=rgb(mix(mix(cp,cs,o.c*.75),o.c>.8?'#b9826a':'#7d8078',.22));g.beginPath();g.ellipse(x,y,z,z*o.q,tn,0,TAU);g.fill();g.fillStyle=`rgba(255,255,255,${w.night?.07:.2})`;g.beginPath();g.ellipse(x-z*.25,y-z*.28,z*.45,z*.26,-.6,0,TAU);g.fill()});
  const gr=g.createRadialGradient(-w.R*.25,-w.R*.3,w.R*.1,0,0,w.R);gr.addColorStop(0,rgb(ci));gr.addColorStop(1,rgb(co));g.fillStyle=gr;g.beginPath();g.arc(0,0,w.R,0,TAU);g.fill();
  g.save();g.clip();const tm=calm?0:now;for(const[sc,sx,al]of[[2.3,5,.1],[3.7,-4,.085]]){pat.setTransform(new DOMMatrix([sc,0,0,sc,tm*sx,tm*sx*.6]));g.globalAlpha=w.night?al*.4:al;g.fillStyle=pat;g.fillRect(vx0,vy0,vx1-vx0,vy1-vy0)}g.restore();
  // shallows, a thin line of foam, and reeds leaning a little over the water
  for(const[k,o]of[[.05,.05],[.022,.08],[.004,.4]]){g.globalAlpha=w.night?o*.5:o;g.strokeStyle='#ffffff';g.lineWidth=B*k;g.beginPath();g.arc(0,0,B*(1-k/2),0,TAU);g.stroke()}
  g.globalAlpha=1;for(const t of bank.reeds){const c=Math.cos(t.a),n=Math.sin(t.a);if(!vis(c*B*1.03,n*B*1.03,B*.12))continue;const sw=calm?0:Math.sin(now*.7+t.ph)*.07;
    for(const b of t.b){const bx=c*B*1.03-n*b.o*B,by=n*B*1.03+c*b.o*B,an=t.a+Math.PI/2*(b.n>0?1:-1)*(.35+Math.abs(b.n)*.75)+sw+(b.c-.5)*.5,l=b.l*B,mx=bx+Math.cos(t.a+b.n*.5)*l*.45,my=by+Math.sin(t.a+b.n*.5)*l*.45,ex=bx+Math.cos(an)*l,ey=by+Math.sin(an)*l;
      g.strokeStyle=rgb(mix(cl,b.c>.5?'#ffffff':'#0d2a18',b.c>.5?(w.night?.04:.14):.18));g.lineWidth=B*(b.cat?.0032:.0052);g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(mx,my,ex,ey);g.stroke();
      if(b.cat){const u=Math.atan2(ey-my,ex-mx);g.strokeStyle=w.night?'#3a2f2c':'#7a4f33';g.lineWidth=B*.011;g.beginPath();g.moveTo(ex-Math.cos(u)*B*.022,ey-Math.sin(u)*B*.022);g.lineTo(ex,ey);g.stroke()}}}
  // specks show which way the water runs
  g.strokeStyle='#eafffb';g.lineCap='round';for(const s of specks){const x=s.x*w.R,y=s.y*w.R;if(!vis(x,y,20)||s.x*s.x+s.y*s.y>.95)continue;flow(w,x,y,F);const h=Math.hypot(F[0],F[1]);g.globalAlpha=Math.sin(s.l*Math.PI)*(h>2?.42:.22);g.lineWidth=1.7/z;g.beginPath();g.moveTo(x,y);g.lineTo(x-F[0]*.5-.1,y-F[1]*.5);g.stroke()}
  g.globalAlpha=1;for(const s of w.stones)if(vis(s.x,s.y,s.r*1.2)){g.globalAlpha=.25;g.fillStyle='#001018';g.beginPath();g.ellipse(s.x+s.r*.12,s.y+s.r*.16,s.r*1.02,s.r,0,0,TAU);g.fill();g.globalAlpha=1;g.fillStyle=rgb(mix(cp,'#3a3a40',.25));g.beginPath();g.arc(s.x,s.y,s.r,0,TAU);g.fill();g.fillStyle=rgb(mix(cs,'#ffffff',.05));g.beginPath();g.arc(s.x-s.r*.1,s.y-s.r*.12,s.r*.8,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.ellipse(s.x-s.r*.32,s.y-s.r*.38,s.r*.36,s.r*.2,-.7,0,TAU);g.fill()}
  const p=w.p,lit=130+p.r*6,dim=[.42,.36,.28,.22,.17][w.d]||.4;
  const glow=(q,lo)=>w.night?Math.max(lo,Math.min(1,1.6-(Math.hypot(q.x-p.x,q.y-p.y)-q.r)/lit)):1;
  for(const o of w.pads)if(vis(o.x,o.y,o.r*1.2))drawPad(o,glow(o,.3));
  for(const q of w.m)if(q.k!=='frog'&&vis(q.x,q.y,q.r*1.2))drawMote(q,glow(q,q.lan||q.elder?.6:dim));
  g.globalAlpha=1;
  if(w.night){const n=g.createRadialGradient(p.x,p.y,p.r,p.x,p.y,lit);n.addColorStop(0,'rgba(255,226,140,.2)');n.addColorStop(1,'rgba(255,226,140,0)');g.fillStyle=n;g.beginPath();g.arc(p.x,p.y,lit,0,TAU);g.fill()}
  if(mode!=='menu'&&w.state==='play'){
    // where you will drift: a few seconds ahead
    let x=p.x,y=p.y,a=p.vx,b=p.vy;const kk=w.vort.length?.24:.03,h=.1;g.fillStyle='#fff6cf';for(let i=1;i<=34;i++){flow(w,x,y,F);a+=(F[0]-a)*kk*h;b+=(F[1]-b)*kk*h;x+=a*h;y+=b*h;if(Math.hypot(x,y)>w.R-p.r)break;if(i%3===0&&Math.hypot(x-p.x,y-p.y)>p.r*1.25){g.globalAlpha=.7*(1-i/36);g.beginPath();g.arc(x,y,2.3/z,0,TAU);g.fill()}}
    if(mouse.seen&&mode==='play'&&(!touch||down)){const[mx,my]=toWorld(mouse.x,mouse.y),t=Math.atan2(my-p.y,mx-p.x)+(st.steer?Math.PI:0),R=p.r*1.3+6/z;g.globalAlpha=.95;g.save();g.translate(p.x+Math.cos(t)*R,p.y+Math.sin(t)*R);g.rotate(t);g.scale(1/z,1/z);g.beginPath();g.moveTo(9,0);g.lineTo(-3,-6);g.lineTo(-3,6);g.closePath();g.fill();g.restore()}
    if(w.goal==='size'){g.globalAlpha=.75;g.strokeStyle='#fff6cf';g.lineWidth=2/z;g.setLineDash([3/z,7/z]);g.beginPath();g.arc(p.x,p.y,w.target,0,TAU);g.stroke();g.setLineDash([])}
    if(w.goal==='grow'){const q=crowned();if(q)crown(q)}}
  for(const q of w.m)if(q.elder&&w.state==='play'&&vis(q.x,q.y,q.r*2.5))zzz(q,q.r);
  g.globalAlpha=1;drawPlayer();
  for(const q of w.m)if(q.k==='frog'&&vis(q.x,q.y,q.r*4))drawMote(q,glow(q,dim)); // frogs last: they leap over everything
  g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;if(mode==='play'){for(const q of w.m)if(q.lan||q.elder)arrow(q);if(w.goal==='grow'){const q=crowned();if(q)arrow(q,1)}}
  if(w.hurt>0&&mode==='play'){const v=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.7);v.addColorStop(0,'rgba(244,85,63,0)');v.addColorStop(1,`rgba(244,85,63,${.32*Math.min(1,w.hurt)})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
  if(slow&&mode==='play'){g.strokeStyle='rgba(196,251,232,.55)';g.lineWidth=6;g.strokeRect(3,3,W-6,H-6)}
}

/* ---- main loop ---- */
let prev=0,botT=0,hudT=0,warned=0;
function advance(rt){
  now+=rt;let s=mode==='pause'?0:mode==='menu'?1:mode==='end'?.35:!started?.06:slow?Math.min(.22,speed):speed;
  let left=rt*s;while(left>1e-6){const dt=Math.min(left,1/60);left-=dt;step(w,dt);
    if(mode==='menu'){if((botT-=dt)<0){botT=.22;const b=bot(w,.6);if(b)puff(w,b[0],b[1])}}
    if(mode==='play'){if(down&&(puffT-=dt)<0)doPuff();if(started&&w.state==='play'&&(snapT-=dt)<0){snapT=1;w.ev.length&&sounds();snaps.push(structuredClone(w));if(snaps.length>14)snaps.shift()}if(w.state!=='play')break}}
  sounds();if(mode!=='menu')pads(rt);
  if(mode==='play'&&w.state!=='play'){slow=false;if(!endT)endT=1.1;if((endT-=rt)<=.02)finish()}
  if(sayT>0&&(sayT-=rt)<=0)$('say').classList.remove('on');
  if(mode==='play'&&w.stuck&&!warned){warned=1;say('There may not be enough food left to win. '+(w.rew?(touch?'You can rewind, or restart from Pause.':'Z rewinds, R restarts.'):touch?'You can restart from Pause.':'R restarts the pond.'),5)}if(!w.stuck)warned=0;
  for(const q of specks){flow(w,q.x*w.R,q.y*w.R,F);q.x+=F[0]*rt*s/w.R;q.y+=F[1]*rt*s/w.R;if((q.l+=rt*.13)>1){q.l=0;const a=Math.random()*TAU,d=Math.sqrt(Math.random());q.x=Math.cos(a)*d;q.y=Math.sin(a)*d}}
  // camera eases toward you, and drifts to the pond's centre when zoomed right out
  const z=zoomFor(),e=1-Math.exp(-rt*2.2),half=Math.min(W,H)/2/z,c=Math.max(0,Math.min(1,(half/w.R-.55)/.45));cam.z+=(z-cam.z)*(1-Math.exp(-rt*(cam.z>z*1.5||cam.z<z*.6?1.1:2.2)));
  if(w.p.r){cam.x+=(w.p.x*(1-c)-cam.x)*e*1.6;cam.y+=(w.p.y*(1-c)-cam.y)*e*1.6}
  if((hudT-=rt)<0&&mode==='play'&&!w.drift){hudT=.12;const o=progress(w);$('bi').style.width=Math.min(100,o.f*100)+'%';if(w.goal==='lanterns')showStars();if(w.goal==='elder')$('gt').textContent=o.f>=1?'Now absorb the sleeper':title(w)}
}
function frame(t){const rt=Math.min(.05,(t-prev)/1000||0);prev=t;advance(rt);draw(rt);requestAnimationFrame(frame)}

/* A fixed moment to look at, for App Store screenshots and tests: the autoplayer plays a known pond for a while. */
const SCENES={goal:[1,5,'still',0],play:[1,2024,'stones',9],night:[2,77,'night',14],frogs:[3,4,'current',10],giants:[1,9,'giants',12]};
function scene(n){const c=SCENES[n];if(n==='drift'){const q=makeDrift(12);run(q,16);begin(q)}else if(c){const q=makePond(c[0],c[1],c[2]);run(q,c[3]);begin(q)}else{if(n==='about')about();return}
  if(n!=='goal'){intro=false;show()}
  cam.z=zoomFor();$('say').classList.remove('on');sayT=0;advance(0)}
function run(q,secs){let b=0;for(let t=0;t<secs&&q.state==='play';t+=1/60){step(q,1/60);if((b-=1/60)<0){b=.22;const v=bot(q);if(v)puff(q,...v)}}q.ev.length=0}

export function start(){menu();scene(window.__LULL_SCENE__);requestAnimationFrame(t=>{frame(t);ready()})}
/* For the iOS app (pause) and the tests. */
window.lull={get w(){return w},set w(v){w=v},get mode(){return mode},get state(){return{userZoom,slow,down,touch,speed,started,st,W,H,hudBoxes}},pause(){if(mode==='play')pause()},begin,makePond,makeDrift,advance,draw,get cam(){return cam},scene,clean};
