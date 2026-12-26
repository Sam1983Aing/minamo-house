// S2 · Casa Serra. The same footprints drive the printed plan and this room.
// Coordinates in plan metres x,z. The vertical axis is y.
(function(host){
  'use strict';
  const T=host.THREE, {Batch,random}=host.SerraEntry;
  const {wall,rod,line,lathe,pebble,pad}=host.SerraLiving.tools;
  const {sin,cos,PI,sqrt,max,abs}=Math, TAU=PI*2;
  const V=(...v)=>new T.Vector3(...v);
  const PLASTER=0,SOFFIT=1,BOARD=2,SLAT=3,SCREEN=4,BLACK=5,WOOL=6,
    TIMBER=7,RUG=9,POT=10,BARK=11,FOLIAGE=12,MOSS=13,STONE=14,GRIT=15,
    BOUNDARY=16,SKY=17,LINEN=18,CYPRESS=19,PINE=21,WALNUT=22,ALLOY=23,MICA=24,FLAX=25;
  function curtain(g,west,center,width,low){
    // Each side is gathered independently on a continuous recessed track.
    const ribs=Math.ceil(width/.084),m=ribs*(low?6:10),n=low?8:16;
    const a=new T.PlaneGeometry(1,1,m,n),p=a.attributes.position;
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
      const t=i/m,b=j/n,s=t*TAU*ribs+.32*sin(t*21+center)+b*b*.38*cos(t*8+center);
      const u=center+width*(t-.5)*(.962+.119*b*b)+.004*b*sin(s);
      const depth=.302+.065*cos(s)+.009*sin(s*2-.4)+.014*b*b*sin(t*18);
      const y=3.524-b*(3.496+.006*cos(s)+.004*sin(t*28));
      p.setXYZ(j*(m+1)+i,west?depth:u,y,west?u:depth);
    }
    a.computeVertexNormals();g.add(a,LINEN,west?1:0,0,0,0);
  }
  function envelope(g,low){
    // Stop the floor short of the existing boards on the landing.
    for(const [x,z,X,Z] of [[.09,.09,8.885,6.286],[.09,6.286,7.195,7.909]]){
      wall(g,BOARD,x,z,X,Z,-.047,.012);
      wall(g,SOFFIT,x,z,X,Z,3.548,3.596);
    }
    wall(g,PLASTER,8.838,.119,8.888,6.15,0,3.551);
    wall(g,PLASTER,7.108,6.102,7.172,7.92,0,3.551);
    wall(g,PLASTER,7.108,6.083,7.52,6.127,0,3.551);
    wall(g,PLASTER,8.62,6.083,8.892,6.127,0,3.551);
    wall(g,PLASTER,7.52,6.083,8.62,6.127,2.979,3.551);
    // Five lights to the north, three to the west, as on the drawing.
    for(const west of [true,false]){
      const span=west?5:7,n=west?3:5,mid=west?4:4.5;
      function box(k,u,y,q,w,h,d,id=0,r=0){
        g.box(k,west?q:u,y,west?u:q,west?d:w,h,west?w:d,r,id);
      }
      for(const [u,t] of west?[[.829,1.342],[7.19,1.38]]:[[.581,.838],[8.43,.86]])
        box(PLASTER,u,1.78,.169,t,3.56,.082);
      for(let j=0;j<=n;j++){
        const u=mid+span*(j/n-.5);
        box(BLACK,u,1.789,.044,.052,3.566,.099);
        box(TIMBER,u,1.781,.143,.052,3.535,.115,2+j*.127,.003);
      }
      for(const y of [.04,3.51])box(TIMBER,mid,y,.132,span,.052,.137,west?3.4:.8,.002);
      box(BLACK,mid,3.542,.299,span+.91,.021,.048);
      for(const s of [-1,1])curtain(g,west,mid+s*(span*.5+.092),west?.681:.541,low);
    }
    // Backing felt and quarter-sawn battens on the opaque partition.
    wall(g,SLAT,.161,7.824,7.127,7.899,0,3.564,0,-1);
    const rand=random(774),count=115,pitch=6.926/count;
    for(let i=0;i<count;i++){
      g.box(SLAT,.187+pitch*(i+.5),1.777,7.804,pitch-.0134,3.543,.054,.002,rand());
    }
  }
  // A stack of turned profiles faces the seats. Rings share the room batch.
  function transducer(g,x,y,z,r,low) {
    const n=low?24:48;
    function ring(k,id,profile) {
      const path=profile.map(([a,b])=>new T.Vector2(a*r,b*r));
      const mesh=new T.LatheGeometry(path,n);
      mesh.rotateX(-PI/2);
      g.add(mesh,k,id,x,y,z);
    }
    ring(ALLOY,.48,[[.89,.052],[.96,.056],[.99,.048],[1,-.104]]);
    ring(BLACK,.35,[[.65,.082],[.72,.126],[.78,.145],[.82,.111],[.91,.042]]);
    ring(MICA,r<.06?.9:.36,[[.001,.21],[.12,.20],[.24,.15],[.32,.074],[.42,.054],[.7,.09]]);
    if(!low&&r>.1)for(let j=0;j<6;j++){
      const a=j*PI/3;
      g.add(new T.CylinderGeometry(.0028,.003,.002,10).rotateX(PI/2),BLACK,.11,x+r*.943*sin(a),y+r*.943*cos(a),z-.056*r);
    }
    ring(ALLOY,.28,[[.315,.084],[.335,.078]]);
  }
  function cabinet(g,X,Z,W,D) {
    const front=Z-D/2;
    g.box(BLACK,X,.339,Z+.018,W-.045,.29,D-.04,.006,.6);
    for(const y of [.196,.488])g.box(WALNUT,X,y,Z,W,.024,D,.004,.26);
    for(const s of [-1,1]){
      g.box(WALNUT,X+s*(W/2-.012),.342,Z,.024,.27,D,.002,.41);
      const x=X+s*(W*.37);
      g.box(WALNUT,x,.342,front+.009,W*.24-.008,.258,.023,.005,.26+.08*s);
      g.box(ALLOY,x-s*.355,.437,front-.011,.138,.009,.018,.003,.65);
      // Removable panels in front of the AV components admit sound and air.
      const cx=X+s*W*.125;
      g.box(FLAX,cx,.342,front+.01,W*.25-.018,.248,.019,.008);
      for(const y of [.212,.472])g.box(WALNUT,cx,y,front+.009,W*.25-.006,.012,.022,.002,.31);
      for(const side of [-1,1])g.box(WALNUT,cx+side*(W*.125-.009),.342,front+.01,.012,.25,.022,.002,.54);
    }
  }
  function remote(g,x,z){
    g.box(BLACK,x,.341,z,.055,.019,.187,.008,.4,2);
    for(const [u,v,r,k] of [[0,-.038,.018,ALLOY],[0,-.038,.012,BLACK],[-.014,-.072,.004,ALLOY]]){
      g.add(new T.CylinderGeometry(r,r,r===.012?.006:.003,24),k,.5,x+u,.351,z+v);
    }
    for(const s of [-1,1])for(let i=0;i<3;i++)
      g.box(MICA,x+s*.011,.352,z+.011+i*.023,.014,.004,.009,.002,.55);
  }
  function furniture(g,low){
    const {rug:[x,z,w,d],pieces}=host.SerraMediaPlan;
    g.box(RUG,x,.021,z,w,.018,d,.006);
    for(const [name,X,Z,W,D] of pieces){
      if(name==='Screen'){
        const h=W*9/16;
        g.box(BLACK,X,.739+h/2,Z,W,h,D,.008,.35);
        g.box(SCREEN,X,.739+h/2,Z-D/2-.004,W-.027,h-.027,.004,.001);
        g.box(ALLOY,X,.745,Z-D/2-.002,W-.025,.009,.006,.002,.22);
        g.box(MICA,X,.733,Z-D/2+.002,.093,.014,.014,.005,.6);
        g.box(BLACK,X,.739+h/2,7.741,1.465,.657,.097,.008);
      }else if(name==='AV cabinet'){
        cabinet(g,X,Z,W,D);
      }else if(name==='Speaker'){
        const front=Z-D/2;
        g.box(BLACK,X,.03,Z,W+.049,.036,D+.045,.008,.55);
        g.box(ALLOY,X,.057,Z,W-.045,.022,D-.049,.006,.57);
        g.box(WALNUT,X,.677,Z,W,1.219,D,.026,1.28,3);
        g.box(MICA,X,.681,front-.008,W-.024,1.192,.023,.011,.21,2);
        for(const [y,r] of [[1.139,.056],[.92,.113],[.63,.126],[.333,.126]])
          transducer(g,X,y,front-.022,r,low);
        g.box(ALLOY,X,.135,front-.022,.047,.008,.004,.002,.8);
      }else if(name==='Cypress slab'){
        g.box(BLACK,X,.061,Z,W-.32,.063,D-.205,.006);
        g.box(CYPRESS,X,.211,Z,W,.238,D,.016,0,3);
        remote(g,X+.612,Z-.153);
        // Two case-bound photography books, with the linen spine proud of the pages.
        for(const [a,b,y,w,d,id] of [[X-.49,Z+.064,.332,.307,.24,.92],[X-.51,Z+.072,.366,.269,.21,.25]]){
          g.box(FLAX,a,y+.016,b,w-.009,.025,d-.009,.002,2);
          for(const h of [.002,.03])g.box(FLAX,a,y+h,b,w,.004,d,.001,id);
          g.box(FLAX,a,y+.016,b-d*.5,.001+w,.031,.009,.004,id);
        }
      }else if(name==='Cinema sofa'){
        // Continuous oak toe rail, seat welts and three independent backs.
        g.box(TIMBER,X,.073,Z,W-.027,.084,D-.025,.006,.3);
        for(const t of [-1,0,1]){
          pad(g,X+1.44*t,.367,Z-.419,1.433,.512,.312,.057,PI,0,.27+t*.12,1,low);
        }
        for(const s of [-1,1]){
          pad(g,X+s*.59,.263,Z+.145,1.177,.293,.843,.069,0,0,.39+s*.13,0,low);
          g.box(TIMBER,X+s*1.67,.073,Z+D*.5+.545,.964,.084,1.111,.006,.5);
          pad(g,X+s*1.67,.263,Z+.702,.974,.293,1.943,.071,0,0,.52+s*.08,0,low);
          pad(g,X+s*2.055, .341,Z+.132,1.143,.459,.209,.054,s*PI*.5,0,.411,1,low);
          // Navy corner cushions, two flax cushions and a lumbar pair.
          pad(g,X+s*1.716,.609,Z+.051,.435,.405,.197,.08,-s*.526,-.428,1.1,2,low,s*.126);
          pad(g,X+s*1.399,.568,Z+.156,.388,.352,.187,.079,-s*.341,-.412,2.15,2,low,-s*.177);
          pad(g,X+s*.603,.514,Z-.023,.682,.245,.174,.079,-s*.03,-.462,1.39,2,low,s*.036);
        }
      }
    }
  }
  // Swept tapered branch with a parallel-transport frame. Different radii
  // at root and tip preserve the silhouette of the trained leader.
  function limb(g,path,r0,r1,steps=10,sides=8){
    const curve=new T.CatmullRomCurve3(path),axes=curve.computeFrenetFrames(steps,false),reach=curve.getLength();
    for(let i=0;i<=steps;i++){
      const t=i/steps,c=curve.getPointAt(t),r=r1+(r0-r1)*(1-t)**1.27;
      for(let j=0;j<=sides;j++){
        const a=j*TAU/sides,u=axes.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(axes.binormals[i],sin(a));
        const k=g.p.length/3,rad=r*(1+.068*sin(5*a+t*4));
        g.point(c.x+rad*u.x,c.y+rad*u.y,c.z+rad*u.z,u.x,u.y,u.z,BARK,.5,t*reach,j/sides);
        if(i&&j<sides){
          const l=k+1,row=sides+1;
          g.i.push(k-row,l-row,k,l-row,l,k);
        }
      }
    }
  }
  function specimen(g,low){
    const rng=random(436),x=.653,z=7.013;
    lathe(g,POT,x,.012,z,[[.001,0],[.203,0],[.231,.023],[.26,.074],[.283,.171],
      [.29,.284],[.281,.38],[.273,.413],[.251,.415],[.248,.372],[.23,.315],[0,.315]],0,52);
    pebble(g,MOSS,x,.394,z,.253,.063,.252,.5,2);
    for(let i=0;i<22;i++){
      const a=2.4*i,r=.207*sqrt(rng());
      pebble(g,MOSS,x+r*sin(a),.438-r*r,z+r*cos(a),.048,.018,.051,rng(),1);
    }
    const local=(u,y,v)=>V(x+.787*u,y,z+.836*v);
    const stem=[[0,.405,0],[.05,.573,.02],[.162,.766,.02],[.105,.871,-.005],
      [-.027,.966,-.018],[-.082,1.079,.021],[.005,1.226,.022],[.061,1.299,-.01],
      [-.045,1.418,.012],[-.061,1.524,.036],[.03,1.613,.023]].map(v=>local(...v));
    limb(g,stem,.069,.009,38,12);
    for(let i=0;i<6;i++){
      const a=i*1.047;
      limb(g,[stem[1],local(.075*sin(a),.465,.075*cos(a)),local(.177*sin(a),.397,.177*cos(a))],.031,.004,7);
    }
    // Nine boughs, each a flat cloud of shoots. A shoot is a bud with a fan of needles, short inside and long at the rim,
    // and nothing solid behind it: the depth of the pad is needles standing in the shade of other needles.
    const cloth=.425;                                       // the front of the drawn curtain, no needle reaches it
    for(const [k,u,y,v,w] of [[2,.366,.866,-.063,.243],[3,-.10,.942,.183,.176],
      [4,-.115,1.053,-.069,.185],[5,.155,1.14,-.20,.193],[6,.325,1.256,.034,.227],
      [7,-.075,1.364,-.092,.163],[8,.128,1.462,.085,.185],[9,-.048,1.54,.146,.140],[10,.036,1.648,.016,.190]]){
      const q=local(u,y,v),away=q.clone().sub(stem[k]).setY(0).multiplyScalar(.26);
      limb(g,[stem[k],stem[k].clone().lerp(q,.45).add(V(0,-.052,0)),q.clone().sub(away).add(V(0,-.022,0)),q],.017,.005,12,9);
      const shoots=low?26:58,needles=low?16:34;
      for(let j=0;j<shoots;j++){
        const a=j*2.39996+k,d=sqrt((j+.4)/shoots),lift=1-d*d;
        const b=q.clone().add(V(w*.92*d*cos(a),w*(.30*lift-.07)+.016*(rng()-.5),w*.74*d*sin(a)));
        if(b.x<cloth+.045)b.x=cloth+.045+.05*rng();
        // Twigs fork from the bough instead of all starting at its tip.
        const from=q.clone().lerp(stem[k],.10+.34*rng()).add(V(0,-.030,0)),mid=from.clone().lerp(b,.55).add(V(0,-.012,0));
        rod(g,BARK,from,mid,.0042,.0028,.4,5);rod(g,BARK,mid,b,.0028,.0014,.4,5);
        const green=.16+.52*rng(),shade=.34+.66*lift*(.6+.4*rng());
        for(let i=0;i<needles;i++){
          const at=(i+.3)/needles,angle=i*2.39996+a,out=Math.pow(at,.62)*1.42;       // 0 straight up, past the horizontal at the rim
          const len=(.036+.021*rng())*(.86+.30*d),cs=cos(angle),sn=sin(angle);
          let dx=cs*sin(out)+.34*d*cos(a),dy=cos(out)+.12,dz=sn*sin(out)+.34*d*sin(a);
          const m=1/Math.hypot(dx,dy,dz);dx*=m;dy*=m;dz*=m;
          if(b.x+dx*len<cloth)continue;
          const W=low?.0021:.00135,first=g.p.length/3,tone=Math.min(1,green+.26*(rng()-.5));
          const put=(t,side,glow)=>g.point(b.x+dx*len*t-sn*W*side,b.y+dy*len*t+.010*t*(1-t),b.z+dz*len*t+cs*W*side,
            dx*.55,.62+.5*dy,dz*.55,PINE,tone,side,glow);
          put(0,0,.10*shade);put(.30,-1,.50*shade);put(.30,1,.50*shade);put(1,0,shade);
          g.i.push(first,first+1,first+2,first+2,first+1,first+3);
        }
      }
    }
  }
  function garden(g,leaves,low){
    const rnd=random(7771);
    // Pale gravel turns the exposed corner. A plaster boundary, shadow
    // return and tile cap keep the estate horizon behind the trees.
    wall(g,GRIT,-6,-6,9.1,.018,-.148,.001);
    wall(g,GRIT,-6,.02,.017,8.11,-.148,.001);
    for(const west of [true,false]){
      function band(k,x,y,w,h,z,d,id=0){g.box(k,west?z:x,y,west?x:z,west?d:w,h,west?w:d,0,id)}
      band(BOUNDARY,1.6,.878,15.84,1.8,-5.762,.194);
      band(STONE,1.6,.143,15.86,.27,-5.714,.198,.14);
      band(STONE,1.6,1.808,15.9,.09,-5.76,.399,.08);
      band(STONE,1.6,1.873,15.9,.055,-5.76,.236,.2);
      band(SKY,1.5,5.49,25,12.1,-6.35,.023);
      for(let j=-2;j<4;j++)band(BOUNDARY,j*2.707,.892,.132,1.804,-5.688,.133,.5);
    }
    {
      wall(g,BOUNDARY,-6,7.98,0,8.08,0,1.781);
      wall(g,STONE,-6,7.934,0,8.104,1.781,1.85);
      wall(g,SKY,-7.5,8.1,-.015,8.128,-.1,11.46);
      wall(g,BOUNDARY,8.901,-6,9.031,0,0,1.802);
      wall(g,STONE,8.831,-6,9.111,0,1.802,1.868);
      wall(g,SKY,9.051,-7.5,9.079,-.015,-.1,11.46);
    }
    // Stones cluster in threes. Weathered, softly broken faces above moss.
    for(const [cx,cz,scale] of [[-1.92,5.15,1.12],[-3.67,2.35,.96],[-1.7,.54,.74],
      [-1.25,-2.98,1.32],[2.22,-2.1,.74],[5.834,-2.12,1.08],[7.74,-4.38,1.45]]){
      for(let i=0;i<23;i++){
        const a=i*2.39,r=sqrt(rnd()),x=cx+r*cos(a)*1.21,z=cz+r*sin(a)*1.033;
        const w=.392+rnd()*.341;
        g.oval(MOSS,x,-.046,z,w,(.153+(.55-r*.453)*rnd())*scale,w*.836,rnd());
      }
      for(let j=0;j<3;j++){
        const a=j*2.39+.16*cz,w=scale*(.582-.133*j),x=cx+w*cos(a),z=cz+w*sin(a);
        // Same place, same bulk, one worn skin.
        const H=w*1.40;
        host.SerraGarden.wornStone(g,x,.248*scale-w*.56,z,2.05*w,H,1.5*w,Math.floor(997*rnd())+j,.03,STONE,low);
      }
    }
    // Fork into real twigs. Every group of blades has a lit face and a
    // shaded face. This keeps the canopy legible as the camera slides past.
    function spray(x,y,z,w,h,id,n){
      const g=leaves;
      for(let i=0;i<n;i++){
        const a=i*2.39,r=w*sqrt(rnd()),cx=x+r*cos(a),cz=z+r*sin(a);
        const cy=y+h*(.63+.7*rnd()-(r/w)**2*.88),tone=.32*rnd()+id,L=.079+rnd()*.11;
        for(let j=0;j<3;j++){
          // An oval leaf on a short stalk: folded along the rib, the point hanging a little.
          const b=j*2.09+a,dx=cos(b),dz=sin(b),dy=(rnd()-.35),roll=.5*sin(cx*31.+j*2.),t=g.p.length/3;
          const at=(u,s,lift)=>g.point(cx+L*(dx*u+dz*s),cy+L*(dy*u*(1.25-.45*u)+lift+s*roll),cz+L*(dz*u-dx*s),
            -dx*dy*.7-s*1.5*dz-roll*dz,.86,-dz*dy*.7+s*1.5*dx+roll*dx,FOLIAGE,tone,s,u);
          at(.10,0,0);
          at(.36,-.205,.055);at(.36,.205,.055);
          at(.68,-.172,.030);at(.68,.172,.030);
          at(1.04,0,-.075);
          g.i.push(t,t+1,t+2, t+1,t+3,t+2, t+2,t+3,t+4, t+3,t+5,t+4);
        }
      }
    }
    // Irregular branch angles, raised crowns and an occasional descending
    // limb. Keep the glazed outlines clear around the garden boulders.
    for(const [x,z,h,lean] of [[-2.643,3.83,4.26,.49],[-4.54,6.743,4.99,-.39],
      [-4.16,.35,4.25,.21],[-.37,-3.75,5.35,-.46],[4.103,-3.35,4.41,.42],[7.44,-4.24,3.71,-.23]]){
      const trunk=[V(x,.004,z),V(x-.141,h*.197,z+.03),V(x+.02,h*.314,z-.195),
        V(x-.24,h*.486,z-.05),V(x+.04,h*.64,z+.26),V(x+.2,h*.82,z+.51),V(x-.18,h,z+.311)];
      trunk.forEach((v,j)=>{v.x+=lean*j*.32;v.z+=lean*sin(j*1.71)*.44});
      limb(g,trunk,.128,.008,27,9);
      for(let j=0;j<12;j++){
        const a=j*2.39+x+.59*rnd(),b=1+Math.floor(j*.354),start=trunk[b];
        const radius=.846+.896*rnd();
        const tip=V(x+radius*sin(a),h*(.345+.049*j+.107*rnd()),z+radius*cos(a));
        const fork=start.clone().lerp(tip,.57).add(V(sin(a)*.212,.153*cos(5.7*a),.19*cos(a)));
        const elbow=start.clone().lerp(fork,.54).add(V(-.186,.18,.063));
        limb(g,[start,elbow,fork,tip],.055,.003,10,6);
        for(let k=0;k<4;k++){
          const t=k*2.39+a,end=tip.clone().add(V(.689*cos(t),.624*rnd(),.633*sin(t)));
          const joint=fork.clone().lerp(end,.529).add(V(.116*cos(t),.13,-.123*sin(t)));
          limb(g,[fork,joint,end],.016,.002,5,4);
          spray(end.x,end.y,end.z,.709,.296,.184+rnd()*.52,low?27:55);
        }
      }
    }
    for(let j=0;j<48;j++){
      const west=j%2===0,x=west?-2.21-2.98*rnd():8.99*rnd()-1,z=west?7.8*rnd():-2.09-3.23*rnd();
      const h=.157+.577*rnd();
      for(let k=0;k<3;k++){
        const a=k*2.39,px=x+.31*cos(a),pz=z+.32*sin(a),y=.031+h*(.83+.36*rnd());
        g.oval(MOSS,px,.018,pz,.412,y*.89,.434,.11);
        spray(px,y,pz,.472,.36,.053+.34*rnd(),low?22:44);
      }
    }
    // A curved edge of short blades leads the eye back to the gravel.
    for(let j=0;j<(low?96:216);j++){
      const west=j%2===0,x=west?-1.23-rnd()*.762:8.57*rnd(),z=west?.431+7*rnd():-1.363-.836*rnd();
      const a=west?z:x,d=.209+.131*sin(3*a);
      for(let k=0;k<11;k++){
        const b=TAU*rnd(),r=d*(.82+rnd()*.49),L=.061+rnd()*.196;
        const g=leaves,m=g.p.length/3,tone=.3+.6*rnd();
        for(let i=0;i<4;i++){
          const t=i/3,w=.011*(1-.957*t);
          for(const s of [-1,1])g.point(x+r*cos(b)*t+s*w*sin(b),-.008+L*(2.46*t-1.661*t*t),
            z+r*sin(b)*t-s*w*cos(b),cos(b),t,sin(b),FOLIAGE,tone,s,t);
          if(i){const q=m+i*2;g.i.push(q-2,q-1,q,q,q-1,q+1)}
        }
      }
    }
  }
  // Thin leaves do not need a second draw in the line pass. The ink
  // silhouette belongs to the trunk, branch, hedge and stone beneath them.
  function foliage(batch,mat){
    const g=new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(new Uint32Array(batch.i),1));
    g.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));
    const tips=batch.a,count=batch.n.length,normal=new Int8Array(count),tag=new Uint8Array(batch.a.length);
    for(let j=0;j<count;j+=3){
      const x=batch.n[j],y=batch.n[j+1],z=batch.n[j+2],k=126/(Math.hypot(x,y,z)||1);
      normal[j]=Math.round(x*k);normal[j+1]=Math.round(y*k);normal[j+2]=Math.round(z*k);
    }
    for(let i=0;i<tag.length;i+=4){
      tag[i]=FOLIAGE;tag[i+1]=Math.round(batch.a[i+1]*255);tag[i+2]=128+Math.round(Math.max(-1,Math.min(1,tips[i+2]*4))*127);tag[i+3]=Math.round(batch.a[i+3]*255);
    }
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
    g.setAttribute('stock',new T.BufferAttribute(tag,4));
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,mat);
    mesh.userData.noPrepass=true;mesh.name='S2 | garden leaf tips';
    return mesh;
  }
  function create(RU,compact,stock){
    const root=new T.Group();root.position.set(-30,0,-24);root.name='S2 · double chaise';
    const shell=new Batch(),sofa=new Batch(),yard=new Batch(),tree=new Batch(),leaves=new Batch();
    envelope(shell,compact);furniture(sofa,compact);specimen(tree,compact);garden(yard,leaves,compact);
    const uniforms={cut:RU.uCutY,field:stock.field,yarn:stock.yarn,boughs:stock.boughs,
      phase:{value:0},origin:{value:new T.Vector3(...host.SerraSurvey.origins.media)}};
    const mat=host.SerraCinemaFinish(uniforms,compact,sofa,tree),piles=[];
    host.SerraDrape.apply(mat,{rules:[['k==6.',.38,1.]],light:[.5,.8,-.2]});
    for(const [b,n] of [[shell,'Oak screen'],[sofa,'Seats and cypress'],[tree,'Pine'],[yard,'North and west courts']])
      root.add(b.mesh(mat,'S2 | '+n));
    for(const [i,kinds,look] of [[0,[RUG],'rug'],[1,[RUG],'rug'],[1,[WOOL],'wool'],[3,[MOSS],'moss'],[2,[MOSS],'moss']]){
      const pile=host.SerraPile.grow(root.children[i],{kinds,look,low:compact,reach:look==='moss'?[9.5,18.]:[6.,10.]});
      if(pile)piles.push(pile);
    }
    const sprays=foliage(leaves,mat);
    root.add(sprays,...piles);
    return {root,update(s,phase,free){
      uniforms.phase.value=phase;
      root.visible=!!free||s>1110&&s<1680;
      root.children[3].visible=!!free||s>1370&&s<1590;
      sprays.visible=root.children[3].visible&&phase>.03;
    }};
  }
  host.SerraCinema={create};
})(globalThis);
