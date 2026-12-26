// Keep the detailed walk on its own canvas, with one render request in flight.
self.window=self;
const notify=data=>postMessage(data);
const fail=e=>notify({kind:'error',error:String(e)+'\n'+(e?.stack||'')});
self.onunhandledrejection=event=>fail(event.reason);
// A second GL context still shares the same GPU. A worker alone does not
// protect the drawing from a burst of cold pipeline creation or uploads.
let blockUntil=0;
const allowGPU=async()=>{
  // Cached pipelines have already been built by the driver. Stagger these
  // small submissions instead of waiting for the whole pan to finish.
  const t=self.__bootT;
  if(t?.litWarm && t.litWarm-t.shaders<4800){
    await new Promise(resolve=>setTimeout(resolve,performance.now()<blockUntil?37:0));
    return;
  }
  do{
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,blockUntil-performance.now())));
  }while(performance.now()<blockUntil);
};
self.onmessage=({data})=>{
  try{
    if(data.kind==='boot'){
      self.SerraWalk={notify,fail,allowGPU,canvas:data.canvas,size:data.size,beds:data.beds};
      importScripts('vendor/three.r160.min.js','opening/lens.js','shared/survey.js','shared/moss-pile.js','shared/window-light.js','shared/depth-first.js','shared/in-frame.js','shared/sway.js','shared/grains.js','shared/sight.js','shared/drape.js','shared/rock.js','shared/room-craft.js','shared/entry-plan.js','shared/guest-plan.js','arrival-light.js','arrival-materials.js','arrival-garden.js','arrival.js','foyer-niwa.js','foyer-joinery.js','foyer-relief.js','foyer.js','living-finish.js','living.js','guest-writing.js','guest-curtains.js','guest-reeds.js','guest-pine.js','guest-dresser.js','guest-finish.js','guest-wing.js','shared/basin-plan.js','shared-bath.js','shared/media-plan.js','cinema-finish.js','cinema.js','shared/kitchen-plan.js','kitchen-finish.js','kitchen.js','shared/dining-plan.js','dining-finish.js','dining.js','shared/wine-plan.js','vault-finish.js','vault.js','shared/suite-plan.js','suite-finish.js','suite.js','shared/court.js','shared/dry-plan.js','garden-stock.js','court-koi.js','court-water.js','stone-crossing.js','dry-stream.js','forecourt.js','horizon.js','shared/office-plan.js','interior.js','office.js','office-finish.js','shared/gallery-plan.js','gallery.js','shared/dressing-plan.js','tailoring.js','dressing.js','shared/onsen-plan.js','onsen.js','shared/spring-plan.js','spring-water.js','spring.js','shared/ridge-plan.js','ridge.js');
      importScripts('shared/route.js','shared/fx-core.js',
        'shared/fx-post.js','shared/fx-paint.js','shared/fx-experience.js','staging.js','light-options.js',
        'facade-options.js','code-sky.js','code-materials.js','house-looks.js','scene.js');
    }else if(data.kind==='moving'){
      blockUntil=performance.now()+340;
    }else if(data.kind==='frame'){
      if(data.size)SerraWalk.resize(data.size);
      SerraWalk.render(data);
      notify({kind:'drawn',s:data.s,id:data.id});
    }
  }catch(e){fail(e)}
};
