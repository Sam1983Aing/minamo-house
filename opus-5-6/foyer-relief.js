// Water in relief. Positions in metres on the same datum as the cut and survey.
(function(host){
  'use strict';
  const T=host.THREE, {PI,sin,cos}=Math;
  const PLASTER=15, SUN=16, EBONY=17, TRAVERTINE=18;
  const {plinthX:cx,plinthZ:cz,footprints:{plinth,carving}}=host.SerraEntryPlan.foyer;
  const baseAngle=.47;
  function build(batch,compact){
    const {westJamb,eastJamb,lintel}=host.SerraEntryPlan.foyer;
    // Each plaster stroke has its own crest, return and feathered lip.
    // Fit an interpolating spline to the turning points in the elevation.
    function crest(X,Y,width,rise,seed){
      const line=new T.CatmullRomCurve3(X.map((x,i)=>new T.Vector3(x,Y[i],0)));
      const n=Math.ceil((X.at(-1)-X[0])*(compact?13:21));
      const m=compact?10:16;
      const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position;
      for(let i=0;i<=n;i++){
        const t=i/n,{x,y}=line.getPoint(t);
        const w=width*(.91+.1*cos(x*3.+seed)+.05*sin(x*4.6-seed));
        for(let j=0;j<=m;j++){
          const u=1-2*j/m;
          const h=Math.exp(-u*u*(u<0?13:8));
          // The planed ends disappear into the returns. Clip the finish to
          // the plaster, leaving a small uncarved arris around the opening.
          const edge=Math.max(westJamb-x,x-eastJamb);
          const a=Math.max(0,Math.min(1,(Math.max(edge,y+u*w-lintel)-.008)/.064));
          p.setXYZ(i+(n+1)*j,x,Math.min(4.364, y+u*w),17.259+rise*h*(.87+.12*sin(x*2+seed))*a*a*(3-2*a));
        }
      }
      g.computeVertexNormals();
      // The ink pass reads the raw mesh. Trim the underside here so all
      // passes see the same clear opening, including the reflection.
      const indices=g.index.array, kept=[];
      for(let k=0;k<indices.length;k+=3){
        const i=indices[k],j=indices[k+1],l=indices[k+2];
        if(Math.min(p.getY(i),p.getY(j),p.getY(l))<lintel+.008 &&
           Math.max(p.getX(i),p.getX(j),p.getX(l))>westJamb-.005 &&
           Math.min(p.getX(i),p.getX(j),p.getX(l))<eastJamb+.005)continue;
        kept.push(i,j,l);
      }
      g.setIndex(kept);
      batch.add(g,PLASTER,seed,0,0,0);
    }
    // Stagger the peaks and let each contour flatten out into the east
    // return. The uppermost two strokes leave the copper disc in clear plaster.
    crest([10.69,11.72,13.17,15.83,17.60,18.12,19.31],
          [4.213,4.023,4.564,4.071,4.64,4.55,4.391],.065,.012,1);
    crest([10.69,11.72,13.30,15.79,17.78,18.23,19.31],
          [4.062,3.806,4.379,3.876,4.427,4.316,4.003],.092,.029,2);
    crest([10.69,11.91,13.42,15.84,17.69,18.90,19.31],
          [3.716,3.709,4.255,3.686,4.219,3.209,3.169],.078,.021,3);
    crest([10.69,11.53,12.20,13.57,15.49,17.51,18.97,19.31],
          [3.41,3.625,3.66,4.136,3.544,3.942,2.961,2.943],.094,.026,4);
    crest([10.69,11.19,11.91,13.69,15.72,17.38,18.93,19.31],
          [3.088,3.349,3.545,3.961,3.388,3.598,2.762,2.736],.09,.028,5);
    crest([17.98,18.36,18.89,19.31],[2.968,2.815,2.57,2.557],.09,.022,10);
    const right=[17.984,18.355,18.926,19.31];
    crest(right,[1.947,2.104,2.36,2.405],.104,.027,6);
    crest(right,[1.748,1.89,2.153,2.195],.094,.031,7);
    crest(right,[1.535,1.71,1.982,1.98],.093,.021,8);
    crest(right,[1.19,1.4,1.602,1.492],.123,.029,9);
    for(const [i,y] of [[0,1.31],[1,1.14],[2,1.],[3,.87]]){
      crest([10.69,11.115,11.82,12.006],[y,y+.036,y+.392,y+.444],.085,.023,i);
      crest([10.69,11.09,11.78,12.006],[y-.414,y-.4,y-.718,y-.765],.084,.021,i+6);
    }
    // A shallow spun copper cap with a rolled rim and recessed fixing.
    const coin=new T.LatheGeometry([[0,-.02],[.217,-.02],[.227,-.016],[.23,-.011],
      [.23,-.003],[.228,0],[.225,.001],[.202,.002],[.13,.003],[0,.004]]
      .map(a=>new T.Vector2(...a)),96).rotateX(PI/2);
    batch.add(coin,SUN,0,18.744,3.793,17.291);
    batch.disc(5,18.744,3.793,17.267,.179,.019,new T.Vector3(0,0,1));
    // Four scooped faces meet along rounded edges. The stock size, base
    // and the highest corner of the raked cut come from the plan.
    const floor=.009,base=plinth[4],h=carving[4]-base;
    batch.box(TRAVERTINE,cx,(floor+base)/2,cz,plinth[2],base-floor,plinth[3],.005,0,2);
    const N=compact?44:80,M=compact?48:88;
    const geo=new T.PlaneGeometry(1,1,M,N),pos=geo.attributes.position;
    const sx=.46,sz=.35,top=N*(M+1);
    let peak=0;
    for(let j=0;j<=N;j++){
      const t=j/N,twist=baseAngle-3.76*t+.155*sin(PI*2*t);
      const taper=1.-.353*t**3-.167*sin(PI*1.75*t)**2+.007*sin(PI*t);
      const cx0=-.009*sin(2.64*PI*t),cz0=.005*sin(2.09*PI*t);
      for(let i=0;i<=M;i++){
        const k=i+(M+1)*j,a=2*PI*(i%M)/M;
        const square=Math.pow(cos(a)**16+sin(a)**16,-1/16);
        const hollow=.024*sin(PI*t)*(.5+.5*cos(4*a));
        const u=taper*(.5*carving[2]*square-hollow)*cos(a);
        const v=taper*(.5*carving[3]*square-hollow)*sin(a);
        const x=cos(twist)*u-sin(twist)*v+cx0;
        const z=sin(twist)*u+cos(twist)*v+cz0;
        const rake=-sx*x-sz*z;
        if(j===N)peak=Math.max(peak,rake);
        pos.setXYZ(k,x,t*h+rake*t**6,z);
      }
    }
    for(let j=0;j<=N;j++){
      const cut=peak*(j/N)**6;
      for(let k=j*(M+1);k<(j+1)*(M+1);k++)pos.setY(k,pos.getY(k)-cut);
    }
    geo.computeVertexNormals();
    // Join the shading across the wrap, keeping separate grain coordinates.
    const n=geo.attributes.normal,tmp=new T.Vector3(),wrap=new T.Vector3();
    for(let i=0;i<=top;i+=M+1){
      tmp.fromBufferAttribute(n,i).add(wrap.fromBufferAttribute(n,i+M)).normalize();
      for(const k of [i,i+M])n.setXYZ(k,tmp.x,tmp.y,tmp.z);
    }
    batch.add(geo,EBONY,0,cx,base,cz);
    // End grain has its own normal. Reuse the exact rim positions for
    // the plan cut, reflected underside and the ink silhouette.
    for(const end of [0,1]){
      const cap=batch.p.length/3,ring=cap+1;
      if(end)tmp.set(sx,1,sz).normalize();
      else tmp.set(0,-1,0);
      const point=(x,y,z)=>batch.point(cx+x,base+y,cz+z,tmp.x,tmp.y,tmp.z,EBONY,1,x,z);
      point(0,end*(h-peak),0);
      for(let i=0;i<=M;i++){
        const k=i+top*end;
        point(pos.getX(k),pos.getY(k),pos.getZ(k));
        if(i)batch.i.push(cap,ring+i-1+end,ring+i-end);
      }
    }
  }
  const shader=`
    vec3 copperSun(vec3 N,vec3 V){
      vec2 d=p.xy-vec2(18.744,3.793);
      vec4 raw=f(d*1.4);
      float oxide=raw.b*.23+f(d*3.4).g*.32+f(d*.6).r*.48;
      vec3 r=reflect(-V,N);
      float light=.76+.29*raw.r+.17*raw.a+.17*sin(r.y*6.+oxide*.45);
      vec3 alloy=mix(vec3(.415,.102,.019),vec3(.128,.02,.005),smoothstep(.21,.81,oxide));
      vec3 F=vec3(.95,.64,.54);
      float sheen=pow(sat(1.-abs(dot(V,N))),4.);
      return alloy*light*(.91+.24*N.y)+F*(.105*sheen+.142*pow(sat(r.y),3.)+.009*sat(.44-r.x));
    }
    vec3 ebony(vec3 N,vec3 V){
      // Grain travels with the twist. Whole texture repeats and a periodic
      // warp stop the fibres from breaking at the back of the carving.
      vec2 uv=info.zw;
      float curve=sin(6.2831853*uv.x+p.y*3.5);
      float u=uv.x+.004*curve+.012*(f(vec2(uv.x*3.,p.y*.27)).g-.5);
      vec2 grain=vec2(4.*u,p.y*.29);
      float edge=pow(.5-.5*cos(25.132741*uv.x),8.);
      if(info.y>.5){
        grain=vec2(2.13*length(uv+vec2(.09,.034)),uv.y);
        edge=0.;
      }
      vec4 fibre=f(grain);
      vec4 fleck=f(vec2(grain.x*2.,p.y*1.45+grain.y));
      float lines=.42*f(grain*vec2(3.,1.8)).g+.58*fleck.g;
      // Each alternating cut exposes the wood to the high side light.
      float gloss=.55-.45*cos(12.566371*(uv.x+.017));
      float carved=gloss*S((dot(N,normalize(vec3(-.75,.43,.63)))-.08)*1.29);
      float light=sat(dot(N,normalize(vec3(-.64,.41,.67))));
      float sheen=pow(sat(dot(N,normalize(V+vec3(-.64,.5,.63)))),12.);
      float rim=pow(sat(1.-abs(dot(N,V))),3.);
      vec3 c=vec3(.017,.008,.0045)*(.22+.5*fibre.r+.76*fibre.g+1.19*lines);
      c*=.31+.93*light*light+.31*edge;
      c+=vec3(.051,.036,.024)*(sheen+.34*edge*light+.35*rim)*(.08+.66*lines+.39*fibre.b);
      c+=vec3(.152,.117,.083)*carved*max(0.,.12+.81*fleck.b+1.53*(lines-.43));
      return .80*c*contact(p.y-${plinth[4]},8.);
    }
    vec3 pedestal(vec3 N){
      vec2 d=p.xz-vec2(${cx},${cz});
      vec2 uv=vec2(d.x+d.y,p.y+d.y*.34);
      vec4 layers=f(uv*vec2(.84,4.06));
      float pits=smoothstep(.517,.693,f(uv*vec2(2.38,2.73)).g);
      float body=.72+.31*layers.r+.2*layers.a+.29*f(uv*3.54).b-.27*pits;
      vec3 c=vec3(.464,.241,.116)*body;
      c*=.77+.79*N.y+.16*N.z-.32*N.x;
      const float a=${cos(baseAngle).toFixed(6)}, b=${sin(baseAngle).toFixed(6)};
      vec2 stock=abs(mat2(a,-b,b,a)*d)-vec2(${carving[2]/2},${carving[3]/2});
      float gap=length(max(stock,vec2(0.)));
      float occlusion=1.-.78*exp(-gap*57.);
      float thrown=spot((d-vec2(.092,-.063))*vec2(5.,6.2));
      return c*contact(p.y-.009,41.)*occlusion*(1.-.45*thrown);
    }
  `;
  host.SerraRelief={build,shader};
})(globalThis);
