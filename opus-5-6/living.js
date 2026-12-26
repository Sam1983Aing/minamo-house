// Casa Serra | the sunken room. Positions in metres from the north-west
// corner of the drawing. The window, hearth, cushions and dishes are geometry.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {sin,cos,abs,PI,pow,max,min,sqrt}=Math,TAU=2*PI;
  const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0),east=V(1,0,0);
  const LIME=0,CEILING=1,LIMESTONE=2,ROCK=3,LEAFGOLD=4,STEEL=5,CLINKER=6,
    ASH=7,CLOTH=8,RUG=9,POT=10,BARK=11,LEAF=12,MOSS=13,LOG=14,
    CHINA=15,PAPER=16,SKY=17,HEARTH=18,SCREEN=19,SEAM=20,TEA=21,REED=22,INK=23;
  const wall=(g,k,x,z,X,Z,y,Y,r=0,id=0,steps=1)=>g.box(k,.5*(x+X),.5*(y+Y),.5*(z+Z),X-x,Y-y,Z-z,r,id,steps);
  function rod(g,k,a,b,r,t=r,id=0,sides=10){
    const d=b.clone().sub(a),m=a.clone().lerp(b,.5);
    const shape=new T.CylinderGeometry(t,r,d.length(),sides);
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
    g.add(shape,k,id,m.x,m.y,m.z);
  }
  // A turned shape as the potter leaves it. Every soft turn of the profile is rounded where it bends and nowhere
  // else, so straight sides stay straight. A hard edge keeps a small eased lip that catches the light.
  function turned(prof){
    const P=prof.map(([r,h])=>new T.Vector2(r,h)).filter((p,i,a)=>!i||p.distanceTo(a[i-1])>1e-6),N=P.length;
    if(N<3||max(...P.map(p=>p.x))<.028)return P;
    const out=[P[0]];
    for(let i=1;i<N-1;i++){
      const p=P[i],u=P[i-1].clone().sub(p),v=P[i+1].clone().sub(p),a=u.length(),b=v.length();
      const bend=PI-Math.acos(max(-1,min(1,u.dot(v)/(a*b))));
      if(bend<.02){out.push(p);continue}
      const hard=bend>.82;
      const ra=hard?min(.0016,.3*a):min(.5*a,1.5*b),rb=hard?min(.0016,.3*b):min(.5*b,1.5*a);
      const from=p.clone().addScaledVector(u,ra/a),to=p.clone().addScaledVector(v,rb/b);
      const n=hard?2:min(6,max(2,Math.ceil(bend/.13)));
      for(let k=0;k<=n;k++){
        const t=k/n,q=1-t;
        const c=new T.Vector2(q*q*from.x+2*q*t*p.x+t*t*to.x,q*q*from.y+2*q*t*p.y+t*t*to.y);
        if(c.distanceTo(out[out.length-1])>1e-6)out.push(c);
      }
    }
    out.push(P[N-1]);
    return out;
  }
  function lathe(g,k,x,y,z,prof,id=0,n=36){
    const fine=host.SerraLiving.fine!==false&&n>=20,wide=max(...prof.map(p=>p[0]));
    const path=fine?turned(prof):prof.map(([r,h])=>new T.Vector2(r,h));
    g.add(new T.LatheGeometry(path,fine?max(n,wide>.15?84:wide>.06?60:wide>.028?40:n):n),k,id,x,y,z);
  }
  function line(g,k,path,r,id=0,n=18,sides=7,loop=false){
    const curve=new T.CatmullRomCurve3(path,loop);
    g.add(new T.TubeGeometry(curve,n,r,sides,loop),k,id,0,0,0);
  }
  function pebble(g,k,x,y,z,rx,ry,rz,id=0,level=1){
    const shape=new T.IcosahedronGeometry(1,level);
    shape.scale(rx,ry,rz);
    g.add(shape,k,id,x,y,z);
  }
  function turn(g,start,x,y,z,theta,tilt=0,roll=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,theta,roll,'YXZ'));
    const v=V(0,0,0);
    for(let i=start;i<g.p.length;i+=3){
      v.fromArray(g.p,i).applyQuaternion(q);
      g.p[i]=v.x+x;g.p[i+1]=v.y+y;g.p[i+2]=v.z+z;
      v.fromArray(g.n,i).applyQuaternion(q).toArray(g.n,i);
    }
  }
  // One eased inner edge around the pit. Connect successive rings at
  // their mitres. Keep the rest of the upper deck completely flush.
  function pitFloor(g){
    const top=.009,r=.004;
    const ring=(i,t)=>{
      const inset=r*(1-sin(t)),sx=i===0||i===3?-1:1,sz=i<2?-1:1;
      return [15+sx*(3+inset),top-r*(1-cos(t)),12.75+sz*(2.25+inset)];
    };
    const slab=[[9.08,8],[20.92,8],[20.92,17],[9.08,17]];
    for(let i=0;i<4;i++){
      const j=(i+1)%4,nx=[0,-1,0,1][i],nz=[1,0,-1,0][i];
      const initial=g.p.length/3;
      function strip(a,b,angle){
        const start=g.p.length/3;
        for(const p of [a,b])g.point(...p,nx*sin(angle),cos(angle),nz*sin(angle),LIMESTONE);
        if(start!==initial)
          g.i.push(start-2,start,start-1,start-1,start,start+1);
      }
      strip([slab[i][0],top,slab[i][1]],[slab[j][0],top,slab[j][1]],0);
      for(let k=0;k<=4;k++){
        const t=k*PI/8;
        strip(ring(i,t),ring(j,t),t);
      }
      const a=ring(i,PI/2),b=ring(j,PI/2);
      a[1]=b[1]=-.45;
      strip(a,b,PI/2);
    }
    // The wool stops against the bottom riser. Return it under the two
    // sofa rails without an extra seam across the open part of the pit.
    const rug=new T.Shape();
    rug.moveTo(12.01,10.51);
    for(const [x,z] of [[17.994,10.51],[17.994,11.499],[17.605,11.499],
      [17.605,14.001],[17.994,14.001],[17.994,14.99],[12.01,14.99]])rug.lineTo(x,z);
    rug.closePath();
    const weave=new T.ExtrudeGeometry(rug,{depth:.035,bevelEnabled:false});
    weave.rotateX(PI*.5);
    g.add(weave,RUG,0,0,-.415,0);
    // Equal 212 mm rises from the rug. The stone cap has a 15 mm
    // projection and a dark undercut set back from the eased front edge.
    const tread=(top-.415)*.5;
    wall(g,LIMESTONE,17.605,11.499,18.,14.001,-.45,tread-.036,.003,1,2);
    wall(g,LIMESTONE,17.59,11.493,18.,14.007,tread-.036,tread,.004,2,3);
    wall(g,STEEL,17.604,11.508,17.612,13.992,tread-.041,tread-.036);
  }
  // Recesses use the same spun profile as the foyer. Cut the timber and
  // turn the metal on the same circle. The diffuser sits inside the rim.
  const TRIM=26,DIFFUSER=27;
  function downlight(g,sheet,x,y,z,sides,metal=TRIM,lens=DIFFUSER){
    const circle=Array.from({length:sides},(_,j)=>new T.Vector2(cos(j*TAU/sides),sin(j*TAU/sides)));
    const shape=[
      [.074,0,.96],[.073,-.004,.78],[.070,-.006,0],[.056,-.006,-.12],
      [.053,-.004,-.94],[.052,.001,-.81],[.036,.006,-.23],[.033,.005,0]
    ];
    sheet.holes.push(new T.Path(circle.map(v=>new T.Vector2(x+.074*v.x,z+.074*v.y))));
    for(const [j,[r,h,nr]] of shape.entries()){
      const start=g.p.length/3;
      for(const [i,v] of circle.entries()){
        g.point(x+r*v.x,y+h,z+r*v.y,nr*v.x,-sqrt(1-nr*nr),nr*v.y,metal,j);
        if(j){
          const a=start+i,b=start+(i+1)%sides;
          g.i.push(a-sides,b-sides,a,b-sides,b,a);
        }
      }
    }
    const centre=g.p.length/3;
    g.point(x,y+.002,z,0,-1,0,lens,1);
    for(const [i,v] of circle.entries()){
      g.point(x+.033*v.x,y+.005,z+.033*v.y,.18*v.x,-sqrt(1-.18*.18),.18*v.y,lens,1);
      g.i.push(centre,centre+i+1,centre+1+(i+1)%sides);
    }
  }
  function canopy(g,compact){
    const x0=9.085,x1=20.899,z0=8.1,z1=16.88,y=4.465;
    const sheet=new T.Shape([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>new T.Vector2(x,z)));
    // Centre the grid on the closest whole course to the fireplace
    // centreline. Sixteen courses per row, as in the foyer.
    const middle=17.86-45*(1.90/16);
    for(const column of [-1,0,1])for(const row of [-1.5,-.5,.5,1.5]){
      downlight(g,sheet,15+3.1*column,y,middle+1.9*row,compact?16:24);
    }
    const cap=new T.BoxGeometry(x1-x0,.03,z1-z0);
    cap.setIndex(cap.groups.filter(face=>face.materialIndex!==3).flatMap(face=>
      Array.from(cap.index.array.subarray(face.start,face.start+face.count))));
    g.add(cap,CEILING,0,(x0+x1)*.5,y+.015,(z0+z1)*.5);
    g.add(new T.ShapeGeometry(sheet).rotateX(PI/2),CEILING,0,0,y,0);
  }
  function shell(g,compact){
    pitFloor(g);
    // West wall to the ceiling. One uninterrupted, black-framed roof light
    // on the kitchen side, above the roof of the lower space.
    wall(g,LIME,9.106,8.11,9.151,16.877,0,4.478);
    // Butt the three panels together at each side of the lintel.
    // At the south edge the foyer model supplies the rest of the return.
    wall(g,LIME,9.151,8.102,11,8.152,0,3.942);
    wall(g,LIME,19,8.102,20.91,8.152,0,3.942);
    wall(g,LIME,11,8.124,19,8.152,3.571,3.942);
    const {westJamb,eastJamb,lintel}=host.SerraEntryPlan.foyer;
    wall(g,LIME,9.151,16.844,westJamb,16.858,0,lintel);
    wall(g,LIME,eastJamb,16.844,20.87,16.858,0,lintel);
    wall(g,LIME,9.151,16.844,20.87,16.858,lintel,4.465);
    wall(g,LIME,9.151,16.858,11.984,17.13,0,4.36);
    wall(g,LIME,18.016,16.858,20.84,17.13,0,4.36);
    wall(g,LIME,11.984,16.858,18.016,17.13,3.605,4.36);
    canopy(g,compact);
    wall(g,STEEL,9.145,8.105,20.9,8.189,3.925,3.973,.004);
    wall(g,STEEL,9.145,8.105,20.9,8.189,4.429,4.47,.004);
    for(const x of [9.166,20.84])g.box(STEEL,x,4.203,8.148,.042,.494,.094);
    wall(g,SKY,9.169,8.142,20.83,8.161,3.97,4.432);
    // One elevation and one tile grid from the kitchen into the landing.
    // Meet both adjacent timber floors inside their door reveals.
    wall(g,LIMESTONE,9,0,25,8,-.3,.009);
    wall(g,LIMESTONE,7.345,6.286,9,8.10,-.032,.009);
    wall(g,LIME,7.145,6.1,7.355,7.99,0,3.61);
    // Return the same lime plaster around the shared portal. The cedar
    // soffit ends flush with the living room side of the kitchen wall.
    wall(g,LIME,9.086,.1,9.149,6.306,0,3.59);
    wall(g,LIME,9.087,6.306,9.149,7.891,3.008,3.59);
    wall(g,LIME,9.054,7.85,11,7.922,0,3.59);
    wall(g,LIME,10.942,7.922,11,8.102,0,3.571);
    wall(g,CEILING,7.347,6.278,9.14,7.914,2.976,3.022);
    // The oak returns turn the kitchen opening into the two door linings.
    // The steel stops behind the wood. Only their lips show on the edge.
    const turns=compact?1:2;
    for(const z of [6.322,7.844]){
      g.box(STEEL,9.125,1.49,z,.05,2.979,.061,.002);
      g.box(ASH,9.044,1.49,z,.227,2.98,.047,.0025,z<7?14:15,turns);
    }
    g.box(ASH,9.047,2.969,7.083,.232,.046,1.561,.003,18,turns);
    // Two leaves on the plaster. Each has a 5 mm dark lip with 8 mm
    // clear between the boards. The ink continues across the reveal.
    for(const z of [6.828,7.372]){
      g.box(STEEL,7.376,1.69,z,.036,1.8,.536,.002,0,turns);
      g.box(INK,7.396,1.69,z,.004,1.79,.526,.001);
    }
    // A flush timber stop hides the linear source from the approach.
    // Its wash runs down the same plaster as the returns.
    g.box(ASH,7.418,2.952,7.1,.026,.05,1.528,.0016,19,turns);
    g.box(STEEL,7.398,2.966,7.1,.014,.016,1.497,.001);
    g.box(REED,7.3905,2.965,7.1,.001,.008,1.448);
    // Recessed cleat, eased walnut slab, and a thinner underside.
    // Top at 635 mm, 260 mm deep. The foot ring rests on this plane.
    g.box(STEEL,7.359,.603,7.1,.012,.033,1.223,.002);
    g.box(ASH,7.495,.613,7.1,.260,.044,1.278,.004,20,turns);
    g.box(ASH,7.487,.584,7.1,.244,.014,1.244,.002,21,turns);
    landingBowl(g,compact);
    wall(g,LIME,7.32,6.098,7.52,6.305,0,3.61);
    wall(g,LIME,8.62,6.098,9.01,6.305,0,3.61);
    wall(g,LIME,7.515,6.098,8.625,6.305,2.98,3.61);
    // Continuous timber on the four solid returns. Leave the 1.048 m
    // clear width alone. Lap the lining behind the rounded door stops
    // to cover the structural wall even at a grazing angle.
    for(const z of [6.2,8]){
      const side=z<7?1:-1,seed=z<7?10:12;
      const inner=z+side*.137;
      for(const [x,outer,id] of [[7.533,7.353,seed],[8.607,8.947,seed+1]]){
        g.box(ASH,x,1.49,z,.026,2.984,.274,.0024,id,turns);
        // A 2 mm setback leaves a fine line at the joint.
        const edge=x+(x<8?-.008:.008);
        g.box(ASH,(outer+edge)/2,1.49,inner-side*.024,
          abs(outer-edge),2.984,.044,.002,id,turns);
      }
      g.box(ASH,8.07,2.97,z,1.048,.026,.274,.002,16+(z>7?1:0),turns);
    }
    wall(g,ASH,8.565,5.114,8.615,6.1,.011,2.945,.005,3);
    // Only the media door belongs here. B4 carries its own pair of handles.
    g.disc(STEEL,8.55,1.04,5.22,.036,.043,east);
    g.box(STEEL,8.503,1.04,5.22,.061,.022,.022,.005);
    g.box(STEEL,8.48,1.04,5.281,.023,.023,.142,.005);
  }

  // Thin thrown rim, a continuous inner wall and a trimmed foot ring.
  // Only distort the body. Keep the ring in full contact with the shelf.
  function landingBowl(g,compact){
    const profile=[
      [0,4],[37,4],[39,3.7],[40,2.5],[40,1],[41,0],[47,0],[48,1],
      [48,5],[49,6.5],[54,8],[61,10],[70,14],[78,19],[87,26.4],
      [94,33.8],[101,43],[107,53.3],[112,64],[116,75],[120,86],
      [122.6,92],[124,94],[124,95.8],[123,97],[121.6,97.4],
      [120.2,97],[119.3,95.8],[119,94],[116,87],[112,76],[107,65],
      [102,55.5],[95,46],[88,38.4],[80,32.2],[72,27],[64,23],
      [52,19.6],[40,17.8],[26,16.4],[12,16],[0,16]
    ];
    const rings=compact?40:72;
    const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(.00098*r,.000804*y)),rings);
    const {position:p,normal:n}=shape.attributes;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const angle=Math.atan2(x,z);
      const t=Math.min(1,Math.max(0,(y-.007)*14))*Math.min(1,Math.hypot(x,z)*18);
      const s=1.+t*(.011*sin(3*angle+.24)+.0035*cos(7*angle+4*y)+.0023*sin(13*angle+1.5));
      const lift=t*(.0016*sin(angle*2+.64)-.0009*cos(angle*3)+.00039*sin(11*angle));
      p.setXYZ(i,x*s,y+lift,z*s);
    }
    shape.computeVertexNormals();
    // Weld the shading along the duplicate UV seam and both poles.
    const stride=profile.length;
    for(let i=0;i<stride;i++){
      const j=rings*stride+i;
      const face=V(0,0,0).fromBufferAttribute(n,i).add(V(0,0,0).fromBufferAttribute(n,j)).normalize();
      n.setXYZ(i,face.x,face.y,face.z);n.setXYZ(j,face.x,face.y,face.z);
    }
    for(let i=0;i<=rings;i++){
      n.setXYZ(i*stride,0,-1,0);n.setXYZ((i+1)*stride-1,0,1,0);
    }
    g.add(shape,POT,31,7.495,.635,6.713);
    shape.dispose();
  }

  function chimney(g){
    // All centres use the same datum. The recess has real side returns,
    // a steel liner, two rows of burners and a floating basalt shelf.
    const centre=12.5,half=1.22,L=centre-half,R=centre+half;
    for(const [a,b,y,Y] of [[10,L,0,4.466],[R,15,0,4.466],[L,R,0,.44],[L,R,1.17,4.466]])
      wall(g,ROCK,9.131,a,9.951,b,y,Y);
    // The inner returns and the coals are the far stops for the flame
    // integral. Real depth here also sets the masking in a grazing view.
    wall(g,HEARTH,9.33,L,9.43,R,.438,1.178);
    for(const z of [L,R])g.box(HEARTH,9.68,.798,z,.535,.739,.022,.003,1);
    wall(g,HEARTH,9.4,L,9.947,R,1.143,1.171,.004,1);
    wall(g,ROCK,9.925,10.10,10.489,14.9,.295,.438,.014,2);
    wall(g,HEARTH,9.42,L,10.014,R,.435,.463,.005,2);
    wall(g,HEARTH,9.547,L+.17,9.935,R-.17,.46,.49,.006,3);
    // Broken lava rock. Give each row a different start. The facets of
    // the darker front row sit down in the black edge of the burner.
    const coal=random(37185);
    const lump=new T.IcosahedronGeometry(1,0);
    const points=lump.attributes.position;
    for(let j=0;j<6;j++){
      const x=9.597+.057*j;
      let z=L+.212+.028*coal();
      while(z<R-.204){
        const w=.017+.019*coal(),h=.009+.027*coal(),d=.019+.035*coal();
        const dx=x+.021*(coal()-.5),dz=z+.009*coal();
        const phase=coal()*TAU,skew=coal()-.5;
        const id=coal(),t=coal()*.85-.425;
        for(let i=0;i<points.count;i++){
          const a=points.getX(i),b=points.getY(i),c=points.getZ(i);
          const scale=.99+.18*sin(phase+3.5*a-1.1*b+4.3*c);
          const u=w*(a+t*c)*scale,v=d*(c+skew*b)*scale;
          const inv=1/Math.hypot(a/w,b/h,c/d);
          g.i.push(g.p.length/3);
          g.point(dx+u,.488+h*(.53+b*scale),dz+v,a*inv/w,b*inv/h,c*inv/d,CLINKER,id);
        }
        z+=.043+.035*coal();
      }
    }
    lump.dispose();
    // No outlines. There are two 84 mm gaps right through to the stone.
    const width=3.857,gap=.084,panel=(width-2*gap)/3;
    for(const i of [-1,0,1]){
      const z=centre+i*(panel+gap);
      g.box(STEEL,9.967,2.466,z,.035,1.65,panel-.126);
      g.box(LEAFGOLD,10.014,2.458,z,.069,1.939,panel,.003,i+1);
    }
    // Powder-coated stock, returned around the bed. The four adjusting
    // feet terminate at the polished tile, 9 mm above the plan datum.
    for(const x of [9.27,9.76])for(const z of [8.99,9.712]){
      g.box(STEEL,x,.934,z,.032,1.83,.032,.002,31);
      g.disc(STEEL,x,.014,z,.014,.01,up,32);
      for(const y of [.069,1.834]){
        g.disc(STEEL,x+.0166,y,z,.005,.002,east,32);
      }
    }
    for(const y of [.054,1.834]){
      for(const z of [8.99,9.712])g.box(STEEL,9.515,y,z,.458,.029,.032,.002,31);
      for(const x of [9.27,9.76])g.box(STEEL,x,y,9.351,.032,.03,.69,.002,31);
    }
    g.box(STEEL,9.515,.07375,9.351,.458,.0095,.69,.0015,31);
    stackFirewood(g);
  }

  function stackFirewood(g){
    const rng=random(7305),n=20;
    // Fall and settle the cross sections once at build time. Entries
    // give z, y in metres and the count of 2% lateral trims, by row.
    const beds=[
      [9.0773680,0.1512158,0],[9.2121667,0.1437576,0],[9.3514027,0.1459550,0],[9.4901382,0.1409948,0],[9.6235748,0.1420537,0],
      [9.1533445,0.2576118,0],[9.2810666,0.2546851,0],[9.4258638,0.2554817,0],[9.5566814,0.2487634,0],
      [9.0662343,0.3492954,0],[9.2192519,0.3661526,0],[9.3527007,0.3635660,0],[9.5001314,0.3586441,0],[9.6371036,0.3433135,0],
      [9.1352108,0.4541576,0],[9.2865017,0.4714591,0],[9.4281123,0.4581535,0],[9.5782943,0.4545136,0],
      [9.0666674,0.5536959,0],[9.2014790,0.5635722,0],[9.3669398,0.5656161,0],[9.5040879,0.5546794,0],[9.6347042,0.5721155,0],
      [9.1291157,0.6660737,0],[9.2855475,0.6626327,0],[9.4433029,0.6650807,0],[9.5575852,0.6685033,5],
      [9.0648714,0.7808878,0],[9.2090837,0.7623480,0],[9.3593847,0.7634434,0],[9.4994152,0.7778198,0],[9.6372877,0.7561434,0],
      [9.1495600,0.8716197,0],[9.2800005,0.8644449,0],[9.4242249,0.8813351,0],[9.5809109,0.8716353,0],
      [9.0643857,0.9633707,0],[9.2226740,0.9740010,0],[9.3405943,0.9712422,1],[9.5075934,0.9806648,0],[9.6375016,0.9925909,0],
      [9.1346658,1.0563795,0],[9.2746348,1.0803011,0],[9.4146400,1.0696559,0],[9.5654234,1.1002245,0],
      [9.0647426,1.1630431,0],[9.1857659,1.1667817,0],[9.3527682,1.1851653,0],[9.4739309,1.1805368,0],[9.6356660,1.2087329,0],
      [9.1281018,1.2795745,0],[9.2584166,1.2669282,0],[9.4229374,1.3006749,0],[9.5374887,1.2758161,5]
    ];
    for(const [index,[z,y,trims]] of beds.entries()){
      const id=rng(),angle=rng()*TAU,cut=.723+.511*rng();
      const w=(.059+rng()*.004)*pow(.98,trims),h=.063+rng()*.011;
      const profile=[];
      for(let i=0;i<n;i++){
        const t=i*TAU/n;
        const scale=min(.967+.03*rng(),cut/max(.001,cos(t-angle)));
        profile.push({z:w*scale*cos(t),y:h*scale*sin(t)});
      }
      if(index<5)rng(); // bedding offset on the steel base
      // Sharp boundary between exposed end grain and the bark. Carry
      // local end coordinates to the cut face and wrap the side strip.
      const x0=9.235+.026*rng(),x1=9.774+.061*rng();
      for(const side of [-1,1]){
        const start=g.p.length/3,x=side<0?x0:x1;
        g.point(x,y,z,side,0,0,LOG,id,0,0);
        for(let i=0;i<=n;i++){
          const v=profile[i%n],k=start+i+1;
          g.point(x,y+v.y*.939,z+v.z*.939,side,0,0,LOG,id,v.z,v.y);
          if(i)g.i.push(start,side<0?k-1:k,side<0?k:k-1);
        }
      }
      let last;
      for(const [x,r,nx] of [[x0,.939,-.74],[x0+.0038,1,0],[x1-.004,1,0],[x1,.939,.74]]){
        const at=g.p.length/3;
        for(let i=0;i<=n;i++){
          const v=profile[i%n],k=i*TAU/n;
          g.point(x,y+v.y*r,z+v.z*r,nx,sin(k),cos(k),LOG,id,x-x0,i/n);
          if(i&&last!==undefined)g.i.push(last+i-1,at+i-1,at+i,last+i-1,at+i,last+i);
        }
        last=at;
      }
    }
  }

  // Cut a cushion from six gridded panels. Push the broad faces into
  // a shallow crown, pinch the seam and pull the corners out on the scatter
  // cushions. Metric sewing coordinates stay on the foam as it deforms.
  function pad(g,x,y,z,w,h,d,r,yaw,tilt,id,kind,low,roll=0){
    const start=g.p.length,loose=kind===2,seat=kind===0;
    const sample=low?10:20,m=loose?sample+8:low?sample:28;
    const shape=new T.BoxGeometry(2,2,2,m,seat?6:m,seat?m:8);
    const pos=shape.attributes.position,uv=shape.attributes.uv;
    const half=[w*.5,h*.5,d*.5],a=V(),b=V();
    const radius=loose?min(d*.47,r):r;
    function surface(X,Y,Z){
      a.set(X*half[0],Y*half[1],Z*half[2]);
      b.set(0,0,0);
      for(let j=0;j<3;j++){
        const v=a.getComponent(j),edge=half[j]-radius;
        const centre=min(edge,max(-edge,v));
        b.setComponent(j,v-centre);a.setComponent(j,centre);
      }
      b.normalize();a.addScaledVector(b,radius);
      const u=seat?Z:Y;
      const form=max(0,1-X*X)*max(0,1-u*u);
      const edge=min(1-abs(X),1-abs(u));
      const crease=sin(X*21+2*sin(8*u+id)+id)*sin(4*u-X*4)+.43*sin(36*u+X*7+id);
      if(loose){
        const squash=(.59+.67*pow(form,.35))*(1-.18*pow(abs(X),6)*pow(abs(Y),6));
        a.z*=squash;
        a.z+=(.009*crease+.004*sin(32*X+id))*Math.exp(-max(0,edge)*5);
        a.x*=1+.129*Y*Y+.009*sin(12*Y+id);
        a.y*=1+.127*X*X+.013*sin(10*X-id);
        a.y+=.008*X*Y;
        a.z+=.022*Y*Y-.014*X*X;
      }else if(seat){
        a.y+=.017*form+.0026*crease*pow(abs(Z),4);
        a.z+=.0027*sin(21*X+4*Y+id)*pow(abs(Z),5);
      }else{
        a.z+=.023*form+.0038*crease*pow(abs(u),4);
        a.x+=.003*cos(10*Y+id)*X;
        a.y+=.005*sin(4*X+id)*Y;
      }
      return a;
    }
    // The rows crowd towards the edges, where a cushion turns. Spread evenly, a corner got two flats and showed them.
    const crowd=t=>t+.74*(sin(t*PI*.5)-t);
    // The sofa's corners get rows of their own: half of them lie in the last few centimetres that are round.
    const corner=(t,j)=>{
      const c=1-radius/half[j],q=.44;
      if(loose||low||c<.56)return crowd(t);
      const s=abs(t);
      return Math.sign(t)*(s<1-q?s*c/(1-q):c+(s-1+q)/q*(1-c));
    };
    for(let i=0;i<pos.count;i++){
      const X=corner(pos.getX(i),0),Y=corner(pos.getY(i),1),Z=corner(pos.getZ(i),2);
      const v=surface(X,Y,Z);pos.setXYZ(i,v.x,v.y,v.z);
      uv.setXY(i,X,seat?Z:Y);
    }
    shape.computeVertexNormals();
    // Six panels meet along the seams. Share one normal there, so the light rolls over the edge.
    const met=new Map(),nor=shape.attributes.normal,key=i=>Math.round(pos.getX(i)*2e4)+','+Math.round(pos.getY(i)*2e4)+','+Math.round(pos.getZ(i)*2e4);
    for(let i=0;i<pos.count;i++){const k=key(i),v=met.get(k);if(v)v.add(b.fromBufferAttribute(nor,i));else met.set(k,V().fromBufferAttribute(nor,i));}
    for(const v of met.values())v.normalize();
    for(let i=0;i<pos.count;i++){const v=met.get(key(i));nor.setXYZ(i,v.x,v.y,v.z);}
    g.add(shape,CLOTH,id,0,0,0);
    // A continuous cord wraps the gusset. Four little rolls turn each corner.
    const path=[];
    for(let i=0;i<44;i++){
      const t=i*TAU/44,sp=v=>Math.sign(v)*pow(abs(v),.255);
      const X=sp(cos(t)),U=sp(sin(t));
      const v=seat?surface(X,.67,U):surface(X,U,loose?.09:.64);
      path.push(v.clone().multiplyScalar(loose?.992:1));
    }
    line(g,SEAM,path,loose?.0031:.0030,id,low?44:70,5,true);
    turn(g,start,x,y,z,yaw,tilt,roll);
  }

  // The cord is a sequence of rings in the very same cloth as the boxing.
  // Radius and gather are evaluated once per shared corner, including the
  // seam. A separate tube can pass in and out of a cushion when it crowns.
  function bayPad(g,y,z,w,length,depth,tilt,id,back,low){
    const start=g.p.length,n=low?18:28;
    const W=w/2,L=length/2,H=depth/2;
    const section=[[-1,0],[-.78,0],[-.50,0],[-.19,0],[.14,0],[.38,0],
      [.49,-.001],[.515,.0019],[.54,.0026],[.57,.0019],[.60,-.0011],[.73,0],[.87,0],[1,0]];
    const steps=section.length-1;
    const distribute=a=>a*(1.36-.36*a*a);
    cover(g,id,n,back?n:steps,back?steps:n,(v,X,Y,Z,uv)=>{
      const [t,welt]=section[Math.round(((back?Z:Y)+1)*steps/2)];
      const u=distribute(X),b=distribute(back?Y:Z);
      const x=u*W,l=b*L,h=t*H,r=.052;
      const clamp=(a,half)=>min(half-r,max(-half+r,a));
      const cx=clamp(x,W),cl=clamp(l,L),ch=clamp(h,H);
      const dx=x-cx,dl=l-cl,dh=h-ch;
      const scale=(r+welt)/Math.hypot(dx,dl,dh);
      const fill=(1-u*u)*(1-b*b);
      const ripple=sin(24*u+2*sin(6*b)+id)+.56*sin(41*b+5*u+id);
      const gather=.0019*ripple*pow(max(abs(u),abs(b)),5);
      const crown=(back?.021:.014)*max(0,t)*fill;
      const a=cx+dx*scale+u*gather;
      const along=cl+dl*scale+b*gather;
      const normal=ch+dh*scale+crown+gather+.0021*sin(6*u+id)*b*b;
      v.set(a,back?along:normal,back?normal:along);
      // Lay the side panels flat in the cut, even at the rolled edge.
      const extra=(H-h)*.78;
      uv.push(u+(abs(X)===1?Math.sign(X)*extra/W:0),
        b+(abs(back?Y:Z)===1?Math.sign(b)*extra/L:0));
    });
    turn(g,start,0,y,z,0,tilt);
  }
  // Shared vertices around the boxing keep light moving across the folded
  // corners. Local cut coordinates travel with the cloth as the fill expands.
  function cover(g,id,nx,ny,nz,cut){
    const corners=new Int32Array((nx+1)*(ny+1)*(nz+1));
    const p=[],st=[],faces=[],v=V();
    function point(i,j,k){
      const key=(i*(ny+1)+j)*(nz+1)+k;
      if(!corners[key]){
        cut(v,i*2/nx-1,j*2/ny-1,k*2/nz-1,st);
        p.push(v.x,v.y,v.z);
        corners[key]=p.length/3;
      }
      return corners[key]-1;
    }
    function sheet(m,n,at,flip){
      for(let j=0;j<n;j++)for(let i=0;i<m;i++){
        const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
        if(flip)faces.push(a,d,b,d,c,b);
        else faces.push(a,b,d,d,b,c);
      }
    }
    for(const t of [0,1]){
      sheet(nx,ny,(i,j)=>point(i,j,nz*t),!t);
      sheet(ny,nz,(j,k)=>point(nx*t,j,k),!t);
      sheet(nz,nx,(k,i)=>point(i,ny*t,k),!t);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    g.add(geo,CLOTH,id,0,0,0);
  }
  // Roll the fabric onto a support over a short, smooth contact patch.
  function press(t,k){return t<=-k?0:t>=k?t:(t+k)*(t+k)/(4*k)}
  function bolster(g,x,z,w,yaw,back,low,id){
    const half=[w*.5,back ? .210 : .0925,back ? .098 : .393];
    const r=back ? .054 : .048,dir=V(),m=low?12:20;
    const q=new T.Quaternion().setFromEuler(new T.Euler(back?-.111:0,yaw,0,'YXZ'));
    const axis=(t,h)=>Math.sign(t)*(h-r)*min(1,abs(t)*1.44);
    const round=t=>Math.sign(t)*max(0,abs(t)*1.44-1);
    cover(g,id,m,back?m:8,back?8:m,(v,X,Y,Z,uv)=>{
      dir.set(round(X),round(Y),round(Z)).normalize();
      v.set(axis(X,half[0]),axis(Y,half[1]),axis(Z,half[2])).addScaledVector(dir,r);
      const u=v.x/half[0],b=back?v.y/half[1]:v.z/half[2];
      const crown=max(0,1-u*u)*max(0,1-b*b);
      const pleat=.0016*sin(16*u+5*b+id*7)*sin(5*b-2*u);
      if(back){
        v.z+=(.013*crown+.002*Z*Z+pleat*b*b)*max(0,Z);
        v.y+=Y*Y*(.0051*sin(5*u+id*6)+pleat);
        v.x+=.0022*X*sin(5*Y+id*9);
      }else{
        v.y+=max(0,Y)*(.009*crown*(.86+.18*sin(id*8))+.43*pleat-.0043*crown*sin(PI*b));
        v.z+=Z*Z*Z*(.0012*sin(14*u+id*3+2*Y)+pleat);
      }
      uv.push(u,b);
      v.applyQuaternion(q);
      v.x+=x;v.z+=z;
      v.y=back ? .02255+press(.199+v.y,.012):v.y-.07320;
    });
  }

  // Sew two bias-cut faces around a pinched edge. Fill pushes the faces
  // apart, pulls each side in and gathers the linen near the seam.
  function throwPillow(g,low,x,z,w,h,yaw,lean,roll,id){
    const q=new T.Quaternion().setFromEuler(new T.Euler(lean,yaw,roll,'YXZ'));
    const n=low?18:44,thin=id>3,scale=1/sin(1.435);
    const west=yaw>1&&yaw<2,south=yaw>2;
    cover(g,id,thin?n+6:n,n,2,(v,X,Y,Z,uv)=>{
      const u=sin(X*1.435)*scale, b=sin(Y*1.435)*scale;
      const a=max(0,1-u*u),c=max(0,1-b*b);
      const panel=pow(a*c,.515);
      const pinch=pow(abs(u*b),7);
      const gather=sin(19*u+2.4*sin(5*b+id)+8*id);
      const wrinkle=sin(b*14+4*u+id*7)*pow(abs(u),5)+gather*pow(abs(b),4);
      // The gathers live in the filling, just inside the seam, and are gone at the seam itself. A sewn edge under
      // tension is one long clean curve: drawn in at the middle of each side, out at the corners, sunk a little on top.
      const swell=(thin ? .102 : .118)*panel*(1-.150*wrinkle);
      const sink=.017*Math.exp(-6*u*u)*max(0,b)*max(0,b);
      v.x=w*.50*u*(1+.082*b*b-.052*pinch)+.0022*sin(2.6*b+id);
      v.y=h*.50*b*(1+.094*u*u-.050*pinch)+.0026*sin(2.9*u-4*id)-sink;
      v.z=Z*(.0034+swell)+.010*b*b-.013*u*u+.004*b*sin(2.2*u+3*id);
      uv.push(u,b);
      v.applyQuaternion(q);
      v.x+=x;v.z+=z;
      const dropped=h*.455+v.y-.76*roll*u*w*.5*max(0,-b);
      // Leave a small slope under compression to prevent the seam from
      // doubling back on itself under a tilted corner.
      v.y=.02140+.031*(dropped+.056)+.969*press(dropped-.004,.018);
      // Use the inclined, crowned face of the supporting module as a
      // stop. Keep a sewing allowance for the discretised fabric.
      const dz=abs(v.z-12.75),end=west&&dz>1.278;
      const s=west?(end?(dz-1.555)/.267:(dz-.849*Math.round(dz/.849))/.417):
        ((v.x-12.19)/.8194-Math.floor((v.x-12.19)/.8194)-.5)*2;
      const t=(v.y-.233)/.210;
      const front=.1019+.0127*max(0,1-s*s)*max(0,1-t*t)+(.22155-v.y)*.1115;
      if(west){
        const plane=12.302+front;
        v.x=plane+press(v.x-plane,.017);
      }else{
        const plane=10.792+front;
        const depth=south?25.5-v.z:v.z;
        v.z=plane+press(depth-plane,.017);
        if(south)v.z=25.5-v.z;
      }
    });
  }
  function seating(g,low){
    const rng=random(890),P=PI*.5;
    // Base sits on the wool at -415 mm. Close the corners against the
    // long rails, leaving a two millimetre reveal on each return.
    for(const [x,z,w,d] of [[15,11.018,5.89,.914],[15,14.482,5.89,.914],[12.51,12.75,.91,2.546]]){
      g.box(STEEL,x,-.3765,z,w-.086,.0765,d-.088,.009);
      g.box(CLOTH,x,-.252,z,w,.172,d,.025,rng(),2);
    }
    for(const [x,z,w,d] of [[15,10.613,5.90,.126],[15,14.887,5.90,.126],[12.118,12.75,.136,4.144]]){
      g.box(CLOTH,x,.07925,z,w,.4895,d,.033,rng(),3);
    }
    for(const side of [1,-1]){
      const yaw=side===1?0:PI,z=12.75-side*1.675;
      for(let j=0;j<7;j++){
        const x=12.19+(j+.5)*.8194;
        bolster(g,x,z,.813,yaw,false,low,rng());
        bolster(g,x,12.75-side*1.958,.808,yaw,true,low,rng());
      }
      bolster(g,12.302,12.75-side*1.555,.534,P,true,low,rng());
    }
    for(let j=-1;j<=1;j++){
      const z=12.75+j*.849;
      bolster(g,12.585,z,.839,P,false,low,rng());
      bolster(g,12.302,z,.834,P,true,low,rng());
    }
    for(const cfg of [
      [12.513,13.966,.423,.428,1.50,-.224,.105,1.17],
      [12.515,13.502,.411,.420,1.42,-.28,-.12,2.44],
      [12.504,12.495,.69,.303,1.61,-.241,.045,3.28],
      [12.512,11.33,.446,.456,1.44,-.267,-.08,1.69],
      [12.933,10.994,.444,.396,.197,-.35,.147,2.04],
      [16.423,11.005,.489,.478,-.194,-.25,-.177,1.959],
      [17.485,11.003,.462,.434,-.048,-.185,-.188,2.67],
      [14.624,14.495,.50,.465,2.997,-.283,-.027,1.63],
      [16.509,14.495,.445,.426,3.00,-.207,-.093,2.09]
    ])throwPillow(g,low,...cfg);
  }
  function tea(g){
    const X=15.4,Z=12.75,H=-.071;
    for(const dx of [-.924,.924]){
      g.box(ASH,X+dx,-.357,Z,.129,.116,1.126,.006,.6+dx*.13);
    }
    g.box(ASH,X,H-.114,Z,2.3,.228,1.334,.014,.34,4);
    // Through tenons. Carry the short-grain cuts around both corners.
    for(const side of [-1,1])for(const end of [-1,1])for(let i=0;i<3;i++){
      g.box(ASH,X+side*1.15,H-.044-i*.067,Z+end*.597,.004,.029,.105,.001,2+i*.2);
    }
    const tx=14.864,tz=12.731;
    g.box(POT,tx,H+.0165,tz,.689,.033,.62,.006,.24);
    for(const sd of [-1,1]){
      g.box(STEEL,tx+sd*.338,H+.0485,tz,.013,.031,.62,.002);
      g.box(STEEL,tx,H+.0485,tz+sd*.3035,.663,.031,.013,.002);
    }
    const x=tx-.128,z=tz+.011,b=H+.033;
    // Turn the spout back in on itself so there is an open, rolled lip
    // even from the seat nearest to the iron pot.
    lathe(g,POT,x,b,z,[[0,0],[.089,0],[.114,.016],[.139,.05],[.144,.09],[.133,.126],[.101,.153],[.083,.16],[0,.16]],.55,56);
    lathe(g,STEEL,x,b,z,[[0,.16],[.09,.16],[.09,.164],[.084,.166],[.081,.17],[.056,.174],[.032,.176],[0,.176]],.16,48);
    lathe(g,POT,x,b,z,[[0,.176],[.013,.176],[.012,.183],[.022,.192],[.021,.196],[.012,.199],[0,.2]],.42);
    const bail=[V(x,b+.121,z-.121),V(x,b+.219,z-.127),V(x,b+.322,z-.079),V(x,b+.347,z),V(x,b+.322,z+.079),V(x,b+.219,z+.126),V(x,b+.121,z+.121)];
    line(g,STEEL,bail,.008,.73,52,12);
    // The cane wraps the central arc of the iron bail. Use its tangent as
    // the ring axis to keep the fibres in contact along the curved grip.
    const arc=new T.CatmullRomCurve3(bail);
    for(let i=-13;i<=13;i++){
      const t=.5+.0097*i,c=arc.getPointAt(t);
      g.disc(STEEL,c.x,c.y,c.z,.0109,.0053,arc.getTangentAt(t),i%12===0?13:12);
    }
    for(const s of [-1,1])rod(g,STEEL,V(x,b+.129,z+s*.118),V(x,b+.129,z+s*.14),.015,.013,.7,24);
    const start=g.p.length;
    lathe(g,POT,0,0,0,[[0,0],[.043,0],[.038,.045],[.026,.107],[.022,.14],
      [.023,.148],[.022,.15],[.018,.15],[.016,.141],[.017,.11],[.023,.077],[0,.068]],.45,32);
    turn(g,start,x+.082,b+.057,z+.073,.839,.658,0);

    for(const side of [-1,1]){
      const xx=tx+.149,zz=tz+side*.11;
      lathe(g,CHINA,xx,b,zz,[[0,0],[.034,0],[.037,.002],[.037,.009],[.035,.011],
        [.039,.014],[.049,.019],[.057,.027],[.063,.039],[.067,.054],[.069,.077],
        [.067,.093],[.066,.099],[.064,.101],[.061,.101],[.059,.099],[.06,.093],
        [.061,.076],[.058,.052],[.049,.034],[.036,.027],[0,.024]],.2,56);
      lathe(g,TEA,xx,b,zz,[[.0613,.0766],[.0602,.0753],[.0583,.075],[0,.075]],0,52);
    }
    for(let i=0;i<2;i++){
      const s=g.p.length,h=H+.0035+.05*i;
      g.box(PAPER,0,.0215,0,.328,.036,.41,.001,.32);
      for(const y of [0,.043])g.box(PAPER,0,y,0,.338,.007,.42,.002,i+1);
      g.box(PAPER,0,.022,-.209,.338,.048,.009,.004,i+1,3);
      if(i)g.box(PAPER,.170,.018,-.165,.067,.0014,.016,.0004,3);
      turn(g,s,15.976,h,12.784,i?.082:-.052);
    }
  }
  // Each roll advances by the same material length on every row. Solve
  // its tangent amplitude for the gathered width between the carriers.
  // The headings pinch in pairs and relax into long waves at the hem.
  function linen(g,compact,kind,left,right,count,seed,lined){
    const rows=compact?14:24,steps=compact?12:20,cols=count*steps;
    const shape=new T.PlaneGeometry(1,1,cols,rows);
    const {position:p,uv}=shape.attributes;
    const width=right-left,pitch=width/count,span=pitch*(lined?1.69:1.362);
    const step=span/steps,spin=new Float64Array(steps);
    for(let j=0;j<=rows;j++){
      const t=j/rows,f=t*t*(3-2*t);
      const pinch=(lined?.112:.072)-(lined?.546:.256)*pow(1-t,7);
      // End points stay plumb. Only the middle runners wander.
      const edge=i=>{
        const shift=.129*sin(1.46*i+seed)+.049*sin(3.24*i+seed)+
          .122*f*sin(.71*i+seed)+.109*sin(t*5.1)*sin(i*.91);
        const limit=lined?.227:.139;
        return i===0?left:i===count?right:left+pitch*(i+limit*Math.tanh(shift/limit));
      };
      const trough=k=>k===0||k===count?0:.0105*sin(k*.89+seed)+.007*f*cos(k*1.47-.6);
      for(let i=0;i<count;i++){
        let x=edge(i),z=(lined?.401:.218)+trough(i);
        const rise=trough(i+1)-trough(i),runX=edge(i+1)-x;
        const angle=Math.atan2(rise,runX);
        const w=Math.hypot(runX,rise),phase=seed+i*1.82;
        const curl=pinch+.108*sin(phase+2.1*f)+.082*cos(t*4.7+phase);
        const base=j*(cols+1)+i*steps;
        for(let k=0;k<steps;k++){
          const a=TAU*(k+.5)/steps;
          spin[k]=sin(a)+curl*sin(2*a)+.043*sin(3*a)*sin(phase);
        }
        // Start from the small angle approximation of projected length.
        let gain=2*sqrt(1.-w/span);
        for(let n=0;n<4;n++){
          let run=0,delta=0;
          for(const v of spin){run+=cos(v*gain);delta+=v*sin(v*gain)}
          gain+=(run-w/step)/delta;
        }
        for(let k=0;k<=steps;k++){
          const q=i+k/steps;
          const tail=(.0027+.00137*cos(q*TAU)+.00187*sin(seed+q*3.6))*pow(t,8);
          const y=3.554-3.535*t+tail;
          p.setXYZ(base+k,x,y,z);
          uv.setXY(base+k,span*q,3.535*(1-t));
          if(k<steps){x+=step*cos(spin[k]*gain+angle);z+=step*sin(spin[k]*gain+angle)}
        }
      }
    }
    shape.computeVertexNormals();g.add(shape,kind,seed,0,0,0);
    // Turn the weighted bottom edge under the face. Keep the same UV
    // distance through the rolled hem instead of a strip of solid colour.
    const lip=lined?.0026:.00145,stepsBack=compact?3:5;
    const nx=shape.attributes.normal,base=g.p.length/3;
    for(let j=0;j<=stepsBack;j++){
      const a=j*PI/stepsBack;
      for(let k=0;k<=cols;k++){
        const at=rows*(cols+1)+k;
        const x=nx.getX(at),z=nx.getZ(at),r=1/Math.hypot(x,z);
        const back=lip*(cos(a)-1)*r;
        g.point(p.getX(at)+back*x,p.getY(at)-lip*sin(a),p.getZ(at)+back*z,
          x*cos(a)*r,-sin(a),z*cos(a)*r,kind,seed,uv.getX(at),-a*lip);
        if(j&&k){
          const h=base+j*(cols+1)+k,l=h-cols-1;
          g.i.push(l-1,h-1,l,h-1,h,l);
        }
      }
    }
  }

  function breakfast(g,compact){
    // A soft apron of daylight from the three light wells.
    for(let i=0;i<3;i++)g.box(SKY,13.5+2*i,3.712,5.5,1.19,.013,1.19,0,1);
    // Meet on one straight line behind the middle mullion.
    linen(g,compact,SCREEN,10.389,17,30,1.9,false);
    linen(g,compact,SCREEN,17,23.611,30,4.1,false);
  }

  function plants(g,mini,low){
    const rng=random(6143),X=10.142,Z=15.955;
    // A turned bowl with a separate foot, rolled rim and interior shoulder.
    lathe(g,POT,X,.009,Z,[[0,0],[.275,0],[.279,.003],[.28,.018],[.297,.024],
      [.353,.041],[.418,.068],[.466,.095],[.505,.128],[.534,.166],[.551,.209],
      [.56,.246],[.558,.276],[.552,.298],[.541,.319],[.531,.331],[.53,.337],
      [.534,.343],[.533,.348],[.526,.352],[.514,.353],[.505,.349],[.501,.342],
      [.504,.33],[.514,.311],[.519,.29],[.49,.25],[0,.228]],.84,low?64:108);
    // A continuous bed dips into the vessel. Smooth humps share a surface
    // so that the roots and pebbles can use the same height as the green.
    const ground=random(8188),rings=low?25:40,around=low?80:140;
    const lobes=[];
    for(let i=0;i<21;i++){
      const d=.45*sqrt(ground()),a=i*2.399;
      lobes.push([d*cos(a),d*sin(a),.024+.045*ground(),.006+.021*ground()]);
    }
    function bed(x,z){
      let h=0;
      for(const [u,v,r,w] of lobes){
        const l=r*Math.exp(-((x-u)**2+1.3*(z-v)**2)/w);
        h=.5*(l+h+sqrt((l-h)**2+.000004));
      }
      return .349-.049*pow(Math.hypot(x,z)/.506,5)+h+
        .004*sin(33*x-9*z)*cos(31*z+7*x)+.0016*sin(89*x+74*z);
    }
    const pot=g.p.length/3;
    for(let j=0;j<=rings;j++)for(let i=0;i<(j?around:1);i++){
      const a=i*TAU/around,d=.519*j/rings,x=d*cos(a),z=d*sin(a);
      const h=bed(x,z),j0=pot+1+(j-1)*around,k=j0+i,l=j0+(i+1)%around;
      const n=V(bed(x-.005,z)-bed(x+.005,z),.01,bed(x,z-.005)-bed(x,z+.005)).normalize();
      g.point(X+x,h,Z+z,n.x,n.y,n.z,MOSS,4+h,x,z);
      if(j===1)g.i.push(pot,l,k);
      if(j>1)g.i.push(k-around,l,k,k-around,l-around,l);
    }
    // Isolated gravel pockets, with small chips nested against a larger stone.
    for(const [cx,cz,r,count] of [[.237,-.248,.050,6],[-.178,.152,.033,4],[-.312,-.167,.029,3]]){
      for(let j=0;j<count;j++){
        const a=j*2.4+.7*ground(),w=j?r*(.19+.32*ground()):r;
        const dist=j?r*.84+w:0,x=cx+dist*cos(a),z=cz+dist*sin(a);
        pebble(g,MOSS,X+x,bed(x,z)-w*.28,Z+z,w,w*.78,w*1.22,5+ground(),low?1:2);
      }
    }
    // Short shoots with pinned bases break up the edge between rock and moss.
    for(let i=0;i<(low?24:48);i++){
      const t=i*2.399,r=.177+.276*ground(),x=cos(t)*r,z=sin(t)*r;
      for(let j=0;j<6;j++){
        const a=2.4*j+t,m=cos(a),n=sin(a),h=.011+.022*ground();
        const v=g.p.length/3,w=.0016+.0017*ground(),tint=6+ground();
        for(const [side,dy,dx] of [[0,-.006,0],[-1,h*.65,h*.33],[0,h,h],[1,h*.65,h*.33]]){
          g.point(X+x+dx*m-side*n*w,bed(x,z)+dy,Z+z+dx*n+side*m*w,-m,.77,-n,MOSS,tint);
        }
        g.i.push(v,v+1,v+2,v,v+2,v+3);
      }
    }
    // Two dropped leaves conform to the bed rather than hovering over it.
    for(const [x,z,yaw,r] of [[.101,.259,.57,.062],[-.284,-.027,2.56,.047]]){
      const leaf=g.p.length/3;
      for(let j=-1;j<=14;j++){
        const a=yaw+(j-7)*.24,w=j<0?0:r*(j%2?1:.35)*(1-.012*(j-7)**2);
        const u=x+w*cos(a),v=z+w*sin(a);
        g.point(X+u,bed(u,v)+.003+(j%2?.002:0),Z+v,0,1,0,LEAF,.53,j%2,w/r);
        if(j>0)g.i.push(leaf,leaf+j+1,leaf+j);
      }
    }
    // Keep the independent shohin on the coffee table at its original seed.
    for(let i=0;i<104*4;i++)rng();
    const start=g.p.length;
    const forks=host.SerraFoyer.maple(g,true,3313,true);
    const bud=V(),normal=V();
    let ring=0;
    for(let i=start;i<g.p.length;i+=3){
      const x=g.p[i]-10.807,y=g.p[i+1]-.268,z=g.p[i+2]-18.342;
      const k=i/3*4,bark=g.a[k]===10;
      g.a[k]=bark?BARK:LEAF;
      const u=g.a[k+2],v=g.a[k+3];
      const rootDrop=y<.25&&bark?.063*u*u*min(1,Math.hypot(x,z)*4):0;
      g.p[i]=X+.86*z+.381*x-.068*y+.095*sin(3.21*y);
      g.p[i+1]=.344+y*.925-rootDrop;
      g.p[i+2]=Z-.735*x+.36*z+.064*y+.075*sin(3.82*y);
      // Inverse transpose of the bend, including the changing lean at each fork.
      const nx=g.n[i],nz=g.n[i+2],det=.381*.36+.735*.86;
      const a=(.36*nx+.735*nz)/det,c=(.381*nz-.86*nx)/det;
      const b=(g.n[i+1]-a*(-.068+.095*3.21*cos(3.21*y))-c*(.064+.075*3.82*cos(3.82*y)))/.925;
      normal.set(a,b,c).normalize().toArray(g.n,i);
      if(bark){
        if(y<1.44){
          const ridge=.0024*(1-y/1.44)*(cos(5*TAU*v+6*u)+.46*sin(9*TAU*v-11*u));
          g.p[i]+=ridge*normal.x;g.p[i+2]+=ridge*normal.z;
        }
        if(u===1&&v<1){
          if(!v){ring=0;bud.set(0,0,0);}
          bud.x+=g.p[i];bud.y+=g.p[i+1];bud.z+=g.p[i+2];ring++;
        }
      }else if(v<-.1&&ring){
        g.p[i]=bud.x/ring;g.p[i+1]=bud.y/ring;g.p[i+2]=bud.z/ring;
      }
    }
    host.SerraFoyerNiwa.joinForks(g,forks);
    for(const {first,sides,steps,reach} of forks)
      for(let k=first;k<first+(steps+1)*(sides+1);k++)g.a[4*k+2]*=reach;
    // Umbrella plant beside the steel store. Run each leaflet from its
    // petiole to the tip and roll the margins down from the central vein.
    const bx=10.19,bz=8.692;
    const randomLeaf=random(4702);
    lathe(g,POT,bx,.009,bz,[[0,0],[.157,0],[.162,.004],[.163,.016],
      [.183,.026],[.207,.058],[.23,.126],[.236,.213],[.232,.246],
      [.219,.283],[.207,.301],[.205,.309],[.203,.313],[.194,.313],
      [.189,.31],[.19,.302],[.194,.284],[.191,.248],[0,.24]],.3,low?40:72);
    g.disc(MOSS,bx,.286,bz,.192,.027);
    for(let i=0;i<33;i++){
      const a=i*2.4,r=.139*sqrt(randomLeaf());
      pebble(g,MOSS,bx+r*cos(a),.299,bz+r*sin(a),.029+randomLeaf()*.014,
        .008+.019*randomLeaf(),.034,randomLeaf()*.65,0);
    }
    function leaflet(base,angle,len,scale,bend,seed){
      const n=low?5:8,at=g.p.length/3,ca=cos(angle),sa=sin(angle);
      const span=.213*len,roll=.56*seed-.28;
      for(let j=0;j<=n;j++){
        const t=j/n,w=span*pow(abs(sin(PI*pow(t,1.27))),.7)+.00025;
        const dx=t*len,dz=roll*t*dx*.33;
        const rise=len*(t*scale-t*t*bend);
        for(let i=-2;i<=2;i++){
          const v=i*.5,side=dz+v*w;
          const y=rise+w*(v*roll-abs(v)*.32-v*v*.105);
          const slope=scale-2*t*bend,lateral=roll-.48*Math.sign(i);
          const k=g.p.length/3;
          g.point(base.x+ca*dx-sa*side,base.y+y,base.z+sa*dx+ca*side,
            -ca*slope+sa*lateral,1,-sa*slope-ca*lateral,LEAF,2+seed,v,t);
          if(j&&i>-2)g.i.push(k-6,k-5,k,k-6,k,k-1);
        }
      }
    }
    for(let j=0;j<8;j++){
      const a=2.4*j,d=.121+.147*randomLeaf();
      const root=V(bx+.057*cos(a),.286,bz+.057*sin(a));
      const elbow=V(bx+d*.69*cos(a)-.043,.715+j*.037,bz+d*.699*sin(a));
      const tip=V(bx+d*cos(a),.959+j*.064-.38*d,bz+d*sin(a));
      rod(g,BARK,root,elbow,.013,.007,.79,9);
      rod(g,BARK,elbow,tip,.007,.004,.79,8);
      for(let k=0;k<6;k++){
        const h=k*.2,t=a+2.4*k,base=elbow.clone().lerp(tip,h);
        const reach=.056+.068*randomLeaf();
        const head=base.clone().add(V(reach*cos(t),.056+randomLeaf()*.07,reach*sin(t)));
        rod(g,BARK,base,head,.0037,.0016,.69,6);
        const tilt=.13+randomLeaf()*.54;
        for(let i=0;i<7;i++){
          const b=t+i*TAU/7+.194*randomLeaf(),u=.099+.057*randomLeaf();
          const length=u*(.88+.12*cos(b-t));
          leaflet(head,b,length,.57+.36*randomLeaf(),tilt+.346+.34*randomLeaf(),randomLeaf()*.998);
        }
      }
    }

    // A shohin pine on the table. Bent leader, exposed roots and three
    // distinct tiers of short needles. Keep an open gap under each arm.
    const px=15.498,pz=12.508,py=-.071;
    lathe(mini,POT,px,py,pz,[[0,0],[.1,0],[.108,.017],[.14,.033],[.151,.061],[.152,.079],[.139,.083],[.133,.069],[0,.056]],.32,48);
    pebble(mini,MOSS,px,py+.065,pz,.135,.032,.135,.56,2);
    for(let j=0;j<21;j++){
      const r=.105*sqrt(rng()),a=j*2.38;
      pebble(mini,MOSS,px+r*cos(a),py+.081,pz+r*sin(a),.024,.008+rng()*.009,.026,.12+.7*rng(),1);
    }
    const origin=V(px,py+.077,pz);
    const pt=(u,v,h)=>origin.clone().add(V(u,h,v));
    const lead=[origin,pt(.008,.027,.036),pt(.012,.049,.079),pt(.028,.016,.143),pt(.023,-.035,.18),pt(.008,-.012,.237),pt(-.016,.042,.286)];
    const limb=(path,size,tip)=>{
      const curve=new T.CatmullRomCurve3(path),n=15;
      const tube=new T.TubeGeometry(curve,n,1,9);
      const p=tube.attributes.position,a=V();
      for(let i=0;i<=n;i++){
        const v=curve.getPointAt(i/n),r=size+(tip-size)*i/n;
        for(let j=0;j<=9;j++){
          const ix=i*10+j;a.fromBufferAttribute(p,ix).lerp(v,1-r);p.setXYZ(ix,a.x,a.y,a.z);
        }
      }
      tube.computeVertexNormals();mini.add(tube,BARK,.5,0,0,0);
    };
    limb(lead,.022,.006);
    for(let i=0;i<5;i++)limb([lead[1],pt(.035*cos(i*1.3),.037*sin(i*1.3),.011),pt(.081*cos(i*1.3),.085*sin(i*1.3),.001)],.011,.003);
    for(const [root,u,v,h,w] of [[2,-.044,.167,.138,.091],[3,.061,-.116,.231,.108],[5,-.027,.082,.26,.093],[6,.011,.025,.316,.124]]){
      const centre=pt(u,v,h),elbow=centre.clone().lerp(lead[root],.38).add(V(0,-.032,0));
      limb([lead[root],elbow,centre],.011,.004);
      // Short woody shoots, each with a fan of pointed needles. Anchor
      // both basal points to the stem and lift the tips into the light.
      const shoots=low?19:32,needles=low?14:19;
      for(let i=0;i<shoots;i++){
        const r=sqrt((i+.22)/shoots),a=i*2.399;
        const bud=centre.clone().add(V(cos(a)*r*w*.637,(1-r*r)*.027-.014+rng()*.017,sin(a)*r*w));
        rod(mini,BARK,centre,bud,.0031,.0015,.42,5);
        const green=rng()*.44+.16;
        for(let j=0;j<needles;j++){
          const k=j*2.399,d=a+k,reach=sqrt((j+.27)/needles);
          const dx=.032*reach*cos(d)+.012*cos(a);
          const dz=.037*reach*sin(d)+.014*sin(a);
          const dy=.007+.037*(1.-reach*reach)+.009*rng();
          const width=low?.0037:.0023;
          const cx=-sin(d)*width,cz=cos(d)*width;
          const index=mini.p.length/3,tint=2+green+.3*rng();
          const needle=(t,side,glow)=>mini.point(bud.x+dx*t+side*cx,bud.y+dy*t+.019*t*(1-t),bud.z+dz*t+side*cz,
            cos(d)*.6,.78,sin(d)*.6,MOSS,tint,side,glow);
          needle(0,0,0);needle(.32,-1,.36);needle(.32,1,.36);needle(1,0,1);
          mini.i.push(index,index+1,index+2,index+2,index+1,index+3);
        }
      }

    }
  }
  // The measured upper surface of the felt is 33.5 mm above datum.
  // Everything in the window bay, including the spun metal, stands on it.
  function windowBay(g,low){
    const felt=.0335, X=20.215,Z=14.972;
    const ring=low?44:72;
    g.box(RUG,19.836,.02125,12.42,1.697,.0245,6.67,.011,1,3);
    // Local y runs up the grain. Clip the lower end of an inclined
    // member horizontally before turning the complete piece into place.
    function stile(a,b,w,d,r,id,onRug=false){
      const v=b.clone().sub(a),mid=b.clone().lerp(a,.5);
      const axis=v.clone().normalize(),start=g.p.length;
      g.box(ASH,0,0,0,w,v.length(),d,r,id,low?2:3);
      const spin=new T.Quaternion().setFromUnitVectors(up,axis);
      const q=V();
      for(let i=start;i<g.p.length;i+=3){
        const j=i/3*4;
        q.fromArray(g.p,i);
        if(onRug&&q.y<-.1)q.y+=q.z*axis.z/axis.y;
        g.a[j+2]=q.y;
        g.a[j+3]=q.x+q.z*.73;
        q.applyQuaternion(spin).add(mid).toArray(g.p,i);
        q.fromArray(g.n,i).applyQuaternion(spin).toArray(g.n,i);
      }
    }
    // A split folding frame, brass ferrules and a leather sling. Keep
    // the two diagonal rails next to one another at the pivot.
    for(const [x,z,yaw] of [[19.88,10.034,-.454],[19.81,13.9,-2.496]]){
      const start=g.p.length;
      const f=(.395+.389)/(.395+.389+.223+.31);
      const hinge=.548*f,hz=-.395+.618*f;
      for(const side of [-1,1]){
        const inner=side*.375,outer=side*.421;
        stile(V(outer,0,-.395),V(outer,.548,.223),.042,.054,.010,.92,true);
        stile(V(inner,0,.389),V(inner,.548,-.31),.044,.054,.010,.80,true);
        stile(V(side*.393,.299,-.247),V(side*.393,.899,-.532),.045,.045,.008,.71);
        stile(V(side*.398,.563,-.422),V(side*.398,.563,.31),.093,.049,.017,.215);
        g.disc(STEEL,side*.4,hinge,hz,.011,.109,east,1);
        g.disc(STEEL,side*.446,hinge,hz,.023,.009,east,2);
        g.disc(STEEL,side*.452,hinge,hz,.013,.004,east,1);
        g.disc(STEEL,side*.4544,hinge,hz,.006,.002,east,1);
        g.box(STEEL,side*.4555,hinge,hz,.0004,.0016,.008,0,3);
        for(const [Y,W] of [[.315,-.256],[.552,-.37]]){
          g.disc(STEEL,side*.409,Y,W,.008,.019,east,2);
        }
      }
      for(const [Y,W] of [[.211,-.226],[.251,.283]]){
        stile(V(-.351,Y,W),V(.351,Y,W),.038,.038,.007,.61);
      }
      for(const side of [-1,1]){
        const beam=.337*side;
        stile(V(beam,.211,-.252),V(beam,.251,.313),.03,.036,.006,.66);
        // Bronze spacers tie the seat's lower rail into both scissor legs.
        for(const [j,y,depth] of [[.421,.217,-.395+.618*.217/.548],[.375,.235,.389-.699*.235/.548]])
          g.disc(STEEL,side*(.337+j)/2,y,depth,.015,j-.337+.008,east,2);
      }
      for(const [Y,W] of [[.874,-.517],[.504,-.358]]){
        stile(V(-.388,Y,W),V(.388,Y,W),.048,.034,.007,.55);
      }
      const t=g.p.length;
      g.box(CLOTH,0,0,0,.69,.403,.012,.005,.03);
      turn(g,t,0,.687,-.410,0,-.38);
      const belt=g.p.length;
      g.box(CLOTH,0,0,0,.646,.011,.545,.005,.03);
      turn(g,belt,0,.2617,.03,0,-.077);
      bayPad(g,.341,.057,.693,.725,.146,-.077,1.116,false,low);
      bayPad(g,.631,-.299,.699,.534,.161,-.337,2.17,true,low);
      turn(g,start,x,felt,z,yaw);
    }
    // Ottoman with a recessed stretcher, aligned with the south chair.
    const a=g.p.length;
    for(const i of [-1,1])for(const j of [-1,1])
      stile(V(.291*i,0,.19*j),V(.291*i,.218,.19*j),.036,.036,.006,.56,true);
    g.box(ASH,0,.216,0,.637,.026,.433,.009,.46,2);
    bayPad(g,.299,0,.716,.513,.155,0,1.82,false,low);
    turn(g,a,19.49,felt,12.917,-2.496);
    // Turned pedestal and a slim brass lip. The tea, foot and saucer
    // are separate profiles. No coincident liquid surface under the china.
    const tx=20.19,tz=11.959;
    lathe(g,STEEL,tx,felt,tz,[[0,0],[.205,0],[.209,.004],[.207,.012],[.2,.017],
      [.16,.039],[.128,.071],[.092,.147],[.063,.251],[.056,.325],[.062,.366],[.091,.402],[.125,.415],[0,.415]],3,ring);
    lathe(g,STEEL,tx,.448,tz,[[0,0],[.338,0],[.368,.009],[.377,.015],[.379,.02],[.379,.031],[.376,.037],[.348,.037],[0,.037]],4,ring);
    lathe(g,STEEL,tx,.469,tz,[[.3788,0],[.3797,.001],[.3797,.004],[.3789,.005]],1,ring);
    g.box(PAPER,20.231,.501,11.987,.201,.028,.26,.002,1.48);
    for(const y of [.486,.516])g.box(STEEL,20.23,y,11.987,.21,.002,.266,.0008,5);
    g.box(STEEL,20.128,.501,11.987,.007,.031,.265,.002,5,2);
    // Foil waves wrap an unprinted moon. The bookmark exits the page block.
    g.disc(STEEL,20.242,.51732,11.949,.012,.00045,up,1);
    for(let i=0;i<4;i++){
      const wave=[];
      for(let j=0;j<=16;j++){
        const t=j/16;
        wave.push(V(20.181+t*.103,.51722,11.97+i*.005+.005*sin(8*t+.23*i)));
      }
      line(g,STEEL,wave,.00064,1,18,5);
    }
    g.box(STEEL,20.165,.499,12.134,.011,.0009,.042,0,1);
    const cx=19.997,cz=11.8;
    lathe(g,CHINA,cx,.485,cz,[[0,0],[.055,0],[.091,.012],[.091,.014],[.085,.016],[.064,.009],[.048,.006],[0,.006]],0,ring);
    lathe(g,CHINA,cx,.491,cz,[[0,0],[.032,0],[.033,.007],[.045,.012],[.052,.029],[.053,.063],[.05,.075],[.047,.076],[.045,.074],[.048,.061],[.046,.032],[.039,.019],[0,.015]],0,ring);
    g.disc(TEA,cx,.548,cz,.0472,.002);
    // The lamp's paper follows a near-ellipsoid held between two turned
    // collars. Each course of bamboo draws the sheet in slightly.
    lathe(g,STEEL,X,felt,Z,[[0,0],[.173,0],[.18,.003],[.18,.014],[.177,.018],[.164,.021],[.044,.025],[.024,.037],[.018,.062],[0,.062]],3,ring);
    g.disc(STEEL,X,.522,Z,.011,.874,up,2);
    g.disc(STEEL,X,.099,Z,.016,.026,up,1);
    g.disc(STEEL,X,.914,Z,.016,.051,up,1);
    const y0=.944,span=.517,profile=[],courses=24,m=low?2:3;
    for(let j=0;j<=courses*m;j++){
      const u=j/(courses*m),v=(u-.5)*2;
      const r=.254*sqrt(1-.953*v*v)-.0011*cos(TAU*j/m);
      profile.push([r,span*u]);
    }
    lathe(g,REED,X,y0,Z,profile,0,ring);
    for(const [y,dir] of [[y0,-1],[y0+span,1]]){
      lathe(g,STEEL,X,y,Z,[[0,dir*.011],[.051,dir*.011],[.057,dir*.008],
        [.059,dir*.002],[.059,-dir*.001],[.056,-dir*.002]],2,ring);
    }
    g.disc(STEEL,X,1.476,Z,.014,.011,up,1);
  }

  function create(RU,compact,field){
    const root=new T.Group();
    root.position.set(-30,0,-24);root.name='Living | red sun';
    const room=new Batch(),fire=new Batch(),sofa=new Batch(),table=new Batch(),plantsA=new Batch(),
      bay=new Batch(),bar=new Batch();
    shell(room,compact);chimney(fire);seating(sofa,compact);tea(table);plants(plantsA,table,compact);
    windowBay(bay,compact);breakfast(bar,compact);
    const uniforms={cut:RU.uCutY,field:{value:field},progress:{value:0},landing:{value:0},kitchen:{value:0},uDining:RU.uDining,seconds:{value:0}};
    const material=host.SerraLivingFinish(uniforms,compact,{sofa,table,plantsA,bay,bar});
    host.SerraDrape.apply(material,{rules:[['k==8.',.30,1.]],light:[-.45,.8,.25]});
    for(const [b,name] of [[room,'Limestone and cedar'],[fire,'Hearth and three panels'],[sofa,'Indigo U'],
      [table,'Tea and pine'],[plantsA,'Maples'],[bay,'Window seats'],[bar,'Linen and light wells']]){
      root.add(b.mesh(material,name));
    }
    for(const m of root.children.slice())for(const [kinds,look] of [[[RUG],'rug'],[[MOSS],'moss']]){
      const pile=host.SerraPile.grow(m,{kinds,look,low:compact,reach:[7.,12.],...(look==='moss'?{rise:.009,cell:.0045}:{rise:.0085,cell:.0038,tint:[1.17,1.15,1.13],carve:`diamonds(pileAt.xz)`,
        // The woven diamonds become a hand-carved pattern: the pile is cut shorter along each line.
        extra:`float diamonds(vec2 at){
          vec2 uv=at-vec2(15.4,12.75);
          vec2 q=abs(fract(vec2(uv.x+uv.y,uv.x-uv.y)*4.5)-.5);
          float m=max(q.x,q.y),w=max(.024,1.2*fwidth(uv.x)*4.5);
          float line=max(1.-smoothstep(w*.5,w,abs(m-.333)),.85*(1.-smoothstep(w*.5,w,abs(m-.235))));
          return 1.-.44*line;
        }`})});
      if(pile)root.add(pile);
    }
    return {root,update(s,living,kitchen,t){
      uniforms.landing.value=host.SerraSurvey.progress('landing',s);
      uniforms.progress.value=living;uniforms.kitchen.value=kitchen;uniforms.seconds.value=t;
    }};
  }
  // The guest rooms use the same joinery, pillow construction and ceramics.
  host.SerraLiving={create,tools:{linen,wall,rod,line,lathe,turn,pebble,pad,downlight}};
})(globalThis);
