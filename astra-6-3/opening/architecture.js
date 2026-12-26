// Physical dimensions are in plan metres. Emit boxes once, with material classes
// for the section and shadows. Their cut is evaluated by the GPU, not by moving
// the bases or scaling the walls. Position order here is east, south, height.
export const WALL=1, FRAME=2, FURN=6, INSET=7,
  LEAF=8, SCREEN=9, PAVER=10, GLASS=11, WOOD=12, ROOF=13, FRONT=14, RACETRACK=15, UNDERLAY=17;

export function architecture(plan) {
  const blocks=[],panes=[],rounds=[];
  function box(x,y,w,h,base,top,kind=WALL,angle=0) {
    if(w<=0||h<=0||top<=base)throw Error('Inverted member '+[x,y,w,h,base,top]);
    (kind===GLASS?panes:kind===RACETRACK?rounds:blocks).push([x-30,(base+top)*.5,y-24,kind,w/2,(top-base)*.5,h/2,angle])
  }
  function span(x,y,X,Y,t,b,h,k) {
    const v=x===X;
    box((x+X)/2,(y+Y)/2,v?t:Math.abs(x-X),v?Math.abs(y-Y):t,b,h,k)
  }
  for(const [x,y,X,Y,t] of plan.walls){
    if(y===26 && Y===26){
      // The taller portion of the front wall is only the entrance bay.
      if(x<15){span(x,y,10.87,Y,t,0,3.93,FRONT);span(10.87,y,X,Y,t,0,5.13,FRONT)}
      else {span(x,y,19.13,Y,t,0,5.13,FRONT);span(19.13,y,X,Y,t,0,3.93,FRONT)}
      continue
    }
    const backGarden=y>=41 && Y>41;
    span(x,y,X,Y,t,0,backGarden?2.35:3.93,WALL);
  }
  for(const {H:[x,y],J:[j,k],P:[u,v],closed} of plan.doors){
    const t=x===SerraEntryPlan.foyer.powder ? .21 : .236;
    if(closed){
      const {x:X,z,width,depth,bottom,top}=closed;
      box(X,z,depth,width,bottom,top,LEAF);
      for(const Z of [z-.481,z+.481])box(4.543,Z,.268,.067,.009,2.465,FRAME);
      box(4.543,z,.268,1.041,2.454,2.512,FRAME);
      span(x,y,j,k,.19,2.512,3.93,WALL);
      continue;
    }
    span(x,y,u,v,.064,.004,2.93,LEAF);
    span(x,y,j,k,t,2.96,3.93,WALL);
    for(const [i,q] of [[x,y],[j,k]])box(i,q,x===j?t:.046,x===j?.046:t,.002,2.96,FRAME);
  }
  for(const [x,y,len,angle,count] of plan.windows){
    const v=!!angle, X=x+(v?0:len),Y=y+(v?len:0);
    span(x,y,X,Y,.019,0,3.59,GLASS);
    if(x===25.073)span(x,y,X,Y,.079,2.804,2.86,FRAME);
    for(let i=0;i<=count;i++){
      const f=i/count;
      box(x+f*(X-x),y+f*(Y-y),v?.168:.068,v?.068:.168,0,3.61,FRAME);
    }
    span(x,y,X,Y,.13,0,.052,FRAME);span(x,y,X,Y,.13,3.5,3.61,FRAME);
    span(x,y,X,Y,.26,3.61,3.93,WALL)
  }
  for(const [a,b] of [[1.07,4.24],[4.715,7.885]]){
    // Open both ways, as in the forecourt. The plan retains the sill mark.
    span(a,32,b,32,.4,2.62,3.93,WALL)
  }
  const wet=SerraBasinPlan.passage;
  for(const z of [wet.start+wet.lining+wet.stack/2,wet.end-wet.lining-wet.stack/2])
    box(wet.x,z,.076,wet.stack,.038,wet.head-.034,SCREEN);
  span(wet.x,wet.start,wet.x,wet.end,wet.thickness,wet.head,3.93,WALL);
  for(const [x,y,X,Y] of [[22.95,8,24.7,8],[55.63,41,57.37,41],[11,8,19,8],[12,17,18,17],[41.4,8,43.6,8],[41.4,32,43.6,32],[55,35,57,35],[51,32.6,51,34.4],[39.45,8,40.7,8]])
    span(x,y,X,Y,.26,3.57,3.93,WALL);
  span(41.4,31.965,43.6,31.965,.056,.012,2.99,SCREEN);
  // The cut still reads continuously along the foyer when the camera reaches
  // the underside of the eaves. No top slab ever crosses the camera.
  span(SerraEntryPlan.west,26,SerraEntryPlan.east,26,.4,4.2,5.13,FRONT);
  box(15,21.5,12,9,4.8,5.13,ROOF);
  // Top surfaces sample the same measured marks as the sheet. A cushion,
  // table or island keeps its pattern as parallax begins to separate it.
  for(const {name,x,y,w,h,turn} of plan.obstacles){
    if(/Maple|planter/.test(name))continue;
    const a=turn*Math.PI/180;
    const block=(u,v,W,H,z,Z,k=FURN)=>box(x+Math.cos(a)*u-Math.sin(a)*v,y+Math.sin(a)*u+Math.cos(a)*v,W,H,z,Z,k,a);
    // Remove the printed footprint from the floor as floating pieces
    // lift. These patches share the existing batch and follow its rotation.
    if(/chair|ottoman|recliner|stool|visitor|bench|desk|table|slab|shelf|seat|basin|vanity|WC|Screen|AV cabinet|Floor light/i.test(name)){
      block(0,0,w+.043,h+.043,0,.005,UNDERLAY);
    }
    if(name==='Floor light'){
      block(0,0,.13,.13,0,.054,RACETRACK);
      block(0,0,.034,.034,.054,1.172,INSET);
      block(0,0,w,h,1.172,1.623,RACETRACK);
    }else if(name==='Ridge bed'){
      block(0,0,w,h,.058,.253,WOOD);
      block(0,0,w-.096,h-.105,.253,.672);
      for(const t of [-1,1])block(-.83,t*.632,.519,1.163,.671,.921);
      block(.326,0,.785,h-.072,.673,.719,INSET);
    }else if(name==='Ridge head')block(0,0,w,h,.21,1.219,INSET);
    else if(name==='Ridge shelf')block(0,0,w,h,.15,.364,WOOD);
    else if(name==='Ridge media'){
      const [sx,sz,yc,sw,sh]=SerraRidgePlan.screen;
      for(const s of [-1,1])block(0,s*1.118,.21,.403,.012,.251,WOOD);
      block(0,0,w,h,.251,.437);
      block(sx-x-.0355,sz-y,.071,sw,yc-sh/2,yc+sh/2,WOOD);
    }
    else if(name==='Ridge bench')block(0,0,w,h,.278,.447);
    else if(name==='Ridge chair'){block(0,0,w,h,.286,.387,WOOD);block(0,h/2-.034,w,.055,.361,.736,INSET)}
    else if(name==='Spring seat'){block(0,0,w,h,.237,.452);block(0,-.38,w,.12,.381,.827,WOOD)}
    else if(name==='Garden daybed')block(0,0,w,h,.091,.429,WOOD);
    else if(name==='Garden bench')block(0,0,w,h,.309,.457,WOOD);
    else if(name==='Stone tea table')block(0,0,w,h,.024,.366,RACETRACK);
    else if(name==='Hinoki tub')block(0,0,w,h,.054,.682,WOOD);
    else if(name==='Twin washstand'){
      block(0,0,w-.032,h-.038,.236,.691,WOOD);
      block(0,0,w,h,.691,SerraBasinPlan.rim);
      for(const cx of SerraBasinPlan.bowls) block(cx-x,-.183,.042,.144,.848,1.01,INSET);
    }
    else if(name==='Guest linen'){block(0,0,w,h,1.21,1.26,WOOD);block(0,0,.47,.17,1.26,1.442)}
    else if(name==='Guest shower'){
      const {screen:s,channel:c}=SerraBasinPlan;
      block(0,0,w,h,.001,.013,INSET);
      block(0,c.z-y,c.length,c.width,.013,.015,FRAME);
      block((s.left+s.right)/2-x,s.z-y,s.right-s.left,s.depth,s.base,s.top,GLASS);
    }
    else if(name==='Wall hung WC'){
      const {base,lid}=SerraBasinPlan.pan;
      // A rounded nose and flat back share the printed D footprint.
      const front=(h-w)/2;
      block(0,-w/4,w,h-w/2,base,lid);
      block(0,front,w,w,base+.001,lid-.001,RACETRACK);
    }else if(name==='WC'){
      block(0,-.276,w,.152,.014,1.147,INSET);
      block(0,.069,.394,.565,.231,.464);
    }
    else if(name==='Wash basin'){
      block(0,0,w-.05,h-.04,.269,.766,WOOD);
      block(0,0,w,h,.766,.842);
      block(0,-.18,.041,.103,.842,1.001,INSET);
    }
    else if(name==='Bath vanity')block(0,0,w,h,.212,.822,WOOD);
    else if(name==='Stone shower'){block(0,0,w,h,0,.042,INSET);block(0,h/2,w,.04,.02,2.54,INSET)}
    else if(name==='Smoked oak case')block(0,0,w,h,.045,3.12,WOOD);
    else if(name==='Bronze mirror')block(0,0,w,h,.094,2.942,INSET);
    else if(name==='Linen stool')block(0,0,w,h,.017,.421);
    else if(name==='Gallery bench'){
      block(0,0,w,h,.374,.429,WOOD);
      for(const side of [-.811,.811])block(0,side,.44,.09,.006,.374,INSET);
    }else if(name==='Pottery plinth'){
      block(0,0,w,h,.016,.756);
      block(0,0,.27,.27,.756,1.132,INSET);
    }else if(name==='Office desk'){
      block(0,0,w,h,.712,.776,WOOD);
      block(-.05,1.169,.973,.634,.02,.712,WOOD);
      block(0,-1.163,.734,.289,.02,.712,WOOD);
      block(.22,-.288,.04,.919,.88,1.349,INSET);
    }else if(name==='Office credenza')block(0,0,w,h,.071,.847,WOOD);
    else if(name==='Office paper')block(0,0,w,h,.003,3.56,WOOD);
    else if(name.startsWith('Office ')){
      block(0,0,w,h,.322,.455);
      for(const u of [-1,1])for(const v of [-1,1])block(u*w*.413,v*h*.39,.032,.032,.017,.322,INSET);
      if(name!=='Office footstool')block(0,-h*.41,w,.087,.451,name==='Office seat'?1.18:.839,INSET);
    }else if(name==='Primary platform'){
      const {mattress,height}=SerraSuitePlan;
      block(0,0,w-.175,h-.14,.031,.086,INSET);
      block(0,0,w,h,.086,height,WOOD);
      block(0,mattress[1]-y,mattress[2],mattress[3],height,.705);
      for(const s of [-1,1])block(s*.717,-1.134,1.214,.415,.679,1.1);
    }else if(name==='Primary chaise'){
      block(0,0,w,h,.085,.172,WOOD);
      block(0,0,w,h,.172,.421);
      for(const s of [-1,1])block(s*1.515,0,.27,.92,.421,.695);
    }else if(name==='Primary cabinet'){
      block(0,0,w,h,.301,.489,WOOD);
      const lx=SerraSuitePlan.lamps[Number(x>SerraSuitePlan.x)];
      block(lx-x,-.056,.266,.266,.489,.795,INSET);
      block(lx-x,-.056,.404,.404,.795,1.168,RACETRACK);
    }else if(name==='Primary headboard'){
      block(0,0,w,h,0,1.284);
      const [,cy,pw,ph]=SerraSuitePlan.painting;
      for(const s of [-1,0,1])block(s*1.244,-.022,pw,.056,cy-ph/2,cy+ph/2,WOOD);
    }else if(name==='Writing desk'){
      block(0,0,w,h,.708,.783,WOOD);
      for(const s of [-1,1]){
        block(0,s*(h/2-.128),w,.256,.006,.741);
        block(50.801-globalThis.SerraSuitePlan.console[0],s*.568,.058,1.032,1.342,2.374);
      }
    }else if(name==='Primary writing chair'){
      block(0,0,w,h,.372,.462,WOOD);
      for(const s of [-1,1]){
        block(-.214,.094*s,.05,.201,.56,.78,WOOD);
        block(-.146,.228*s,.06,.101,.59,.807,WOOD);
        for(const t of [-1,1])block(t*.199,s*.203,.034,.034,.002,.403,INSET);
      }
    }else if(name==='Tall kitchen wall'){
      block(-.04,0,w-.08,h,.009,3.571,WOOD);
      for(const [v,d] of [[-1.8,2.35],[1.814,2.3]])block(w*.5-.04,v,.08,d,.08,3.571,WOOD);
    }else if(name==='Island'){
      block(0,-.153,w-.186,h-.388,.002,.119,INSET);
      block(0,-.163,w-.12,h-.332,.105,.858,WOOD);
      for(const dx of [-1,1])block(dx*(w*.5-.031),0,.062,h,.009,.865,INSET);
      block(0,0,w,h,.865,.931);
      const {mixer:m,bowl,service}=SerraKitchenPlan;
      const stem=m.x-x,seat=m.base-y,crown=m.bend+m.radius;
      block(stem,seat,.061,.061,m.deck,m.deck+.157,INSET);
      block(stem,seat,.035,.035,m.deck+.157,crown-.017,INSET);
      block(stem,seat-m.radius,.035,m.radius*2+.035,crown-.017,crown+.017,INSET);
      block(stem,m.outlet-y,.035,.035,m.mouth,crown-.017,INSET);
      block(bowl[0]-x,bowl[1]-y,.50,.50,.931,1.078,RACETRACK);
      const {centre:[cx,cz],radius,settings}=service;
      block(cx-x,cz-y,2*radius,2*radius,.931,.952,RACETRACK);
      for(const [j,[X,Z]] of settings.entries()){
        if(j<2)block(X-x,Z-y,.148,.148,.952,.96,RACETRACK);
        const span=j===2?.145:.098;
        block(X-x,Z-y,span,span,j===2?.952:.96,j===2?1.144:1.05,RACETRACK);
      }
    }else if(name==='Tasting slab'){
      const {glasses,top}=globalThis.SerraWinePlan;
      block(0,0,w-.21,h-.126,.01,top-.178,WOOD);
      block(0,0,w,h,top-.178,top,INSET);
      for(const [u,v] of glasses)block(u-x,v-y,.119,.119,top,top+.295,RACETRACK);
    }else if(name.startsWith('Wine ')){
      const east=name==='Wine east',side=name==='Wine north'?1:-1;
      const {bay,soffit,shelves}=globalThis.SerraWinePlan;
      block(0,0,w,h,.012,.923,WOOD);
      if(east){
        block(w/2-.026,0,.052,h,.923,soffit,FURN);
        for(const s of [-1,1]){
          block(0,s*(bay-.125),w,.25,.923,soffit,WOOD);
          for(const bottom of shelves.slice(1))block(0,s*(h/2+bay)/2,w,h/2-bay,bottom-.037,bottom,WOOD);
        }
      }else{
        block(0,-side*(h/2-.026),w,.052,.923,soffit,WOOD);
        for(const bottom of shelves.slice(1))block(0,0,w,h,bottom-.037,bottom,WOOD);
      }
      block(0,0,w,h,soffit,3.571,WOOD);
    }else if(name==='Dining slab'){
      const {top,thickness,floor,drums,drum,bowl}=globalThis.SerraDiningPlan;
      for(const u of drums)
        block(u-x,0,2*(drum.halfFlat+drum.radius),2*drum.radius,floor,top-thickness,RACETRACK);
      block(0,0,w,h,top-thickness,top,RACETRACK);
      const dish=(r,b,t)=>block(bowl.x-x,bowl.z-y,r*2,r*2,top+b,top+t,RACETRACK);
      dish(bowl.foot,0,.055);
      dish(bowl.radius*.79,.055,.11);
      dish(bowl.radius,.11,bowl.height);
    }else if(name==='Dining chair'){
      const {floor,chair,bow,crest}=globalThis.SerraDiningPlan;
      for(const dx of [-1,1])for(const dy of [-1,1])
        block(.178*dx,.156*dy+.015,.035,.035,floor,chair.base,INSET);
      block(0,0,.553,.446,.377,chair.base,INSET);
      block(0,-.026,.464,.458,chair.base,chair.pad,RACETRACK);
      // Sweep short, overlapping courses around the same bow as the upholstery.
      const limit=Math.PI/2+chair.arm;
      for(let step=0;step<10;step++){
        const t=limit*(step/5-1),next=limit*((step+1)/5-1);
        const [u,v]=bow(t),[U,V]=bow(next);
        const X=(u+U)*.5,Y=(v+V)*.5;
        box(x+Math.cos(a)*X-Math.sin(a)*Y,y+Math.sin(a)*X+Math.cos(a)*Y,
          Math.hypot(U-u,V-v)+.013,chair.wall*2,chair.base,crest((t+next)*.5),
          FURN,a+Math.atan2(V-v,U-u));
      }
    }else if(name==='Island stool'){
      for(const i of [-1,1])for(const j of [-1,1])
        block(i*.191,j*.174+.024,.027,.027,.009,.581,INSET);
      block(0,.023,.558,.532,.581,.66);
      block(0,-.225,.402,.064,.66,1.017);
      for(const i of [-1,1]){
        const u=i*.226,v=-.131;
        box(x+Math.cos(a)*u-Math.sin(a)*v,y+Math.sin(a)*u+Math.cos(a)*v,
          .057,.181,.657,.914,FURN,a-i*.431);
      }
    }else if(name==='Cinema sofa'||name==='Cinema chaise'){
      block(0,0,w-.032,h,.029,.111,WOOD);
      if(name==='Cinema sofa'){
        for(const u of [-1.44,0,1.44])block(u,-.42,1.429,.295,.111,.623);
        for(const u of [-1.67,-.59,.59,1.67])block(u,.145,Math.abs(u)>1?.975:1.171,.834,.111,.432);
      }else block(0,0,w,h,.111,.432);
    }else if(name==='AV cabinet')block(0,0,w,h,.19,.492,INSET);
    else if(name==='Speaker')block(0,0,w,h,0,1.288,INSET);
    else if(name==='Screen')block(0,0,w,h,.739,2.682,INSET);
    else if(name==='Cypress slab'){
      block(0,0,w-.32,h-.23,.028,.092,INSET);
      block(0,0,w,h,.092,.33,WOOD);
    }else if(name==='Guest 2 floor light'){
      const {foot,half}=SerraGuestPlan.indigo.shade;
      block(0,0,.336,.336,.011,.077,RACETRACK);
      block(0,0,.018,.018,.077,foot,RACETRACK);
      for(let j=0;j<=2;j++){
        const y=foot+j*half;
        block(0,0,.184,.184,y-.008,y+.008,RACETRACK);
        if(j<2)block(0,0,w,h,y+.008,y+half-.008,RACETRACK);
      }
    }else if(name==='Guest 2 daybed'){
      block(0,0,w-.172,h-.188,.011,.105,INSET);
      block(0,0,w,h,.105,.177,WOOD);
      block(0,0,w-.024,h-.024,.177,.454);
      block(-.072,.272,2.848,.28,.454,.724,INSET);
      block(.408,-.184,.743,.557,.454,.481,INSET);
      block(.408,-.463,.742,.032,.093,.481,INSET);
    }else if(name==='Guest 2 tea table'){
      block(0,0,.35,.35,.031,.498,RACETRACK);
      block(0,0,w,h,.498,.533,RACETRACK);
      block(-.074,0,.209,.209,.533,.69,RACETRACK);
      for(const sign of [-1,1])block(.098,.118*sign,.10,.10,.533,.606,RACETRACK);
    }else if(name==='Guest 2 reading chair'){
      const angle=SerraGuestPlan.indigo.reading[3];
      block(0,0,.686,.686,.031,.091,RACETRACK);
      block(0,0,.702,.702,.091,.408,RACETRACK);
      // Sample the upholstered back around the same arc as the chair.
      for(let i=-7;i<=7;i++){
        const b=1.864*i/7,t=b-angle,c=1-Math.cos(Math.PI*i/7);
        box(x+.405*Math.sin(t),y-.405*Math.cos(t),.119,.098,.091,
          .381+.429*(1-.22*c-.14*c*c),FURN,t);
      }
    }else if(name==='Guest 2 headboard'){
      block(0,0,w,h,.011,1.125,WOOD);
    }else if(name==='Guest 2 platform'){
      block(0,0,2.35,4.13,.011,.055,INSET);
      block(0,0,w,h,.055,.208);
      for(const dz of [-1.16,1.16]){
        block(.025,dz,2.16,1.15,.208,.47);
        block(-.18,dz,1.68,1.244,.47,.519);
        block(-.455,dz,.497,1.296,.519,.539);
        for(const sign of [-1,1])block(.947,dz+sign*.24,.392,.48,.47,.687);
      }
      block(.873,0,.756,.786,.208,.333);
      block(.889,.192,.26,.26,.333,.777);
    }else if(name==='Guest 1 dresser'){
      const {dresser:{top},mirror:m,tray}=SerraGuestPlan;
      block(0,0,w-.12,h-.15,.004,.095,INSET);
      block(0,0,w,h,.095,top);
      block(w/2-.037,0,.041,m.width+2*m.rim,m.bottom-m.rim,m.top+m.rim,FRAME);
      block(tray.x-w/2,tray.z,2*tray.rx,2*tray.rz,top,top+.025);
    }else if(name==='Guest 1 desk'){
      block(-w*.48,0,.052,h,.011,.71,WOOD);
      block(.62,0,.437,h,.061,.71,WOOD);
      block(0,0,w,h,.71,.758);
    }else if(name==='Guest 1 shelf'){
      block(0,0,w,h,.34,.504);
    }else if(/chair|recliner|stool|ottoman/.test(name)){
      const high=/stool/.test(name)?.71:.42;
      if(/ottoman|Footstool|floor|recliner/.test(name)){
        block(0,0,w*.74,h*.74,.01,high-.146,INSET);
      }else{
        for(const dx of [-1,1])for(const dy of [-1,1])
          block(dx*w*.335,dy*h*.308,.044,.044,.004,high-.10,INSET);
        if(/stool/.test(name))block(0,h*.307,w*.67,.046,.225,.254,INSET);
      }
      block(0,0,w,h,high-.103,high);
      if(!/stool|ottoman/.test(name)){
        block(0,-h*.42,w,h*.16,high,high+.34);
        if(/recliner/.test(name))for(const dx of [-1,1])block(dx*w*.442,.03,w*.102,h*.73,high,high+.15);
      }
    }else if(name==='Tea table'||name==='Window table'||name==='Primary tea table'){
      const t=.48;
      block(0,0,w*.57,h*.57,0,t-.055,RACETRACK);
      block(0,0,w,h,t-.055,t,RACETRACK);
    }else if(/table|slab|desk/i.test(name)){
      const high=/Tea|Lacquer|Low/.test(name)?.32:/Tasting/.test(name)?.9:.745;
      if(/Tasting|Writing/.test(name)){
        for(const side of [-1,1])block(w*.335*side,0,.12,h*.69,.01,high-.082,INSET);
      }else block(0,0,w*.67,h*.57,.01,high-.082,INSET);
      block(0,0,w,h,high-.082,high);
    }else{
      const top=/Fireplace wall|wardrobe|Tall|Wine |Screen/.test(name)?2.76:/headboard/.test(name)?1.06:
        /Pit |Hearth/.test(name)?.34:/Speaker/.test(name)?.91:/bed|bench|AV/.test(name)?.46:.68;
      if(/bed|Pit /.test(name)){
        block(0,0,w-.14,h-.135,.002,.117,INSET);
        block(0,0,w,h,.117,top);
        if(/bed/.test(name))for(const side of [-1,1])
          block(w*.228*side,-h*.326,w*.39,h*.214,top,top+.125);
      }else block(0,0,w,h,.002,top);
      if(/Pit /.test(name)){
        const ns=/west/.test(name);
        block(ns?-.342:0,ns?0:(/north/.test(name)?-.342:.342),ns?.22:w,ns?h:.22,top,.61)
      }
    }
  }
  const tea=SerraCourtPlan.tea;
  for(const [x,y,w,h,top] of [
    [3.634,7.826,6.902,.094,3.58],
    ...Object.values(SerraEntryPlan.foyer.footprints).map(([x,z,w,d,y])=>[x+w/2,z+d/2,w,d,y]),
    [3.765,24.535,6.55,.51,1.25],[.59,28.125,.52,3.57,1.25],
    [SerraRidgePlan.wash[0]+1.167,SerraRidgePlan.wash[1]+.558,2.162,.952,.046],
    [24.55,17.275,3.88,5.55,.14],
    [23.588,17.19,.855,4.3,.77],[24.949,15.478,1.868,.877,.77],[tea.x,tea.z,tea.width,tea.length,tea.top],
    ...SerraCourtPlan.crossing,
    [30.13,23.935,7.44,2.57,.099],[28.08,23.91,2.07,.796,.358],[32.16,23.91,2.07,.796,.358],
    [27.397,23.91,.52,.672,.467],[31.477,23.91,.52,.672,.467],
    [31,25.41,14.36,.38,.14],[31,30.59,14.36,.38,.14],
    [24.01,28,.38,4.8,.14],[37.99,28,.38,4.8,.14],
    [30.12,23.93,.522,.522,.43],SerraDryPlan.bench,...SerraDryPlan.crossing,
    ...SerraSpringPlan.curb
  ])box(x,y,w,h,0,top,FURN);
  for(const x of [2.655,6.30])box(x,27.955,1.83,4.73,0,.005,UNDERLAY);
  for(const [x,z] of SerraRidgePlan.lamps)box(x,z,.228,.228,.364,.625,RACETRACK);
  return {blocks,panes,rounds};
}
