// Minamo House. All distances are in metres. Keep the origin fixed on the
// visitor side of each threshold, even when reversing or seeking mid-scan.
(function (host) {
  // The paper layer keeps the plan's ink, including the arrival planting.
  // The survey overlays its own gold and lit materials in display space.
  const planInk = `
    uniform float inkAmount;
    vec3 printSection(vec3 c) {
      float k=inkAmount;
      if(k<=0.)return c;
      c=clamp(c,0.,1.);
      c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),k);
      c=clamp((c-.5)*(1.+.044*k)+.5,0.,1.)*(1.-.019*k);
      vec3 tint=vec3(dot(c,vec3(.393,.769,.189)),
                     dot(c,vec3(.349,.686,.168)),
                     dot(c,vec3(.272,.534,.131)));
      return mix(c,tint,.073*k);
    }
  `;
  // Keep the entry curve. In the rooms add a long cross-wave above the
  // sill, so a ceiling or a broad wall doesn't read as a perfect arc.
  const makeField = indoors => `
    float surveyField(vec3 d,float radius) {
      float wave=length(d)+.28*max(d.y,0.)+.12*sin(d.y*2.4+d.x*.95)+.095*sin(d.z*1.9+d.x*.6);
      ${indoors ? 'wave+=.136*smoothstep(.06,1.55,d.y)*sin(dot(d,vec3(1.64,-1.31,.86)));' : ''}
      return wave-radius;
    }
    float surveyFront(vec3 d,float progress,float reach) {
      if (progress<=0.) return 5.;
      if (progress>=1.) return -5.;
      return surveyField(d,mix(-1.72,reach,progress));
    }
    // Colour target is RGBA16F. Positive alpha is the existing paper mask.
    // Reserve a small negative interval for the narrow moving band, so
    // already finished surfaces and rooms ahead need no new draw calls.
    float surveyTag(float delta) {
      if(delta>=1.55)return 1.;
      return -.25*max(0.,delta+1.2);
    }
    vec4 surveySurface(vec3 lit,float delta) {
      return delta>=1.55 ? vec4(0.,0.,0.,1.) : vec4(lit,surveyTag(delta));
    }
  `;
  const field = makeField(true);
  const arrival = makeField(false)+`
    float arrivalFront(vec3 site,float travel) {
      float phase=clamp((travel-169.)/56.,0.,1.);
      return surveyFront(site-vec3(0.,.05,13.5),phase,21.);
    }
  `;
  // Distance in metres from the gold thread to its faint leading line.
  const spacing = 'const float surveyGap = .93;';
  // In display space, after the house's exposure and light grade.
  const print = `
    ${spacing}
    float rulingWidth(float k,float width,float footprint) {
      float d=abs(fract(k+.5)-.5), hi=clamp(footprint,.0006,.25);
      return (1.-smoothstep((width-.65)*hi,(width+.65)*hi,d))*(1.-smoothstep(.08,.31,footprint));
    }
    vec3 surveyPrint(vec3 P,vec3 normal,vec3 page,vec3 lit,float dst,float edge,float ds) {
      vec3 A=abs(normal);
      vec2 g=A.y>A.x&&A.y>A.z?P.xz:(A.z>A.x?P.xy:P.zy);
      g=(g+vec2(.166,.085))/.34;
      vec2 px=clamp(fwidth(g),vec2(ds*1.25),vec2(ds*11.));
      if(dst>=1.55)return page;
      if(dst<=-1.2)return lit;
      float mesh=max(rulingWidth(g.x,.57,px.x),rulingWidth(g.y,.57,px.y));
      float nodes=rulingWidth(g.x,1.53,px.x)*rulingWidth(g.y,1.53,px.y);
      float diag=rulingWidth(g.x+g.y,.46,px.x+px.y);
      float shell=smoothstep(-.32,.045,dst)*(1.-smoothstep(.52,1.48,dst));
      float gleam=exp(-abs(dst)/.17);
      float leader=exp(-abs(dst-surveyGap)/(.021+ds*.34));
      float thread=exp(-abs(dst)/(.023+ds*.6));
      float trace=clamp(.64*mesh+.24*diag+.94*nodes+.83*edge,0.,1.);
      const vec3 sumi=vec3(41.,40.,36.)/255.;
      const vec3 gold=vec3(226.,191.,130.)/255.;
      const vec3 ivory=vec3(245.,235.,214.)/255.;
      const vec3 light=vec3(255.,248.,232.)/255.;
      float facing=.45*A.y+.27*A.x+.18*A.z;
      vec3 tone=mix(page,sumi*(.81+.59*facing),smoothstep(0.,.87,shell)*.97);
      tone=mix(tone,ivory,trace*shell*.93);
      tone=mix(tone,lit,1.-smoothstep(-.285,.016,dst));
      tone+=vec3(1.,.69,.28)*(.40*gleam+.16*leader);
      tone=mix(tone,gold,clamp(.94*thread+.70*leader+.22*gleam,0.,1.));
      return mix(tone,light,clamp(thread*thread*.77+nodes*.93+mesh*.12,0.,1.)*
         smoothstep(-1.17,-.25,dst)*(1.-smoothstep(.46,1.73,dst)));
    }
  `;
  // Plan x, plan z, maximum reach. A door stays fixed while the eye turns.
  // The paired guest/media doors face the island across a small landing.
  const origins={
    entrance:[15,25.85,13],garage:[9,25.1,13],
    guest2:[9,19.6,12],sharedBath:[4.58,16.76,6.16],guest1:[8.07,8,13],media:[8.07,6.2,13],
    living:[19.48,15.92,19.3],landing:[9.14,7.09,5.7],
    kitchen:[19.48,15.92,22],dining:[9.14,7.09,19.5],
    wine:[25,4.6,8.5],patio:[23.9,8.2,53],yard:[40.56,45.98,24.5],
    library:[42.94,6.12,10],study:[38,7.05,13.5],gallery:[42.5,8,27],
    bedroom:[42.5,32,16],dressing:[51,33.5,9],bath:[56,35,10.5],
    garden:[56.25,41,20],gazebo:[49.86,49.8,14.5]
  };
  // [scroll vh, radius in metres, metres per vh]. Match velocity on both
  // sides of each mark, including where the eye pauses to look around.
  // The reveal starts just inside the sill and moves past the window
  // seats before the turn toward the hearth. Both rooms share a radius
  // through the opening until the wave slows beside the kitchen island.
  const threshold=[
    [721,-1.72,0],[748,.38,.079],[777,3.27,.109],[814,7.01,.057],
    [866,8.37,.016],[910,9.03,.025],[953,10.36,.044],[974,11.79,.081]
  ];
  const salon=[...threshold,[993,14.66,.204],[1016,19.3,0]];
  const island=[...threshold,[1016,12.76,.012],
    // Pass the niche and shade before the island rest. The threshold
    // still follows the living room and dining has its own later scan.
    [1059,13.07,.01],[1083,13.74,.054],[1101,15.29,.129],
    [1118,18.46,.205],[1131,21.52,.091],[1141,22,0]
  ];
  const corridor=[
    [2438,-1.72,.36],[2456,4.48,.22],[2475,7.1,.087],
    [2504,10.88,.184],[2532,16.97,.232],[2558,22.58,.205],[2581,27,.10]
  ];
  function sweep(marks,s,reach){
    if(s<=marks[0][0])return 0;
    if(s>=marks[marks.length-1][0])return 1;
    let i=1;
    while(s>marks[i][0])i++;
    const [a,r,v]=marks[i-1],[b,end,w]=marks[i];
    const h=b-a,t=(s-a)/h;
    const radius=r+(end-r)*t*t*(3-2*t)+h*t*(1-t)*((1-t)*v-t*w);
    return (radius+1.72)/(reach+1.72);
  }
  const tracks={
    entrance:[310,365],garage:[312,365],guest2:[477,502],
    // A5 sweeps from the bed to the desk before the bath comes into view.
    sharedBath:[550,576],
    // Settle the ceiling trace at the frontal view of the gold panels.
    // Keep the four vh turn before the bedroom starts to appear.
    landing:[1154,1192],guest1:[1196,1236],
    media:[1401,1492],dining:[1574,1633],wine:[1666,1736],
    patio:[1810,1902],library:[2168,2216],study:[2281,2335],
    bedroom:[2575,2618],dressing:[2610,2650],
    bath:[2946,2992],garden:[3063,3120],
    gazebo:[3298,3379],yard:[3389,3491]
  };
  function progress(id,s) {
    // Expose the garden through the suite glazing during the entry pan.
    // Once behind the camera, restore its separate exterior survey.
    if((id==='garden'||id==='gazebo')&&s>2575&&s<2810){
      const u=Math.max(0,Math.min(1,(s-2575)/39,(2810-s)/32));
      return u*u*(3-2*u);
    }
    if(id==='gallery')return sweep(corridor,s,origins.gallery[2]);
    if(id==='kitchen')return sweep(island,s,origins.kitchen[2]);
    if(id==='living')return sweep(salon,s,origins.living[2]);
    const [a,b]=tracks[id], t=Math.max(0,Math.min(1,(s-a)/(b-a)));
    if(id==='dining')return t*(.47+.53*t);
    // The first visible floor is ahead of the eye. Get the rim there
    // before the pan, then slow it across the table, bed and bridge.
    if(id==='bedroom'||id==='yard'){
      const lead=id==='bedroom' ? .62 : .55;
      return t*(1+lead*(1-t)*(1-t));
    }
    if(id==='gazebo'||id==='media'||id==='study')return t;
    // Start gently, then cover the longer distances out in the gardens.
    if(id==='garden')return t*(.28+.72*t);
    if(id==='patio')return t*(.31+t*(.25+.44*t));
    return t*(.72+.28*t);
  }
  // Compile the same plan coordinates into the bespoke furniture shaders
  // that the structural pass reads from its room table.
  function front(id,point='p',phase='phase'){
    const [x,z,reach]=origins[id].map(n=>n.toFixed(3));
    return `surveyFront(${point}-vec3(${x},.05,${z}),${phase},${reach})`;
  }
  function door(id){
    const [x,z,reach]=origins[id];
    return new THREE.Vector4(x,.05,z,reach);
  }
  // The island and dining table share the same floor, ceiling and drapes.
  // Let the first wave come through the entire opening and round the end
  // of the island. On the return from the cinema its eastern edge moves on.
  const openPlan=`
    float diningFront(vec3 p,float east){
      vec3 d=p-vec3(${origins.dining[0]},.05,${origins.dining[1]});
      float radius=mix(8.32,${origins.dining[2]},east);
      float hold=1.-smoothstep(0.,.71,east);
      // Reach over the three roof lights and along the north curtains
      // before resting. Clear the east jamb right up to the lintel.
      float wrap=1.26+.85*(1.-smoothstep(.5,3.6,p.z))+.86*smoothstep(.87,3.25,p.y);
      radius+=hold*mix(wrap,3.62,smoothstep(5.55,8.,p.z));
      return surveyField(d*vec3(1.,.68,.61),radius)*(1.+.62*hold);
    }
    float kitchenFront(vec3 p,float salon,float first,float east){
      if(first<=0.)return 5.;
      if(east>=1.)return -5.;
      // At the opening both sides must share exactly the same radius.
      float r=mix(mix(-1.72,${origins.kitchen[2].toFixed(1)},first),
                  mix(-1.72,${origins.living[2]},salon),smoothstep(6.38,8.,p.z));
      vec3 d=p-vec3(${origins.living[0]},.05,${origins.living[1]});
      // Round the ridge where the two sweeps across the open room meet.
      float a=surveyField(d,r),b=diningFront(p,east);
      float h=max(0.,1.-abs(a-b)/.32);
      return max(a,b)+.08*h*h;
    }
  `;
  // H1, #ECE9DB. Wall shaders and solid infill use the same linear albedo.
  // Keep the amount and colour of incident light local to each room.
  const chalk=Object.freeze([236,233,219].map(v=>+Math.pow((v/255+.055)/1.055,2.4).toFixed(6)));
  // Linear pigment values. Each room retains its own daylight, grain and shadows.
  const pigment=rgb=>Object.freeze(rgb.map(v=>+Math.pow((v/255+.055)/1.055,2.4).toFixed(6)));
  const stormBlue=pigment([70,95,114]),pearlSand=pigment([206,190,169]),riverStone=pigment([171,162,148]);
  // Tinted plaster only. Broad overlapping trowel sweeps turn into
  // fine mineral speckle before the camera reaches the reveal.
  const limeFinish=`
    float limeFinish(vec2 st,float graze){
      vec4 plaster=f(st*vec2(.336,.528));
      vec2 sweep=st+vec2(.078*plaster.r,.026*plaster.b);
      vec4 trowel=f(mat2(.52,-.39,.17,1.77)*sweep);
      vec4 speck=f(st*vec2(4.11,5.19));
      float skim=.086*(plaster.g-.5)+.103*(trowel.b-.426)+.094*(speck.g-.5);
      float edgeLight=.074*(trowel.g-.5)+.093*(speck.r-.5);
      return .999+skim+graze*edgeLight;
    }
  `;
  // Vein-cut travertine, with a few open pores and layers of calcite.
  const travertine=`
    // The two cut slabs use the same quarry. Work in metres and integrate
    // the elongated voids over a pixel as the camera pulls away.
    vec3 travertine(vec2 st,vec2 face,out float polish){
      vec4 drift=f(st*vec2(.42,1.12));
      vec2 bed=st;
      bed.y+=.024*(drift.b-.5)+.004*(drift.a-.5)+.0031*sin(st.x*10.2+drift.g);
      vec4 strata=f(bed*vec2(.41,4.32));
      bed.y+=.007*(strata.r-.5);
      vec4 vein=f(bed*vec2(.88,13.7)),dust=f(bed*vec2(3.73,36.2));
      float band=.36*strata.b+.45*vein.r+.19*dust.b;
      float chalk=smoothstep(.51,.83,band+.145*(drift.g-.5));
      float iron=smoothstep(.48,.72,1.-band+.11*(vein.g-.5));
      // Bedding continues in depth. Pores open on the local cut plane,
      // independent of how close the plane is to the sediment layers.
      vec2 grid=face*vec2(66.,142.)+.43*dust.ga+.76*strata.gr;
      vec2 seed=fract(sin(floor(grid)*mat2(17.53,8.72,-18.4,36.72))*624.75);
      vec2 spot=fract(grid)-.5-.45*(seed-.5);
      float footprint=max(fwidth(grid.x),fwidth(grid.y));
      float r=length(spot*vec2(.72+.42*seed.r,.81+.43*seed.g));
      float size=.032+.145*seed.y;
      float coverage=smoothstep(.757,1.14,seed.x+.34*iron+.23*dust.b);
      float soft=.034+.33*min(.72,footprint);
      float pore=(1.-smoothstep(size-soft,size+soft,r))*coverage;
      float pit=mix(pore,.01+.02*iron,smoothstep(.17,.73,footprint));
      float fleck=smoothstep(.55,.82,dust.g)*(.27+.73*iron);
      float layers=.99+.21*(strata.g-.5)+.31*(vein.b-.5)+.24*(dust.r-.5);
      vec3 stone=mix(vec3(.751,.562,.376),vec3(.941,.825,.633),.28*drift.r+.26*strata.b+.46*chalk);
      polish=(.78+.29*chalk+.18*dust.b)*(1.-pit)*(.94-.33*fleck);
      return stone*(layers-.113*iron+.086*chalk-.187*fleck-.463*pit);
    }
  `;
  // Balance the two stacks from the dining approach. The near return
  // needs fewer pleats. The sheer and the lining share their cut lines.
  const diningDrapes=[[9.857,13.257,19,2.51],[23.237,24.197,6,3.62]];
  host.SerraSurvey={diningDrapes,chalk,stormBlue,pearlSand,riverStone,limeFinish,travertine,planInk,field,arrival,spacing,print,origins,progress,front,door,openPlan};
})(globalThis);
