// K1. The same plan, in metres, drives the drawing and the walk.
(function(host){
  'use strict';
  const T=host.THREE,{Batch}=host.SerraEntry;
  const {wall,rod,line,turn}=host.SerraLiving.tools;
  const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0),east=V(1,0,0);
  const {PI,sin,cos,abs,pow}=Math,TAU=2*PI;
  const plan=host.SerraKitchenPlan;
  const ASH=0,INK=1,STONE=2,BRONZE=3,GLASS=4,HALO=5,NICHE=6,CLAY=7,
    BARK=8,CAP=9,LEAF=11,WOOL=12,SOFFIT=13,HOB=14,LINER=15,TAP=16,FRAME=17,RAIL=18,DRAPE=19,
    BEZEL=20,OPAL=21,PATINA=22,CORD=23,TRAY=24,GLAZE=25,DRINK=26,RIND=27;
  const path=points=>points.map(([a,b])=>new T.Vector2(a,b));

  // Use the same 148 mm spun recess as the living room. Keep the centre
  // of the ceiling clear of the three roof lights and both hanging lamps.
  const firstCourse=143,firstRow=17.86-firstCourse*.11875;
  function ceiling(g,compact){
    const sh=new T.Shape(path([[9,0],[25,0],[25,8],[19,8],[19,8.124],[11,8.124],[11,8],[9,8]]));
    for(const x of [13.5,15.5,17.5]){
      // The structural opening has a 600 mm half span. Finish each face
      // 16 mm inside it, with mitre-free butt joints all the way up.
      const r=.584,t=.016,b=3.5722,h=3.963-b;
      sh.holes.push(new T.Path(path([[x-r,5.5-r],[x+r,5.5-r],[x+r,5.5+r],[x-r,5.5+r]])));
      for(const side of [-1,1]){
        g.box(SOFFIT,x+(r+t/2)*side,b+h/2,5.5,t,h,2*(r+t),0,1);
        g.box(SOFFIT,x,b+h/2,5.5+(r+t/2)*side,2*r,h,t,0,1);
      }
    }
    for(const row of [0,1,2,3]){
      const xs=row===0||row===3?[10.18,11.9,15,18.1,21.2,24.3]:[10.18,24.3];
      for(const x of xs)host.SerraLiving.tools.downlight(g,sh,x,3.571,firstRow+1.9*row,compact?16:24,BEZEL,OPAL);
    }
    g.add(new T.ShapeGeometry(sh).rotateX(PI/2),SOFFIT,0,0,3.571,0);
    // Two tracks under the cedar. The shorter returns finish on the
    // wall beyond the glass. The western stack clears the tall ash door.
    g.box(INK,17,3.562,.275,13.326,.018,.167);
    for(const [l,r,n,phase] of host.SerraSurvey.diningDrapes){
      g.box(INK,.5*(l+r),3.562,.486,r-l+.014,.018,.198);
      host.SerraLiving.tools.linen(g,compact,DRAPE,l,r,n,phase,true);
    }
    // Cast both lights from one profile and share the patina shader.
    pendant(g,compact,plan.island);
    pendant(g,compact,host.SerraDiningPlan.lamp);
  }

  // Two turned strain reliefs and a channel extrusion. The opal strip
  // is set back one millimetre inside the bronze returns at each edge.
  function pendant(g,compact,[x,z]){
    const sides=compact?16:32;
    const [,,h,span]=host.SerraDiningPlan.lamp;
    // Match all circles at the cord seats, including their angular phase.
    // Normalize the open ends of each profile before interpolation.
    function fitting(kind,u,y,points,grade){
      const part=new T.LatheGeometry(path(points),sides);
      part.normalizeNormals();
      g.add(part,kind,grade,u,y,z);
    }
    for(const side of [-1,1]){
      const u=x+side*1.32;
      fitting(PATINA,u,3.571,[[.006,-.039],[.011,-.039],[.012,-.037],
        [.012,-.022],[.033,-.022],[.037,-.019],[.037,0]],.68);
      const collar=h+.037;
      fitting(PATINA,u,collar,[[.018,0],[.018,.004],[.016,.006],
        [.012,.006],[.012,.031],[.011,.033],[.006,.033]],1.08);
      fitting(CORD,u,0,[[.006,collar+.033],[.006,3.532]],1);
      // End cap and the return framing the luminous strip.
      g.box(PATINA,x+side*(span*.5-.005),h,z,.01,.074,.074,.0017,.78,2);
      g.box(PATINA,x,h,z+side*.031,span-.02,.074,.012,.0018,1,2);
    }
    g.box(PATINA,x,h+.005,z,span-.02,.064,.05,.0012,.79,2);
    g.box(HALO,x,h-.0315,z,span-.024,.009,.048,.0014,1.53,2);
  }

  function wallUnit(g,compact){
    const [x,z,X,Z]=plan.fronts;
    const leaf=compact?1:2, back=X-.024, seam=.0018;
    const left=z+.024, right=Z-.024, ovenA=1.811, ovenB=2.591, nicheEnd=4.946;
    // Five wide banks with the same grain running through each course.
    // All the light lines here are actual gaps between eased front edges.
    const face=(a,b,y,h,seed)=>wall(g,ASH,back,a+seam,X,b-seam,y+seam,h-seam,.0017,seed,leaf);
    const banks=[left,ovenA,ovenB,(ovenB+nicheEnd)/2,nicheEnd,right];
    wall(g,INK,x,left,back-.001,right,.086,.889);
    wall(g,INK,x,left,back-.001,right,2.021,3.57);
    wall(g,INK,x,left,back-.001,ovenB,.889,2.021);
    wall(g,INK,x,nicheEnd,back-.001,right,.889,2.021);
    wall(g,INK,x,left,X-.081,right,.009,.086,.001);
    for(let i=0;i<banks.length-1;i++){
      const a=banks[i],b=banks[i+1];
      face(a,b,2.021,3.56,1.32);
      // The oven stack has a shorter lower drawer and a separate vent.
      if(i===1){face(a,b,.087,.726,4.31);continue}
      face(a,b,.087,.474,4.31);
      face(a,b,.474,.866,3.27);
      if(i===0||i===4)face(a,b,.916,2.021,2.876);
    }
    // A shallow brass grip channel runs at worktop level. Return the lip
    // into the shadow below the stone and stop it at the black ovens.
    for(const [a,b] of [[left,ovenA-.002],[ovenB+.002,right]]){
      wall(g,BRONZE,back-.001,a,X-.017,b,.866,.889,.001,1.3);
      wall(g,BRONZE,X-.017,a,X-.005,b,.883,.889,.001,1.42);
    }
    for(const [a,b] of [[left,ovenA-.002],[nicheEnd+.002,right]])
      wall(g,BRONZE,back-.001,a,X-.002,b,.889,.916,.0017,1.13,leaf);
    // Grain returns in depth on the outer gables, with a separate dark
    // vertical lining around the passage. Keep its clear opening intact.
    wall(g,ASH,x,z,X,left,.009,3.56,.0018,12.5,leaf);
    wall(g,ASH,x,right,X,Z,.009,3.56,.0018,14.67,leaf);
    wall(g,SOFFIT,9.149,Z,9.193,7.851,2.995,3.571,.0018,1,leaf);
    wall(g,ASH,9.149,Z,9.193,6.348,.009,2.995,.0018,22.76,leaf);
    wall(g,ASH,9.149,7.821,9.193,7.851,.009,2.995,.0018,21.46,leaf);
    wall(g,ASH,9.149,6.348,9.193,7.821,2.946,2.995,.0018,1.76,leaf);
    // Ivory tile, a flush induction surface and a concealed extractor.
    wall(g,NICHE,9.164,ovenB,9.233,nicheEnd,.927,1.992);
    wall(g,NICHE,9.233,ovenB,9.801,2.615,.927,1.992,.002);
    wall(g,ASH,9.233,4.922,X,nicheEnd,.927,1.992,.0018,12.41,leaf);
    wall(g,NICHE,9.164,ovenB,9.858,nicheEnd,.889,.927,.0025,0,leaf);
    wall(g,ASH,9.164,ovenB,X,nicheEnd,1.992,2.021,.0018,1.921,leaf);
    wall(g,BRONZE,9.321,2.733,9.754,3.795,1.973,1.992,.004,.272);
    for(let j=0;j<8;j++)g.box(INK,9.379+j*.039,1.9705,3.267,.025,.005,.801);
    wall(g,HALO,9.28,2.64,9.31,4.907,1.983,1.992,.004,1.51);
    wall(g,HOB,9.302,2.616,9.728,3.702,.925,.939,.005);
    for(const z of [2.892,3.419]){
      const ring=new T.TorusGeometry(.138,.00095,4,48).rotateX(PI/2);
      g.add(ring,BRONZE,.528,9.499,.939,z);
    }
    // Slot between the short drawer and oven door for the cooling fan.
    for(let i=0;i<3;i++)
      wall(g,BRONZE,back-.001,1.844,X-.005,2.558,.73+.006*i,.733+.006*i,.0007,.6);
    // Recessed double oven. Actual collars stand clear of the glass.
    for(const h of [.75,1.388]){
      wall(g,INK,9.817,1.813,9.849,2.588,h,h+.631,.005);
      wall(g,GLASS,9.849,1.821,9.857,2.58,h+.019,h+.618,.002,h);
      g.box(BRONZE,9.8625,h+.493,2.201,.011,.005,.758,.001,.21);
      for(const a of [-1,1]){
        g.box(INK,9.88025,h+.462,2.201+a*.295,.0465,.021,.022,.003);
        g.disc(BRONZE,9.863,h+.551,2.201+a*.24,.027,.012,east,.22);
        g.disc(INK,9.873,h+.551,2.201+a*.24,.023,.008,east);
        g.box(BRONZE,9.878,h+.563,2.201+a*.24,.002,.016,.002,0,1.);
      }
      g.box(BRONZE,9.916,h+.462,2.201,.025,.026,.689,.005,1.18,leaf);
      g.box(BRONZE,9.8535,h+.01,2.2,.009,.011,.757,.001,.713);
      for(let j=0;j<3;j++)g.box(HALO,9.858,h+.548,2.141+.019*j,.002,.004,.008,0,.41);
    }
  }

  // Two pieces on the cool end of the ledge, clear of the induction zone.
  function condiments(g,compact){
    const {oil,salt}=plan.condiments;
    function spin([x,z],kind,id,base,profile){
      const start=g.p.length;
      wheel(g,kind,id,compact?24:40,profile);
      turn(g,start,x,.927+base,z,0);
    }
    spin(oil,CLAY,1,0,[[0,0],[.046,0],[.055,.004],[.059,.012],[.059,.131],
      [.057,.144],[.049,.158],[.028,.178],[.023,.191],[.021,.225],
      [.024,.227],[.024,.232],[.022,.234],[0,.234]]);
    spin(oil,CAP,1,.234,[[0,0],[.018,0],[.019,.016],[.018,.019],[0,.019]]);
    spin(salt,CLAY,0,0,[[0,0],[.053,0],[.057,.003],[.058,.009],[.073,.021],
      [.078,.035],[.078,.08],[.076,.083],[0,.083]]);
    spin(salt,CAP,.82,.083,[[0,0],[.074,0],[.078,.003],[.078,.011],
      [.075,.014],[.016,.017],[.014,.029],[.011,.031],[0,.031]]);
  }

  // Cut two 45 degree joints and turn the long faces down at each end.
  // Retain the rounded sink aperture and front arris from the extrusion.
  // Use that very same edge loop for the two legs so the mitres stay shut.
  function waterfall(g,slab,x,w){
    const {position:p,normal:n}=slab.attributes,half=w/2,bevel=.0026;
    const ends=[];
    const point=(q,normal)=>g.point(...q,...normal,STONE);
    for(let i=0;i<p.count;i+=3){
      const side=[],top=[],normals=[];
      for(let j=i;j<i+3;j++){
        const a=p.getX(j),b=p.getY(j),z=p.getZ(j);
        const s=abs(a-x)>half-.004?Math.sign(a-x):0;
        const dx=half-(.931-b)-bevel;
        side.push(s);
        top.push([s?x+s*dx:a,b,z]);
        normals.push([n.getX(j),n.getY(j),n.getZ(j)]);
      }
      if(side[0]&&side[0]===side[1]&&side[1]===side[2])continue;
      for(let j=0;j<3;j++){
        const k=(j+1)%3;
        g.i.push(g.p.length/3);point(top[j],normals[j]);
        if(side[j]&&side[k]===side[j])ends.push([side[j],top[j],top[k],normals[j],normals[k]]);
      }
    }
    // Downstand profile matches the edge thickness. Only the outer and
    // inner corners have a tiny flat cut. The seating side has a hairline
    // at the diagonal joint. The underside meets the finished floor.
    for(const [s,a,b,na,nb] of ends){
      const bend=v=>[v[0]+s*bevel,v[1]-bevel,v[2]];
      const foot=v=>[v[0]+s*bevel,.009,v[2]];
      const turn=m=>[s*m[1],0,m[2]];
      const cut=m=>[s*m[1]*Math.SQRT1_2,m[1]*Math.SQRT1_2,m[2]];
      const face=(a,b,c,d,m,t)=>{
        const j=g.p.length/3;
        point(b,t);point(a,m);point(c,m);point(d,t);
        g.i.push(j,j+1,j+2,j,j+2,j+3);
      };
      face(a,b,bend(a),bend(b),cut(na),cut(nb));
      face(bend(a),bend(b),foot(a),foot(b),turn(na),turn(nb));
      const j=g.p.length/3,down=[0,-1,0];
      point(foot(b),down);point(foot(a),down);
      point([x+s*(half-.032),.009,plan.island[1]],down);
      g.i.push(j,j+1,j+2);
    }
  }

  // The long runs of the pressed bowl and the waste share one set of
  // rings. Follow each corner out onto the flat before turning again.
  function basin(g,compact){
    const [x,z,w,d]=plan.sink,steps=compact?4:7,span=compact?6:10;
    const count=4*(steps+span);
    const first=g.p.length/3;
    for(const [inset,r,y,ny] of [
      [-.016,.051,.867,1],[-.0005,.035,.867,1],[.0025,.032,.866,.74],
      [.004,.0305,.863,.11],[.009,.0255,.723,.035],[.010,.0245,.716,.32],
      [.014,.0205,.709,.74],[.021,.0135,.705,.949],[.029,.012,.704,1],
      [.042,.012,.703,1]]){
      const start=g.p.length/3,hx=w/2-inset-r,hz=d/2-inset-r;
      const nx=Math.sqrt(1-ny*ny);
      function point(u,v,a,b){
        g.point(x+u,y,z+v,-nx*a,ny,-nx*b,LINER,0);
      }
      for(let i=0;i<4;i++){
        const u=i===0||i===3?hx:-hx,v=i<2?hz:-hz;
        for(let j=0;j<=steps;j++){
          const a=(i+j/steps)*PI*.5,c=cos(a),s=sin(a);
          point(u+r*c,v+r*s,c,s);
        }
        const a=(i+1)*PI*.5,c=cos(a),s=sin(a);
        for(let j=1;j<span;j++){
          const f=1-2*j/span;
          point(u*(i%2?1:f)+r*c,v*(i%2?f:1)+r*s,c,s);
        }
      }
      if(start!==first)bridge(g,start-count,count);
    }
    // Pitch the floor to the exact ring of the waste. Keep its polygon
    // and the strainer identical at either level of detail.
    for(let i=0;i<count;i++){
      const a=i*TAU/count;
      g.point(x+.054*cos(a),.689,z+.054*sin(a),0,1,0,LINER,0);
    }
    bridge(g,g.p.length/3-2*count,count);
    return count;
  }

  // Rows run around the tube in a right-handed frame, with the last
  // sample joined to the first. Never stack two samples on the seam.
  function bridge(g,start,n){
    for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n;
      g.i.push(a,a+n,b,b,a+n,b+n);
    }
  }

  function sinkSet(g,compact){
    const wasteSides=basin(g,compact);
    const {x,base,outlet,deck,bend,radius,mouth,arm,reach}=plan.mixer;
    const sides=compact?16:28,arcs=compact?18:36;
    const waste=plan.sink[1],y=deck+.079;
    // Spin the stepped shoulders around either the upright or the control
    // axis. Keep hard rings independent for the highlights at each joint.
    function spin(k,id,cx,cy,cz,path,side=false,n=sides){
      for(let j=1;j<path.length;j++){
        const [r0,h0]=path[j-1],[r1,h1]=path[j];
        const len=Math.hypot(r1-r0,h1-h0),t=(h1-h0)/len,b=(r0-r1)/len;
        const start=g.p.length/3;
        for(const [r,h] of [path[j-1],path[j]])for(let i=0;i<n;i++){
          const a=i*TAU/n,c=cos(a),s=sin(a);
          if(side){
            const [u,v]=arm;
            g.point(cx+h*u+c*r*v,cy-r*s,cz+h*v-c*r*u,
              b*u+t*c*v,-t*s,b*v-t*c*u,k,id,h);
          }else g.point(cx+c*r,cy+h,cz+s*r,t*c,b,t*s,k,id,h);
        }
        bridge(g,start,n);
      }
    }
    // The drain trim rolls down into a dark basket with a raised cap.
    const drain=(id,p)=>spin(LINER,id,x,0,waste,p,false,wasteSides);
    drain(1,[[.054,.689],[.052,.69],[.042,.69],[.038,.687],[.037,.674],[.032,.672]]);
    g.disc(LINER,x,.671,waste,.035,.002,up,2);
    drain(.8,[[.026,.672],[.027,.684],[.026,.686],[.021,.687],[.005,.687]]);
    g.disc(LINER,x,.686,waste,.005,.002,up,.8);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      rod(g,LINER,V(x+.025*cos(a),.678,waste+.025*sin(a)),
        V(x+.039*cos(a),.678,waste+.039*sin(a)),.0014,.0014,.75,6);
    }
    const stem=(id,p)=>spin(TAP,id,x,deck,base,p);
    stem(.31,[[.039,0],[.039,.0015],[.037,.002]]);
    stem(1,[[.037,.002],[.039,.003],[.039,.006],[.037,.008],[.032,.008],
      [.032,.153],[.031,.155],[.019,.155]]);
    stem(.38,[[.019,.155],[.019,.157],[.0175,.157]]);
    // At each end of the elbow the tangent is vertical. The cross
    // section stays circular from the swivel to the pull-out sleeve.
    function ring(angle,h){
      const s=sin(angle),c=cos(angle),z=base+radius*(c-1);
      for(let i=0;i<sides;i++){
        const a=i*TAU/sides,u=cos(a),v=sin(a);
        g.point(x+.0175*u,h+.0175*s*v,z+.0175*c*v,u,s*v,c*v,TAP,.94,(angle===0?h:bend)-deck+radius*angle);
      }
    }
    ring(0,deck+.157);
    for(let i=0;i<=arcs;i++){
      const a=PI*i/arcs;
      ring(a,bend+radius*sin(a));
      bridge(g,g.p.length/3-2*sides,sides);
    }
    const jet=(id,p)=>spin(TAP,id,x,mouth,outlet,p);
    jet(.28,[[.016,.049],[.016,.053],[.0175,.053]]);
    jet(.99,[[.012,.003],[.012,0],[.0185,0],[.020,.0015],[.020,.048],[.0185,.049],[.016,.049]]);
    g.disc(TAP,x,mouth+.004,outlet,.012,.002,up,.09);
    const control=(id,p)=>spin(TAP,id,x,y,base,p,true);
    control(.87,[[.023,.021],[.023,.061],[.022,.063],[.019,.063]]);
    control(.26,[[.019,.063],[.019,.065]]);
    control(1,[[.019,.065],[.024,.065],[.025,.066],[.025,reach-.002],[.023,reach],[.018,reach],[.017,reach-.001]]);
    const mid=t=>V(x+arm[0]*t,y,base+arm[1]*t);
    rod(g,TAP,mid(reach-.003),mid(reach-.001),.017,.017,.62,sides);
    const pin=mid(reach-.018);
    rod(g,TAP,pin.clone().addScaledVector(up,.021),pin.clone().addScaledVector(up,.146),.006,.0055,1,compact?10:16);
  }

  function counter(g,compact){
    const [x,z,w,d]=plan.island,[sx,sz,sw,sd]=plan.sink;
    const e=.0035,L=x-w*.5,R=x+w*.5,A=z-d*.5,B=z+d*.5;
    // Extrude the slab around a through hole, then form the basin from
    // bent sheet below the lip. The inside of the sink stays hollow.
    const shape=new T.Shape(path([[L+e,-B+e],[R-e,-B+e],[R-e,-A-e],[L+e,-A-e]]));
    const hole=new T.Path(),a=sx-sw/2-e,b=sx+sw/2+e,u=-sz-sd/2-e,v=-sz+sd/2+e,r=.037;
    hole.moveTo(a+r,u);hole.lineTo(b-r,u);hole.quadraticCurveTo(b,u,b,u+r);
    hole.lineTo(b,v-r);hole.quadraticCurveTo(b,v,b-r,v);
    hole.lineTo(a+r,v);hole.quadraticCurveTo(a,v,a,v-r);
    hole.lineTo(a,u+r);hole.quadraticCurveTo(a,u,a+r,u);
    shape.holes.push(hole);
    const slab=new T.ExtrudeGeometry(shape,{depth:.064-2*e,bevelThickness:e,bevelSize:e,bevelSegments:2,curveSegments:5});
    waterfall(g,slab.rotateX(-PI/2).translate(0,.867+e,0),x,w);
    // The toe kick and drawer bank stop 34 cm short of the seating edge.
    wall(g,INK,L+.09,A+.124,R-.09,B-.406,.009,.089,.002);
    wall(g,INK,L+.09,A+.083,R-.09,B-.386,.089,.662);
    // Support the slab around the actual basin. From the working side
    // the eye must be able to see past the lip all the way to the waste.
    const left=sx-sw*.5-.033,right=sx+sw*.5+.033;
    wall(g,INK,L+.09,A+.083,left,B-.386,.662,.864);
    wall(g,INK,right,A+.083,R-.09,B-.386,.662,.864);
    wall(g,INK,left,A+.083,right,sz-sd*.5-.032,.662,.864);
    wall(g,INK,left,sz+sd*.5+.032,right,B-.386,.662,.864);
    wall(g,INK,L+.09,A+.069,R-.09,A+.083,.83,.867,.002);
    wall(g,INK,L+.09,B-.417,R-.09,B-.386,.864,.867,.002);
    // Align a wide false front with the sink and the waste. On the
    // stool side the long veneer leaves cover a 342 mm knee recess.
    const board=compact?1:2;
    const seats=[L+.09,13.18,14.82,R-.09];
    for(let i=0;i<3;i++)
      wall(g,ASH,seats[i]+.0018,B-.386,seats[i+1]-.0018,B-.342,.092,.865,.0018,5.612,board);
    const doors=[L+.09,sx-sw*.5-.08,sx+sw*.5+.08,14.368,15.417,R-.09];
    const courses=[.092,.351,.618,.83];
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)
      wall(g,ASH,doors[i]+.0018,A+.049,doors[i+1]-.0018,A+.083,courses[j]+.0018,courses[j+1]-.0018,.00165,6.3+.793*j,board);
    for(const a of [L+.066,R-.09])wall(g,ASH,a,A+.049,a+.024,B-.342,.089,.865,.0018,13.3,board);
    g.box(HALO,x,.86,4.688,w-.211,.012,.024,.003,.72);
    sinkSet(g,compact);
  }

  // Turn a continuous profile from foot to lip and down into the hollow.
  // A single vertex at the pole avoids crumpled triangles on the axis.
  function wheel(g,kind,id,n,profile,beak=false){
    let prev;
    for(let j=0;j<profile.length;j++){
      const [r,h]=profile[j],loop=[];
      const direction=k=>{
        const [x,y]=profile[k], [X,Y]=profile[k+1];
        const m=Math.hypot(X-x,Y-y);
        return [(Y-y)/m,(x-X)/m];
      };
      const [a,b]=direction(Math.max(0,j-1)),[c,d]=direction(Math.min(j,profile.length-2));
      const m=Math.hypot(a+c,b+d)||1;
      for(let i=0;i<(r?n:1);i++){
        const u=sin(i*TAU/n),v=cos(i*TAU/n);
        const lift=beak?pow(Math.max(0,-u),12)*pow(Math.max(0,(h-.146)/.046),2):0;
        loop.push(g.p.length/3);
        if(r)g.point(u*r-.027*lift,h+.007*lift,v*r,u*(a+c)/m,(b+d)/m,v*(a+c)/m,kind,id,u*r,v*r);
        else g.point(0,h,0,0,j?1:-1,0,kind,id,0,0);
      }
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        if(prev.length>1)g.i.push(prev[i],prev[k],loop[i]??loop[0]);
        if(loop.length>1)g.i.push(prev[k]??prev[0],loop[k],loop[i]);
      }
      prev=loop;
    }
  }

  // Separate the rough clay foot, fired glaze and pooled iron at the rim.
  function coffee(g,compact){
    const {centre:[cx,cz],settings,radius:r}=plan.service;
    const n=compact?24:40,base=.952;
    const start=g.p.length;
    wheel(g,TRAY,1,compact?44:80,[[0,.005],[.185,.005],[.187,0],[.214,0],
      [.218,.003],[.22,.007],[r-.012,.009],[r-.004,.012],[r,.019],[r,.041],
      [r-.002,.044],[r-.007,.044],[r-.009,.041],[r-.009,.029],[r-.013,.023],
      [r-.019,.021],[0,.021]]);
    turn(g,start,cx,.931,cz,0);
    for(const [j,[x,z,a]] of settings.entries()){
      const begin=g.p.length, jug=j===2;
      const grip=points=>line(g,GLAZE,points.map(([u,h])=>V(u,h,0)),
        jug?.0059:.0046,jug?2:1,compact?11:21,compact?6:10);
      if(!jug){
        wheel(g,GLAZE,0,n,[[0,.002],[.034,.002],[.035,0],[.04,0],[.041,.002],
          [.061,.007],[.073,.012],[.074,.014],[.073,.016],[.067,.016],[.054,.011],
          [.036,.008],[0,.008]]);
        wheel(g,GLAZE,1,n,[[0,.011],[.026,.011],[.027,.008],[.032,.008],
          [.033,.013],[.039,.016],[.042,.022],[.045,.041],[.048,.083],[.05,.095],
          [.049,.098],[.046,.098],[.045,.096],[.044,.084],[.041,.043],
          [.037,.027],[.03,.021],[0,.019]]);
        grip([[.045,.084],[.059,.09],[.072,.085],[.076,.072],
          [.072,.052],[.06,.04],[.042,.038]]);
        wheel(g,DRINK,j,n,[[0,.073],[.041,.073],[.0436,.074],[.0436,.075],
          [.041,.074],[0,.074]]);
      }else{
        wheel(g,GLAZE,2,compact?28:48,[[0,.005],[.039,.005],[.04,0],[.053,0],
          [.054,.004],[.064,.012],[.072,.03],[.074,.053],[.071,.077],
          [.062,.108],[.052,.128],[.047,.145],[.046,.161],[.048,.176],[.053,.19],
          [.052,.192],[.048,.192],[.043,.176],[.041,.159],[.041,.145],[.048,.124],
          [.056,.104],[.063,.076],[.066,.049],[.061,.028],[.05,.015],[.041,.011],[0,.011]],true);
        grip([[.045,.171],[.069,.184],[.088,.18],[.098,.166],
          [.101,.14],[.096,.115],[.084,.092],[.068,.077]]);
        wheel(g,DRINK,2,n,[[0,.107],[.055,.107],[.055,.109],[.053,.108],[0,.108]]);
      }
      turn(g,begin,x,base,z,a);
    }
  }

  function yuzu(g,compact){
    const [x,z]=plan.bowl,steps=compact?36:72;
    const inside=[[0,.036],[.065,.039],[.128,.053],[.18,.075],[.211,.097],
      [.229,.124],[.238,.147]];
    const foot=g.p.length;
    wheel(g,TRAY,2,steps,[[0,.004],[.082,.004],[.084,0],[.096,0],[.101,.003],
      [.104,.011],[.108,.019],[.153,.036],[.191,.054],[.222,.081],[.239,.111],
      [.248,.135],[.25,.144],[.249,.147],[.246,.148],[.24,.148],...inside.slice().reverse()]);
    turn(g,foot,x,.931,z,0);
    // Evaluate the actual polygonal bowl, including the chord between
    // adjacent spokes. Settle each citrus against the inner slope.
    function height(u,v){
      const angle=Math.atan2(u,v)*steps/TAU;
      const r=Math.hypot(u,v)*cos((angle-Math.floor(angle)-.5)*TAU/steps)/cos(PI/steps);
      for(let i=1;i<inside.length;i++){
        const [a,b]=inside[i-1],[c,d]=inside[i];
        if(r<=c)return .931+b+(d-b)*(r-a)/(c-a);
      }
      return .931;
    }
    // Contact solver results for the three supporting fruit. Offsets in
    // plan, centre height above the plan and second offset in metres.
    const crown=compact?[.0382902,1.1149935,.0258905]:[.0377384,1.116894,.0245923];
    for(let j=0;j<9;j++){
      const a=(j-.5)*TAU/7+.604;
      const rad=j===0||j===8?0:.153;
      const u=j===8?crown[0]:rad*cos(a),v=j===8?crown[2]:rad*sin(a);
      const r=j?.0642+.00132*sin(j*11.7):.052;
      const start=g.p.length, lat=compact?12:28;
      const profile=Array.from({length:lat+1},(_,i)=>{
        const b=(i/lat-.5)*PI;
        const s=sin(b),dip=Math.max(0,1-pow(cos(b)/.30,2));           // the stem sits in a dimple
        return [i&&i<lat?r*cos(b):0,r*(.98*s-.056*pow(s,13)-(s>0?.052*dip*dip:0))];
      });
      wheel(g,RIND,j,compact?18:52,profile);
      for(let k=start;k<g.p.length;k+=3){
        const theta=Math.atan2(g.p[k+2],g.p[k]);
        const band=1+.012*cos(7*theta+j)+.01*sin(3*theta+j);
        g.p[k]*=band;g.p[k+2]*=band;
      }
      turn(g,start,0,0,0,a,j&&j<8?.44*sin(j*1.54):0,j&&j<8?.32*cos(j*2.03):0);
      let h=-Infinity;
      for(let k=start;k<g.p.length;k+=3){
        const s=g.p[k]+u,t=g.p[k+2]+v;
        h=Math.max(h,height(s,t)-g.p[k+1]);
      }
      if(j===8)h=crown[1];
      if(j){
        const stem=g.p.length;
        // What is left of the stem on a picked yuzu is a dry green star, five points wide, and the cut end in its middle.
        const seat=.872*r,hub=g.p.length/3;
        g.point(0,seat+.0021,0,0,1,0,LEAF,9,0,0);
        for(let i=0;i<20;i++){
          const q=TAU*i/20,point=pow(.5+.5*cos(5*q+j),1.6),w=.0041+.0049*point;
          g.point(w*sin(q),seat+.0009+.0011*point,w*cos(q),.45*sin(q),.85,.45*cos(q),LEAF,9,point,1);
        }
        for(let i=0;i<20;i++)g.i.push(hub,hub+1+i,hub+1+(i+1)%20);
        rod(g,LEAF,V(0,seat+.001,0),V(.0004,seat+.0044,.0003),.0019,.0017,9,8);
        turn(g,stem,0,0,0,a,j<7?.44*sin(j*1.54):0,j<7?.32*cos(j*2.03):0);
      }
      turn(g,start,x+u,h,z+v,0);
      if(j===8){
        for(const [k,yaw] of [2.12,-.47,4.01].entries()){
          const begin=g.p.length;
          const stemEnd=V(.003,.012,.016);
          rod(g,BARK,V(0,0,0),stemEnd,.0019,.0011,.8,7);
          const leaf=new T.PlaneGeometry(1,1,compact?4:8,compact?8:16);
          const {position:p,uv}=leaf.attributes;
          for(let i=0;i<p.count;i++){
            const t=uv.getY(i),s=uv.getX(i)*2-1;
            const w=(.001+.021*pow(Math.max(0,sin(PI*t)),.82))*s;
            p.setXYZ(i,.003+w+.013*sin(t*3.1),.012+.019*sin(t*3.8)-.004*t-.36*abs(w)+.23*w*sin(t*4.1),.016+(.072+.009*k)*t);
          }
          leaf.computeVertexNormals();
          g.add(leaf,LEAF,k,0,0,0);
          turn(g,begin,x+u,h+.997*r,z+v,yaw,.075*k-.084,.111);
        }
      }
    }
  }

  // A doubly curved pad. Closed rings follow the actual seat edge, with
  // a few extra samples at the welt and the turned ends of the back rail.
  // A single pad turns up at the back. Interpolate the front piping
  // profile into a much taller upholstered shell around the rear half.
  // Each line is front radius, height, rear radius, height in mm.
  const shell=[
    [118,579,118,579],[193,580,193,580],[219,582,219,582],
    [232,587,232,587],[240,596,240,596],[245,609,245,613],
    [247,620,249,654],[247,627,256,714],[246,632,268,786],
    [245,636,278,860],[244,638,288,929],[243,640,296,986],
    [242,642,296,992],[240,643,295,995],[241,645,296,999],
    [239,649,295,1006],[234,654,291,1012],[227,658,285,1016],
    [217,660,276,1018],[204,661,267,1016],[190,661,259,1011],
    [178,661,254,1002],[171,661,250,981],[165,661,240,926],
    [159,660,231,871],[153,660,220,816],[145,659,209,765],
    [137,659,198,721],[128,659,188,693],[119,658,177,673],
    [111,658,166,664],[99,657,149,657],[77,656,121,654],
    [47,655,76,653]];
  function cushion(g,compact,seed){
    const n=compact?44:88,origin=g.p.length/3;
    const rows=shell.filter((_,i)=>!compact||![1,6,8,10,12,14,17,19,23,25,27,29,32].includes(i));
    const seam=rows.indexOf(shell[13]);
    const limbs=rows.map(()=>[]),lengths=[],around=[0];
    // Fit the curve around the sitter. At the centre back the top
    // leans out by 51 mm. Ease it down at both sides of the seat.
    for(let j=0;j<n;j++){
      const angle=TAU*j/n,s=sin(angle),c=-cos(angle);
      const stretch=pow(pow(abs(s),2.88)+pow(abs(c),2.88),-1/2.88);
      const u=s*stretch,v=c*stretch;
      const w=Math.max(0,Math.min(1,(v-.036)/.884));
      const lift=w*w*(3-2*w);
      for(let i=0;i<rows.length;i++){
        const [r,h,t,y]=rows[i];
        const dx=1.209*r+(t*1.024-1.209*r)*lift;
        const dz=(r+(t-r)*lift)*(1+.194*Math.max(-v,0));
        const lean=Math.max(0,y-665)*.108*lift;
        const height=h+(y-h)*lift-32*lift*u*u*Math.max(0,(y-665)/353);
        limbs[i].push(V(dx*u*.001,(height*.994+4.87)*.001,((dz-lean)*v+lean)*.001));
      }
      const meridian=[0];
      for(let i=1;i<rows.length;i++)
        meridian.push(meridian[i-1]+limbs[i-1][j].distanceTo(limbs[i][j]));
      lengths.push(meridian.map(x=>x-meridian[seam]));
    }
    // Store the unrolled seam length and signed distance to the welt.
    // Split the UV at the front. Both ends share the same normal.
    const rim=limbs[seam];
    for(let j=1;j<=n;j++)around.push(around[j-1]+rim[j-1].distanceTo(rim[j%n]));
    // 27 repeats of the sofa wool, or nine repeats of the larger loops.
    const join=27*.0624/around[n];
    const bottom=V(0,.5804,0),top=V(0,.6549,0);
    for(let i=0;i<rows.length;i++){
      const at=g.p.length/3;
      for(let j=0;j<=n;j++){
        const row=limbs[i],k=j%n,q=row[k];
        const before=i?limbs[i-1][k]:bottom,after=i+1<rows.length?limbs[i+1][k]:top;
        const along=q.clone().sub(before).normalize().add(after.clone().sub(q).normalize());
        const across=row[(k+1)%n].clone().sub(row[(k+n-1)%n]);
        const N=along.cross(across).normalize(),arc=lengths[k][i];
        g.point(q.x,q.y,q.z,N.x,N.y,N.z,WOOL,arc,around[j]*join+seed,arc);
        if(i&&j){
          const a=at+j-1,b=a-n-1;
          g.i.push(b,a,b+1,b+1,a,a+1);
        }
      }
    }
    const end=g.p.length/3,base=end-n-1;
    g.point(0,bottom.y,0,0,-1,0,WOOL,-.32,0,-.32);
    g.point(0,top.y,0,0,1,0,WOOL,.39,0,.39);
    for(let j=0;j<n;j++){
      g.i.push(end,origin+j,origin+j+1,end+1,base+j+1,base+j);
    }
  }

  // Keep the cuts horizontal on the splayed tubes. A foot without a
  // level cut only touches the tile on one side. One continuous taper
  // carries the rubber glide, ferrule and mounting plate.
  function spindle(g,leg,u,v,sides){
    const foot=leg(u,v,.009),head=leg(u,v,.583);
    const rings=[
      [foot,.0124,.27],[V(foot.x,.0105,foot.z),.0134,.32],
      [V(foot.x,.0145,foot.z),.0134,.49],[leg(u,v,.016),.0122,1.13],
      [leg(u,v,.018),.0103,1.09],[leg(u,v,.029),.0105,.86],
      [leg(u,v,.554),.0167,.89],[leg(u,v,.556),.018,.65],
      [leg(u,v,.576),.018,.72],[V(head.x,.577,head.z),.023,.56],
      [V(head.x,.578,head.z),.025,.76],[V(head.x,.581,head.z),.026,.63],
      [V(head.x,.586,head.z),.026,.48]];
    for(let j=1;j<rings.length;j++){
      const [a,ra]=rings[j-1],[b,rb,tone]=rings[j];
      const delta=b.clone().sub(a),dr=rb-ra,start=g.p.length/3;
      for(const [q,r] of [rings[j-1],rings[j]])for(let i=0;i<sides;i++){
        const angle=i*TAU/sides,c=cos(angle),s=sin(angle);
        const m=-(delta.x*c+delta.z*s+dr)/delta.y,n=1/Math.hypot(m,1);
        g.point(q.x+r*c,q.y,q.z+r*s,c*n,m*n,s*n,FRAME,tone);
      }
      bridge(g,start,sides);
    }
    for(const sign of [-1,1]){
      const [q,r,tone]=rings[sign<0?0:rings.length-1];
      const centre=g.p.length/3;
      g.point(q.x,q.y,q.z,0,sign,0,FRAME,tone);
      for(let i=0;i<sides;i++){
        const a=i*TAU/sides,j=centre+1+i,k=centre+1+(i+1)%sides;
        g.point(q.x+r*cos(a),q.y,q.z+r*sin(a),0,sign,0,FRAME,tone);
        g.i.push(centre,sign<0?j:k,sign<0?k:j);
      }
    }
  }

  function stools(g,compact){
    for(const [i,[x,z,yaw]] of plan.stools.entries()){
      const start=g.p.length;
      const leg=(u,v,h)=>V(u*(.231-.092*h),h,v*(.201-.106*h+(v<0?.047:0)));
      const sides=compact?10:16;
      for(const u of [-1,1])for(const v of [-1,1])spindle(g,leg,u,v,sides);
      for(const v of [-1,1]){
        rod(g,RAIL,leg(v,-1,.226),leg(v,1,.226),.00745,.00745,.92,sides);
        rod(g,RAIL,leg(-1,v,.226),leg(1,v,.226),.0078,.0078,v<0?1:.925,sides);
      }
      cushion(g,compact,.123*i);
      turn(g,start,x,0,z,yaw);
    }
  }
  function create(RU,compact,stock){
    const root=new T.Group();root.position.set(-30,0,-24);root.name='K1 · Silver ash';
    const run=new Batch(),island=new Batch(),seats=new Batch(),light=new Batch(),fruit=new Batch();
    wallUnit(run,compact);condiments(run,compact);ceiling(light,compact);counter(island,compact);stools(seats,compact);yuzu(fruit,compact);coffee(fruit,compact);
    const uniforms={cut:RU.uCutY,field:stock.field,boughs:stock.boughs,yarn:stock.yarn,
      phase:{value:0},salon:stock.progress,uDining:RU.uDining};
    const mat=host.SerraKitchenFinish(uniforms,compact,stock,island,seats,fruit);
    for(const [b,n] of [[run,'Appliance wall, oil cruet and salt cellar'],[island,'Plum marble and sink'],
      [seats,'Wool counter stools'],[light,'Skylights and pendant'],[fruit,'Morning coffee and yuzu']])
      root.add(b.mesh(mat,'K1 | '+n));
    const loops=host.SerraPile.grow(root.children[2],{kinds:[WOOL],look:'wool',low:compact,reach:[5.,9.]});
    if(loops)root.add(loops);
    return {root,update(s,phase,hidden){
      uniforms.phase.value=phase;
      root.visible=!hidden;
    }};
  }
  host.SerraKitchen={create};
})(globalThis);
