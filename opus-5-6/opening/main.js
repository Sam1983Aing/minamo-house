import { makeOpening } from './model.js';
import { printPlan } from './print.js';

const query=new URLSearchParams(location.search);
const {K,KEY,TRACK,RETURN,mapScroll,sampleKeys}=SerraRoute;
// WebKit's GPU process accounts for both canvases during the handoff.
// Keep the same tour, with a smaller allocation on that path and on phones.
const webkit=/AppleWebKit/.test(navigator.userAgent)&&!/(Chrome|Chromium|Edg|OPR)\//.test(navigator.userAgent);
const compact=query.has('compact')?query.get('compact')==='1':webkit||matchMedia('(pointer:coarse)').matches;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const windEnabled=query.get('wind')!=='0';
const stamps=window.__bootT={begin:performance.now()};
const sheet=document.getElementById('drawing'),track=document.getElementById('track');
let tour=document.getElementById('gl');
const message=document.getElementById('status');
function show(text){
  message.textContent=text;message.hidden=!text;
  if(!text)return;
  const retry=document.createElement('button');
  retry.type='button';retry.textContent='Retry 3D';
  retry.addEventListener('click',()=>{
    const target=new URL(location.href);
    if(target.searchParams.get('compact')==='1')location.reload();
    else {target.searchParams.set('compact','1');location.replace(target)}
  });
  message.append(' ',retry);
}
// Keep the same generated sheet readable even if Safari declines a
// context. Do not trigger a reload loop under memory pressure.
function paperFallback(text){
  failed=true;ready=false;busy=0;worker?.terminate();worker=null;
  if(queued){cancelAnimationFrame(queued);queued=0}
  track.style.height='100vh';
  sheet.hidden=tour.hidden=true;
  if(!document.getElementById('still')){
    try{
      const plan=printPlan(24,innerWidth/innerHeight<.652);
      const paper=plan.canvas;
      paper.id='still';paper.setAttribute('aria-label','Minamo House ground floor plan');
      const g=paper.getContext('2d');
      g.setTransform(1,0,0,1,0,0);g.drawImage(plan.notes,0,0);
      track.append(paper);
    }catch(e){console.error('Static plan unavailable',e)}
  }
  show(text)
}
const sceneStop=245.6,blendStart=SerraLens.landing,blendEnd=245.6;
const onLanding=at=>at>=blendStart&&at<=blendEnd;
const ptr={x:0,y:0,sx:0,sy:0};
let opening,worker,local,ready=false,building=false,failed=false;
let sentSize,view,dirty=true,s=0,velocity=0,lastTime=0,queued=0,seq=0,busy=0,previousS=-1,walkS=-1;
let waitFor=null,hits=[],lastIntent=-1e4,anchor,shown=-1,fadeAt=-Infinity;
const LAYERS=72;          // 32 for the edges, 48 for soft light and floors, and a few for the lens to come to rest
let scanning=false,lastBlend=-1,displayedSize,requested=0,settleUntil=0,layers=0,parked=false;
let windTime=0,windAt=0,wind=null,sentWind=null,walkWind=null,shownWind=null;
function updateWind(now,dt,moving){
  // The front planting has cleared the gold line by 214 vh. Settle it
  // again before the return scan uses the rigid depth and paper passes.
  const ease=SerraLens.ease,pool=K[KEY.pool].h0;
  const strength=!windEnabled||motion.matches?0:
    s<321?ease(s,214,220)*(1-ease(s,300,321)):
    ease(s,pool-40,pool)*(1-ease(s,RETURN.start,RETURN.scan));
  if(!strength){wind=null;return}
  windTime+=dt;
  // At rest, limit wind-only redraws to 30 Hz. Never pace the scroll.
  if(!wind||moving||now-windAt>=32){
    windAt=now;wind={time:windTime,strength};
  }
}
function seek(units){
  scrollTo(0,units*view.h/100);
  // Browsers quantise the native offset. Remember an exact scrub stop only
  // while the page is still at the corresponding device pixel.
  anchor={pixel:scrollY,units};requested=units;
}
function destination(){
  if(anchor && scrollY!==anchor.pixel)anchor=null;
  const to=anchor ? anchor.units : 100*scrollY/view.h;
  return Math.max(0,Math.min(ready?TRACK-100:sceneStop,to));
}
function requestPriority(now){
  // Keep early visits and the reverse move responsive, even on a cold GPU.
  // The moment the visitor arrives at the door, finish the walk unconditionally.
  if(worker&&!ready&&s<sceneStop-2&&now-lastIntent>96){
    lastIntent=now;worker.postMessage({kind:'moving'});
  }
}
history.scrollRestoration='manual';
scrollTo(0,0);
function size(){
  return {w:innerWidth,h:innerHeight,dpr:devicePixelRatio,compact,low:compact||matchMedia('(max-width:760px),(pointer:coarse)').matches,reduced:motion.matches}
}
function trackSize(){
  const range=ready?TRACK:sceneStop+100;
  track.style.height=Math.ceil(range*view.h/100)+'px';
}
function resize(){
  if(failed||!opening)return;
  const v=size();
  if(v.w===view?.w&&v.h===view.h&&v.dpr===view.dpr&&v.reduced===view.reduced)return;
  // On rotation the browser can clamp scrollY against the previous
  // track height before delivering resize. Reuse the last requested pose.
  const at=requested;
  view=v;trackSize();
  if(!parked)opening.resize(view.w,view.h,view.dpr);
  seek(at);
  dirty=true;schedule()
}
function jump(units){
  const k=K[KEY[units]];
  if(k)units=.5*(k.h0+k.h1);
  if(!Number.isFinite(units))return;
  waitFor=!ready&&units>sceneStop?units:null;
  s=Math.max(0,Math.min(units,ready?TRACK-100:sceneStop));
  velocity=0;dirty=true;
  seek(s);schedule()
}
const rig=window.__rig={
  K,KEY,mapScroll,sampleKeys,jump,
  get sD(){return s},get ctx(){return local?.ctx&&s>=blendEnd&&s<RETURN.clear?local.ctx:opening},
  get camera(){return this.ctx.camera},get P(){return local?.ctx?.P},
  get world(){return ready?local?.ctx?.world||opening:null},
  get opening(){return opening},get ready(){return ready},get worker(){return !!worker},
  get presented(){return lastBlend===1?walkS:shown},
  get shown(){return shown},get blend(){return lastBlend},get walkS(){return walkS},get layers(){return layers},get stats(){return stamps}
};
window.__checkPath=()=>hits;
function schedule(){
  if(!queued&&!failed&&!document.hidden)queued=requestAnimationFrame(tick);
}
// The island's still view is clear of the live fire and the court.
const staticRoom=at=>at>=282&&at<=646||at>=1116&&at<=1151||at>=1228&&at<=1366||at>=1424&&at<=1554||at>=1611&&at<=1666||at>=1736&&at<=1782||at>=2696&&at<=2772||at>=2217&&at<=2243||at>=2474&&at<=2574||at>=2876&&at<=2942;
function tick(now){
  queued=0;
  if(document.hidden||failed)return;
  const dt=lastTime?Math.min(.05,Math.max(.001,(now-lastTime)*.001)):1/60;
  lastTime=now;
  requested=destination();
  const gate=motion.matches || fadeAt===-Infinity?1:SerraLens.ease(now,fadeAt,fadeAt+490);
  const target=gate===1?requested:Math.min(requested,sceneStop);
  // Critically damped integration in seconds. Preserve the input anchor when
  // the browser rounds a scroll position to an integer CSS pixel.
  const error=s-target;
  if(motion.matches){s=target;velocity=0}
  else if(Math.abs(error)>.002 || Math.abs(velocity)>.012){
    const freq=12-2*SerraLens.ease(s,219,287),decay=Math.exp(-dt*freq),v=velocity+freq*error;
    const next=target+(error+dt*v)*decay;
    // A trackpad fling must still read as an uninterrupted camera move.
    // Slow gently over the turn where the forecourt fills the screen.
    const speed=89-28*SerraLens.ease(s,52,106)+11*SerraLens.ease(s,150,185)+148*SerraLens.ease(s,240,340)
      -147*SerraLens.ease(s,3708,RETURN.start);
    // A slow frame during a quick reversal must not skip a third of the
    // registered ink transition in one step.
    const atDoor=s>blendStart-3 && s<sceneStop+4;
    const limit=atDoor?Math.min(1.05,speed*dt):speed*dt;
    const step=Math.max(-limit,Math.min(limit,next-s));
    velocity=Math.max(-limit/dt,Math.min(limit/dt,(velocity-dt*freq*v)*decay));
    const turnBack=ready&&s>=sceneStop&&walkS>sceneStop&&step<0;
    s=Math.min(ready?TRACK-100:sceneStop,Math.max(turnBack?sceneStop:0,s+step));
  }else{s=target;velocity=0}
  const moved=dirty||s!==previousS;
  if(moved)requestPriority(now);
  const needWalk=ready && s>blendStart-12 && s<RETURN.clear;
  // Let exposure and pointer parallax settle before releasing the GPU.
  if(moved){settleUntil=now+1920;layers=0}
  const playing=needWalk && s>282 && s<K[KEY.front].h0+36 && !motion.matches &&
    (!staticRoom(s) || now<settleUntil);
  // The picture is laid over itself frame by frame until every edge is clean. Wherever the lens stops, also with
  // reduced motion and out on the forecourt, the walk goes on drawing until that is done. Count the finished layers,
  // not the seconds: a busy machine draws fewer in the same time and would stop with half an edge.
  const settling=needWalk && s>=blendEnd && s<=RETURN.scan && (now<settleUntil || layers<LAYERS);
  updateWind(now,dt,playing||moved&&!onLanding(s));
  const walkBreeze=s>blendStart?wind:null;
  const walkAt=Math.max(sceneStop,s);
  const wantWalk=needWalk&&(walkAt!==walkS||sentSize!==view||playing||settling||walkBreeze!==walkWind);
  if(wantWalk && !busy){
    ptr.sx+=(ptr.x-ptr.sx)*(1-Math.exp(-dt*2.5));
    ptr.sy+=(ptr.y-ptr.sy)*(1-Math.exp(-dt*2.5));
    const req={kind:'frame',id:++seq,s:walkAt,dt,ptr,wind:walkBreeze,custom:window.__cam,postData:window.__P,size:view!==sentSize?view:null};
    sentSize=view;sentWind=walkBreeze;
    if(worker){busy=seq;worker.postMessage(req)}
    else{
      if(req.size)local.resize(req.size);
      local.render(req);walkS=walkAt;displayedSize=view;walkWind=sentWind;layers++;
    }
  }
  // At the end of the dolly both cameras rest at precisely the same
  // position. Let the worker pick up the breeze before blending over it.
  const registered=needWalk&&displayedSize===view&&walkS===sceneStop&&!!walkBreeze===!!walkWind;
  const inside=ready&&s>=blendEnd;
  const reverse=lastBlend===1&&s>=blendStart&&!registered;
  // In the return survey the detailed canvas supplies its own alpha.
  // Draw the model at the acknowledged worker pose so a slow frame can't
  // pull the two halves of the building apart. Stop the walk once clear.
  const overlay=needWalk && s>RETURN.start && walkS>RETURN.scan && displayedSize===view;
  const returning=overlay || s>=RETURN.clear || (s>RETURN.scan && lastBlend===0 && walkS<RETURN.start);
  const blend=returning ? (overlay?1-SerraLens.ease(walkS,RETURN.scan,RETURN.clear):0)
    : reverse||inside&&(lastBlend===1||walkS>sceneStop)
    ?1 : registered ? SerraLens.ease(s,blendStart,blendEnd)*gate : 0;
  // Once beyond the handoff, drop the hidden multisample buffers.
  // Restore on the reverse approach while the full walk still covers them.
  if(compact && !parked && blend===1 && s>310 && s<RETURN.start){
    opening.renderer.setSize(1,1,false);
    parked=true;
  }else if(parked && (s<296 || blend<1 || s>=RETURN.start)){
    parked=false;
    opening.resize(view.w,view.h,view.dpr);
  }
  const pageAt=returning?(overlay?walkS:s):Math.min(s,sceneStop);
  // During the dissolve use the worker's acknowledged phase on both
  // canvases, including when reversing over the doorway.
  if(blend<1){
    const pageWind=blend>0?walkWind:wind;
    const samePose=!dirty&&lastBlend!==1&&(shown===pageAt||onLanding(shown)&&onLanding(pageAt));
    if(!samePose || shownWind!==pageWind){
      opening.draw(pageAt,pageWind,samePose);
      if(!stamps.firstDraw)stamps.firstDraw=performance.now();
      shownWind=pageWind;
    }
    shown=pageAt;
  }
  if(blend!==lastBlend || dirty || scanning!==overlay){
    if(scanning!==overlay){
      scanning=overlay;
      tour.style.zIndex=overlay?'1':'';
    }
    sheet.style.opacity=overlay?'1':String(1-blend);
    sheet.style.visibility=blend===1?'hidden':'visible';
    tour.style.visibility=blend===0?'hidden':'visible';
    lastBlend=blend;
  }
  previousS=s;dirty=false;
  if(Math.abs(s-target)>.001 || velocity || playing || settling || wind || needWalk&&(!busy&&walkS!==walkAt || gate<1))schedule();
  else lastTime=0;
}
function onWalk(data){
  if(data.kind==='progress'){rig.stage=data.stage;return}
  if(data.kind==='lost'){
    // Rebuilding the entire tour on the other thread here would put two
    // copies in memory while the GPU is still recovering.
    paperFallback('The browser paused the 3D walkthrough. Close other graphics tabs and try again.');
    return;
  }
  if(data.kind==='error'){fail(data.error);return}
  if(data.kind==='ready'){
    const at=destination();
    hits=data.hits;ready=true;building=false;rig.stage='ready';
    // In the fallback the walk and the opening share the same clock.
    stamps.walkBoot={...data.stamps};
    stamps.walk=performance.now();
    // If a first visit catches the house still building, introduce that
    // render over the registered drawing. No single-frame change at ready.
    if(s>=blendStart && waitFor==null && !motion.matches)fadeAt=stamps.walk;
    rig.walkInfo=data.info;
    walkS=sceneStop;displayedSize=sentSize;
    trackSize();seek(at);
    if(waitFor!=null)jump(waitFor);
    dirty=true;schedule();return
  }
  if(data.kind==='drawn' && data.id===busy){
    busy=0;walkS=data.s;displayedSize=sentSize;walkWind=sentWind;layers++;schedule()
  }
}
async function startLocal(){
  sentSize=view;
  local=window.SerraWalk={size:view,canvas:tour,beds:opening.model.beds,notify:onWalk,fail,allowGPU:()=>Promise.resolve()};
  try{
    for(const name of ['shared/moss-pile','shared/window-light','shared/depth-first','shared/in-frame','shared/sway','shared/grains','shared/sight','shared/drape','shared/room-craft','foyer-niwa','foyer-joinery','foyer-relief','foyer','living-finish','living','guest-writing','guest-curtains','guest-reeds','guest-pine','guest-dresser','guest-finish','guest-wing','shared-bath','cinema-finish','cinema','kitchen-finish','kitchen','dining-finish','dining','vault-finish','vault','suite-finish','suite','garden-stock','court-koi','court-water','stone-crossing','dry-stream','forecourt','horizon','interior','office','office-finish','gallery','tailoring','dressing','onsen','spring-water','spring','ridge','shared/fx-core','shared/fx-post','shared/fx-paint','shared/fx-experience','staging','light-options','facade-options','code-sky','code-materials','house-looks','scene'])
      await import('../'+name+'.js');
  }catch(e){fail(e.stack)}
}
function fail(e){
  if(failed)return;
  if(worker&&!ready){
    console.warn('Offscreen tour unavailable. Using the page renderer.',String(e));
    worker.terminate();worker=null;
    const replacement=tour.cloneNode(false);tour.replaceWith(replacement);tour=replacement;
    startLocal();return
  }
  console.error(e);paperFallback('The walkthrough could not start.');
}
function startWalk(){
  if(ready||building||failed||document.hidden||query.has('proof'))return;
  building=true;
  stamps.walkStart=performance.now();
  if(!tour.transferControlToOffscreen||!window.Worker||query.get('thread')==='main'){startLocal();return}
  try{
    worker=new Worker(new URL('../walk-worker.js'+location.search,import.meta.url));
    worker.onmessage=e=>onWalk(e.data);
    worker.onerror=e=>{e.preventDefault();fail(e.message)};
    const canvas=tour.transferControlToOffscreen();
    sentSize=view;
    worker.postMessage({kind:'boot',canvas,size:view,beds:opening.model.beds},[canvas]);
  }catch(e){fail(e)}
}
addEventListener('resize',resize);
addEventListener('scroll',schedule,{passive:true});
addEventListener('pointermove',e=>{ptr.x=e.clientX*2/view.w-1;ptr.y=e.clientY*2/view.h-1;if(staticRoom(s)&&!motion.matches){settleUntil=performance.now()+1920;schedule()}});
document.addEventListener('visibilitychange',()=>{
  lastTime=0;
  if(document.hidden){if(queued)cancelAnimationFrame(queued);queued=0}
  else{dirty=true;startWalk();schedule()}
});
addEventListener('pagehide',e=>{
  if(!e.persisted){worker?.terminate()}
});
motion.addEventListener('change',resize);
try{
  const context=sheet.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
    ||sheet.getContext('webgl2',{alpha:false,antialias:false});
  if(!context)throw new Error('NO_PLAN_CONTEXT');
  sheet.addEventListener('webglcontextlost',()=>{
    if(!failed)paperFallback('The browser paused the floor plan.');
  });
  opening=makeOpening(sheet,context,compact);
  stamps.renderer=performance.now();resize();stamps.drawnPlan=performance.now();
  if(query.has('at'))jump(Number(query.get('at')));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    stamps.presented=performance.now();startWalk();
    if(window.requestIdleCallback)requestIdleCallback(()=>opening.prepareEntry(),{timeout:430});
    else setTimeout(opening.prepareEntry,32);
  }))
}catch(e){
  console.error(e);
  paperFallback(e.message==='NO_PLAN_CONTEXT'
    ? 'The browser couldn’t start WebGL 2 for the tour.'
    : 'The 3D floor plan could not start.');
}
