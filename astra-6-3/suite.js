// M3 · Window chaise. Metres from the plan origin, heights above the slab.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {rod,lathe,line,turn,pad,wall}=host.SerraLiving.tools;
  const {sin,cos,PI,min,max,abs,exp}=Math, P=host.SerraSuitePlan;
  const V=(...p)=>new T.Vector3(...p);
  const PLASTER=0,FLOOR=1,CEIL=2,OAK=3,SMOKE=4,BRASS=5,SILK=6,LINEN=7,
    CLOTH=8,RUG=9,VASE=10,BRANCH=11,MAPLE=12,BOOK=13,LIGHT=14,CURTAIN=15,
    COAL=16,QUILT=17,THROW=18,WOODEND=19,SEAM=20,TRAVERTINE=21,WALNUT=22,
    SADDLE=23,RELIEF=24,ENAMEL=25;
  function floorAndWalls(g){
    // A single plaster plane behind the bed. The plaster lining wraps all
    // three faces of the existing gallery threshold. No change in door widths.
    wall(g,FLOOR,41,32,51,41,-.3,0);
    wall(g,PLASTER,43.59,32.173,50.899,P.wall,.005,3.59);
    wall(g,PLASTER,50.837,34.4,50.904,40.879,.005,3.59);
    wall(g,CEIL,41.082,32.138,50.906,40.902,3.577,3.598);
    wall(g,PLASTER,43.68,32.244,50.828,32.268,3.555,3.579);
    wall(g,LIGHT,43.69,32.267,50.823,32.287,3.554,3.562,0,1);
    wall(g,PLASTER,41.215,32.073,43.59,P.wall,2.975,3.58);
    wall(g,PLASTER,50.837,32.204,50.904,34.4,2.987,3.59);
    wall(g,PLASTER,50.837,32.243,50.904,32.615,.005,2.987);
    for(const x of [41.414,43.586]){
      g.box(PLASTER,x,1.49,32.066,.071,2.976,.366,.003,x);
      g.box(COAL,x-.03,1.49,32.256,.01,2.976,.016);
    }
    for(const z of [32.618,34.387]){
      g.box(PLASTER,50.983,1.492,z,.318,2.982,.061,.003,z);
      g.box(SMOKE,50.824,1.49,z,.024,2.979,.009,.002,z);
    }
    g.box(PLASTER,50.992,2.989,33.5,.322,.064,1.847,.002,.91);
    wall(g,SMOKE,50.805,34.421,50.845,40.798,.006,.048);
    for(const x of [41.227,50.648])g.box(COAL,x,3.552,40.63,.117,.034,.08);
  }
  // Pleats measured along the undistorted weft. One run can cover just
  // the end of a window, so both the glass and the Garden stay visible.
  function curtain(g,x,z,length,angle,compact,seed){
    const strips=Math.ceil(length/.188),cols=strips*(compact?9:16),rows=compact?10:19;
    const geo=new T.PlaneGeometry(1,1,cols,rows),{position,uv}=geo.attributes;
    const start=g.p.length;
    // Integrate tangent angles to avoid stretching the fabric over a crest.
    for(let j=0;j<=rows;j++){
      const t=j/rows,pts=[],phase=seed+.18*t;
      let a=0,b=0;
      for(let i=0;i<=cols;i++){
        const f=(i-.5)/cols*strips*PI*2+phase,u=Math.sin(f)*1.066+.151*Math.sin(2*f+.23);
        if(i){a+=cos(u);b+=sin(u)}
        pts.push([a,b]);
      }
      const ds=length/a;
      for(let i=0;i<=cols;i++){
        const [u,v]=pts[i],k=j*(cols+1)+i;
        const wave=sin(i*.091+seed+1.24*t);
        position.setXYZ(k,u*ds+wave*.009*t*t,3.554-3.516*t+.012*t*t*wave,
          v*ds+.014*wave+.025*t*t*cos(i*.21+.91*seed));
        uv.setXY(k,i*ds,3.516*t);
      }
    }
    geo.computeVertexNormals();g.add(geo,CURTAIN,seed,0,0,0);
    for(const row of [0,rows]){
      const hem=[];
      for(let j=0;j<=cols;j++)hem.push(V().fromBufferAttribute(position,row*(cols+1)+j));
      line(g,CURTAIN,hem,.006,seed,cols,5);
    }
    g.box(SMOKE,length/2,3.558,.044,length+.013,.037,.092,.004);
    turn(g,start,x,0,z,angle);
  }
  // Round over the mattress in material coordinates. Keep both corners
  // soft by gathering the excess cloth at the diagonal across the fold.
  function duvet(g,x,z,width,depth,top,compact,throwOnly=false){
    const nx=compact?70:146,nz=throwOnly?(compact?24:46):(compact?58:105);
    const r=throwOnly?.177:.144,half=width*.5-(throwOnly?.026:.054),lip=r*PI*.5;
    const tail=throwOnly?.104:.349,cap=half+lip+tail;
    const head=throwOnly?depth*.44:depth*.142,foot=depth-.107;
    const end=throwOnly?depth*.782:foot+lip+tail;
    const geo=new T.PlaneGeometry(1,1,nx,nz),{position:p,uv}=geo.attributes;
    const bend=d=>{
      const a=min(PI*.5,max(0,d/r));
      return [min(0,d)+r*sin(a),r*(1-cos(a))+max(0,d-lip),sin(a)];
    };
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const k=j*(nx+1)+i,u=(i/nx*2-1)*cap,v=head+j/nz*(end-head);
      const sign=Math.sign(u),[w,h,a]=bend(abs(u)-half),[l,b,c]=bend(v-foot);
      // Broad variations along the warp, with smaller gathers confined
      // to the edge. The hanging centre has little vertical tension.
      const corner=a*c;
      const side=sin(13.28*v+sign+1.17*cos(4.73*v+sign)+h*2.93);
      const ripple=sin(18*u+3.09*sin(6.22*u+.18)+1.41*b);
      const gather=exp(-((abs(u)-1.45)**2)*13.6);
      const fall=(.006+.024*gather)*ripple+.006*cos(u*8.6+.46*b);
      const wrinkle=sin(18.15*v+2.47*sign+1.76*sin(9.*v+1.3*sign)+4.7*h);
      const ridge=.0057*sin(3.23*u+1.97*v)+.0038*sin(9*v+1.8*cos(3.46*u))+
        .0025*cos(15.81*u+2.72*v)+.00129*sin(38.3*u+3.29*cos(5.7*v));
      const drop=max(h,b)+.177*min(h,b);
      const fold=.043*sin(20*(h-b)+.36*sign)*corner;
      const X=sign*(half+w+.012*a*side+.008*a*wrinkle+.225*h*corner+.085*a*h+fold);
      const Z=foot+l+c*fall+corner*(.074*b-fold);
      const tuck=exp(-((v-head-.17-.014*sin(5*u))**2)*236);
      const curl=throwOnly?.006*sin(17*v+1.17*side)+.008*sin(21*v+1.13*u)+.009*sin(31*v+.48*u):.021*tuck;
      let y=top-drop+ridge+curl+.004*sin(u*19+v*2)*c-.026*corner+.26*fold;
      const floor=P.height+.009;
      y=floor+Math.log1p(exp((y-floor)*92))/92;
      p.setXYZ(k,x+X,y,z+Z);uv.setXY(k,u,v);
    }
    geo.computeVertexNormals();
    const kind=throwOnly?THROW:QUILT;
    g.add(geo,kind,0,0,0,0);
    const hem=(n,at)=>{
      const path=[];for(let i=0;i<=n;i++)path.push(V().fromBufferAttribute(p,at(i)));
      line(g,kind,path,throwOnly?.007:.011,1,n,6);
    };
    for(const j of [0,nz])hem(nx,i=>j*(nx+1)+i);
    for(const i of [0,nx])hem(nz,j=>j*(nx+1)+i);
  }
  function maple(g,x,y,z,h,seed){
    const rnd=random(seed);
    function leaf(tip,angle,tilt,size){
      const start=g.p.length;
      const ink=.14+rnd()*.838;
      for(let j=-3;j<=3;j++){
        const a=angle+j*.627,L=size*(1-.073*j*j)*(.948+.115*rnd());
        const w=size*(.14-.012*abs(j)),X=cos(a),Y=sin(a);
        const first=g.p.length/3;
        const dot=(u,v,b)=>g.point((L*u*X-w*v*Y),(L*u*Y+w*v*X),b*size,0,.15,.989,MAPLE,ink,u,v);
        dot(0,0,0);dot(.454,-1,.055);dot(.483,0,.123);dot(.454,1,.058);dot(1,0,-.118);
        for(const q of [0,1,2,0,2,3,2,1,4,2,4,3])g.i.push(first+q);
      }
      turn(g,start,tip.x,tip.y,tip.z,(rnd()-.5)*2,tilt);
    }
    const base=V(x,y,z);
    for(const [dx,dy,dz] of [[-.47,.72,.045],[.095,1,-.101],[.392,.617,.113],[-.12,.54,.209]]){
      const tip=base.clone().add(V(dx,dy,dz).multiplyScalar(h));
      const elbow=base.clone().lerp(tip,.42).add(V(-.05,.067,.007).multiplyScalar(h));
      line(g,BRANCH,[base,elbow,tip],.006*h,0,9,6);
      for(let j=0;j<5;j++){
        const from=elbow.clone().lerp(tip,(j+.1)/5);
        const reach=from.clone().add(V((rnd()-.52)*.38,rnd()*.17+.035,(rnd()-.5)*.28).multiplyScalar(h));
        rod(g,BRANCH,from,reach,.0032*h,.0014*h,0,6);
        leaf(reach,PI*(rnd()+.11),rnd()*.96,.112*h*(.63+rnd()*.55));
      }
    }
  }
  function vase(g,x,y,z,h,seed){
    const curve=[[0,0],[.267,0],[.286,.042],[.378,.128],[.446,.252],[.475,.421],[.466,.586],[.424,.692],[.344,.774],[.236,.842],[.194,.906],[.187,.971],[.211,1],[.164,1],[.157,.915],[.231,.808]];
    lathe(g,VASE,x,y,z,curve.map(([u,v])=>[u*h,v*h]),seed,42);
    g.disc(COAL,x,y+.918*h,z,.158*h,.004);
    maple(g,x,y+.918*h,z,h*1.775,seed);
  }
  function bowl(g,x,y,z,r,id){
    const profile=[[0,0],[.436,0],[.452,.084],[.71,.224],[.852,.411],[.93,.575],[1,.82],[.949,.827],[.87,.616],[.805,.458],[.64,.317],[.409,.215],[.092,.2],[0,.2]];
    lathe(g,VASE,x,y,z,profile.map(([u,v])=>[u*r,v*r]),id,48);
  }
  function book(g,x,y,z,w,angle,id){
    const start=g.p.length;
    g.box(BOOK,0,.019,0,w,.029,w*.623,.002,id);
    for(const h of [.002,.036])g.box(LINEN,0,h,0,w+.013,.004,w*.649,.0015,id);
    g.box(LINEN,-w*.497,.019,0,.012,.035,w*.641,.004,id);
    turn(g,start,x,y,z,angle);
  }
  function bedroom(g,b,compact){
    const {x,header,platform,mattress,rug,cabinets,lamps,painting}=P;
    const piece=(k,[x,z,w,d],lo,hi,r,id=0)=>g.box(k,x,(lo+hi)/2,z,w,hi-lo,d,r,id,2);
    piece(RUG,rug,.007,.031,.008);
    const [cx,cz,cw,cd]=platform;
    piece(SMOKE,[cx,cz,cw-.184,cd-.14],.031,.086,.008);
    piece(OAK,platform,.086,P.height,.009,.71);
    const [mx,mz,mw,md]=mattress;
    b.box(LINEN,mx,.432,mz,mw,.4,md,.117,.02,5);
    duvet(b,mx,mz-md/2,mw,md,.695,compact);
    duvet(b,mx,mz-md/2,mw,md,.728,compact,true);
    // Two backrests and two long bolsters. Use the house upholstery
    // profile with different compressed seams at the foot of each pillow.
    for(const s of [-1,1]){
      pad(b,x+s*.736,.848,32.712,1.264,.611,.372,.128,.012*s,.18,.51+.02*s,2,compact,s*.024);
      pad(b,x+s*.749,.759,33.008,.887,.344,.253,.102,-.032*s,.167,1.29+.01*s,2,compact,s*.019);
    }
    g.box(SMOKE,x,.577,header[1],header[2],1.13,.162,.01,.72);
    for(const s of [-1,1]){
      for(const [off,w] of [[.92,1.832],[2.67,1.661]])
        g.box(CLOTH,x+s*off,.783,header[1],w,1.006,.198,.034,2.73+.001*s,3);
    }
    const [px,py,pw,ph]=painting;
    g.box(SMOKE,x,1.783,32.269,6.95,3.54,.045,.005,.6);
    for(let i=-42;i<=42;i++)
      g.box(WOODEND,x+i*.0816,1.783,32.317,.053,3.527,.071,.004,101+i+42,2);
    for(const s of [-1,0,1]){
      const u=px+1.244*s;
      g.box(SMOKE,u,py,32.381,pw+.051,ph+.051,.063,.004,.348);
      g.box(BRASS,u,py,32.414,pw+.008,ph+.008,.006,.002);
      scroll(g,u,py,32.42,pw,ph,s+1);
    }
    for(const [i,[a,z,w,d]] of cabinets.entries()){
      piece(OAK,cabinets[i],.298,.489,.012,.413+i);
      g.box(SMOKE,a,.375,z+d*.5,w-.023,.125,.009,.004);
      g.box(OAK,a,.374,z+d*.5+.01,w-.036,.114,.027,.006,.22+i);
      g.box(BRASS,a,.424,z+d*.5+.028,.265,.006,.012,.002);
      const lx=lamps[i],lz=32.717;
      lathe(g,SMOKE,lx,.489,lz,[[0,0],[.126,0],[.131,.01],[.13,.025],[.094,.246],[.071,.262],[0,.262]],1.7+i,48);
      g.disc(BRASS,lx,.777,lz,.055,.058);
      lathe(g,LIGHT,lx,.794,lz,[[0,0],[.207,0],[.211,.006],[.195,.376],[0,.376]],0,64);
      for(const sy of [-1,1])g.disc(BRASS,lx,.982+sy*.188,lz,sy===1?.197:.213,.007);
      if(i)bowl(g,a+.299,.489,32.801,.138,3.1);
      else vase(g,a-.264,.489,32.79,.323,711);
    }
    writing(g,compact);
  }
  function sitting(g,compact){
    const [x,z,w,d]=P.chaise,[rx,rz,rw,rd]=P.chaiseRug;
    g.box(RUG,rx,.018,rz,rw,.024,rd,.01,.15,2);
    g.box(SMOKE,x,.073,z,w-.23,.086,d-.168,.019,1,2);
    g.box(OAK,x,.139,z,w,.062,d,.021,3,3);
    pad(g,x,.29,z,w,.256,d,.104,0,0,-.4,0,compact);
    for(const side of [-1,1]){
      const a=x+side*1.515;
      g.disc(CLOTH,a,.547,z,.136,.935,V(0,0,1),-.32);
      for(const s of [-1,1]){
        g.add(new T.TorusGeometry(.128,.005,6,42),SEAM,-.31,a,.547,z+s*.467);
        g.disc(LINEN,a,.547,z+s*.469,.019,.007,V(0,0,1),.08);
      }
    }
    pad(g,x-1.063,.678,z+.115,.633,.584,.226,.095,.206,-.298,-.47,2,compact,-.095);
    pad(g,x-.932,.581,z-.105,.502,.406,.218,.086,.124,-.214,1.37,2,compact,.082);
    // An open book with two bowed paper stacks and a central crease.
    const start=g.p.length;
    for(const s of [-1,1]){
      const pages=new T.PlaneGeometry(1,1,18,3),p=pages.attributes.position;
      for(let i=0;i<p.count;i++){
        const t=p.getX(i)+.5;
        p.setXYZ(i,s*t*.228,.021*Math.sin(PI*t)+.007*t,.316*p.getY(i));
      }
      pages.computeVertexNormals();g.add(pages,BOOK,1,0,.015,0);
      g.box(LINEN,s*.118,.005,0,.235,.01,.331,.004,.98);
      for(let i=0;i<11;i++)g.box(COAL,s*.114,.037,-.104+i*.021,.052,.0007,.0016);
    }
    turn(g,start,x+.026,.432,z-.105,-.164);
    // Cloth eases over the seat radius before hanging towards the viewer.
    const geom=new T.PlaneGeometry(1,1,32,48),p=geom.attributes.position;
    for(let j=0;j<=48;j++)for(let i=0;i<=32;i++){
      const u=i/32-.5,v=j/48,t=max(0,v-.562),arc=min(PI*.5,t*10.6);
      p.setXYZ(i+33*j,x+.792+u*.598+.044*sin(v*3.7),
        .444-.113*(1-cos(arc))-.93*max(0,t-.148)+.011*sin(u*21+v*1.672),
        z+.383-min(v,.562)*1.41-.118*sin(arc)+.018*sin(22*u)*sin(arc));
    }
    geom.computeVertexNormals();g.add(geom,THROW,1,0,0,0);
    for(let i=0;i<33;i++){
      const a=V().fromBufferAttribute(p,1584+i);
      rod(g,LINEN,a,a.clone().add(V(.008*sin(i),-.036,-.036)),.003,.002,.94,5);
    }
    const l=x+2.014;
    g.disc(COAL,l,.04,z,.166,.038);
    g.disc(BRASS,l,.696,z,.014,1.297);
    line(g,COAL,[V(l,1.325,z),V(l-.018,1.39,z),V(l-.119,1.403,z),V(l-.43,1.244,z)],.013);
    lathe(g,COAL,l-.43,1.141,z,[[.134,0],[.135,.009],[.114,.061],[.076,.093],[.014,.11],[0,.11]]);
    g.disc(LIGHT,l-.43,1.142,z,.123,.005);
  }
  // Loft continuous superelliptic rings. Sample normals on both sides of the
  // seam, so the grazing light crosses the curved saddle without a flat spot.
  function saddleChair(g,compact){
    const [a,b]=P.chair,cols=compact?48:88,rows=compact?16:30;
    function ring(t,k){
      const x=cos(t),y=sin(t),r=(abs(x)**k+abs(y)**k)**(-1/k);
      return [x*r,y*r];
    }
    function loft(kind,id,horiz,vert,deform){
      const point=(t,v)=>{
        const [r,h]=ring(v,vert),[u,w]=ring(t,horiz);
        return deform(r*u,h,-r*w);
      };
      const base=g.p.length/3,step=cols+1;
      for(let j=0;j<=rows;j++){
        const v=PI*(j/rows-.5),safe=max(-1.57,min(1.57,v));
        for(let i=0;i<=cols;i++){
          const t=2*PI*i/cols,p=point(t,v);
          const n=point(t+.001,safe).sub(point(t-.001,safe))
            .cross(point(t,safe+.0002).sub(point(t,safe-.0002))).normalize();
          g.point(p.x,p.y,p.z,n.x,n.y,n.z,kind,id,i/cols,ring(v,vert)[1]);
          const k=base+j*step+i;
          if(j<rows&&i<cols){
            if(j>0)g.i.push(k,k+1,k+step);
            if(j<rows-1)g.i.push(k+1,k+step+1,k+step);
          }
        }
      }
      if(kind===SADDLE){
        // A rolled edge lies halfway in the hide. Loft and cord share
        // the very same superellipse, including its rise at the corners.
        const r=id===1?.0019:.00155;
        for(const h of id===1?[.51]:[-.865,.865]){
          const v=Math.atan2(h,(1-abs(h)**vert)**(1/vert));
          const path=Array.from({length:cols},(_,i)=>point(i*2*PI/cols,v));
          line(g,SADDLE,path,r,3,cols,compact?4:6,true);
        }
      }
    }
    const dish=(u,w)=>.018*w*w+.011*u*u-.01*u;
    loft(WALNUT,4,3.1,3.4,(u,v,w)=>V(a+.247*u,.393+.016*v+dish(u,w),b+.269*w));
    loft(SADDLE,1,3.2,2.6,(u,v,w)=>{
      const pressure=(1-u*u)*(1-w*w);
      const pull=.0016*cos(7*u)*sin(9*w)*pressure;
      return V(a+.249*u,.44+.038*v+dish(u,w)-.007*pressure+pull,b+.275*w);
    });
    const curve=(u,v,w)=>V(a-.224-.021*v+.143*w*w+(.029-.008*w*w)*u,
      .666+.105*v+.051*w*w+.018*v*w*w,b+.28*w*(.965+.035*v));
    loft(SADDLE,2,3.1,3.8,curve);
    // Slender walnut legs sit under the bent pan. The back stiles meet
    // the lower edge of the pad, with the centre strap on the outside.
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const foot=V(a+t*.229,.005,b+s*.228),top=V(a+t*.157,.407,b+s*.178);
        const leg=foot.clone().lerp(top,.058),hub=foot.clone().lerp(top,.925);
        // Flat-bottom glides seat the angled ferrules on the floor.
        g.disc(COAL,foot.x,.0025,foot.z,.0113,.005);
        rod(g,BRASS,foot,leg,.0115,.0126,87,compact?10:18);
        rod(g,WALNUT,leg.clone().lerp(foot,.035),top,.0115,.018,3,compact?12:20);
        rod(g,WALNUT,hub,top,.018,.024,3,compact?10:16);
        rod(g,BRASS,leg,leg.clone().lerp(top,.005),.0127,.012,87,compact?10:18);
      }
      line(g,WALNUT,[V(a-.148,.395,b+s*.194),V(a-.193,.419,b+s*.234),
        V(a-.19,.479,b+s*.238),V(a-.152,.58,b+s*.212),V(a-.129,.657,b+s*.202)],.0105,3,compact?15:26,compact?8:12);
    }
    line(g,WALNUT,[V(a-.201,.396,b),V(a-.253,.42,b),V(a-.265,.493,b),V(a-.252,.592,b),V(a-.262,.693,b)],.013,3,24,12);
    // A countersunk button secures the back strap near its rounded cap.
    g.oval(WALNUT,a-.262,.693,b,.0129,.009,.0129,3);
    g.disc(BRASS,a-.274,.682,b,.0075,.004,V(1,0,0),87);
    g.oval(BRASS,a-.276,.682,b,.0017,.0068,.0068,87);
  }
  // Only the room's small writing arrangement uses this cut. Sample
  // the centre of each tapered stem so every side shoot has a joint.
  function writingMaple(g,compact){
    const randomLeaf=random(293),r=random(817);
    const n=compact?4:7;
    function leaf(tip,theta,tilt,size){
      const start=g.p.length;
      const tint=.22+.75*randomLeaf(),fall=.09+.32*r();
      for(let j=-3;j<=3;j++){
        const a=theta+j*.627+(r()-.5)*.12;
        const L=size*(1-.073*j*j)*(.948+.115*randomLeaf());
        const w=size*(.167-.024*abs(j)),X=cos(a),Y=sin(a);
        const first=g.p.length/3,bend=(r()-.5)*.28;
        for(let k=0;k<=n;k++){
          const t=k/n,arc=t*(1-t);
          const span=w*(.01+sin(PI*t)**.85*(1.19-.52*t)*(k%2?.93:1));
          for(let s=-1;s<=1;s++){
            const u=L*t,v=span*s+L*arc*bend;
            const normal=V(.34*Y*s,-.34*X*s+.39*t,1).normalize();
            g.point(u*X-v*Y,u*Y+v*X-fall*t*u,L*.26*arc+.31*s*s*span-.14*u*t,
              normal.x,normal.y,normal.z,MAPLE,10+tint,t,s);
            if(k&&s>-1){
              const i=first+3*k+1+s;
              g.i.push(i-4,i-1,i,i-4,i,i-3);
            }
          }
        }
        if(j>-3)g.i.push(first,first-3*(n+1)+5,first+3);
      }
      turn(g,start,tip.x,tip.y,tip.z,(randomLeaf()-.5)*2,tilt);
    }
    for(const [dx,dy,dz] of [[-.47,.72,.045],[.095,1,-.101],[.392,.617,.113],[-.12,.54,.209]]){
      const base=V(dx*.027,-.001,dz*.068),tip=V(dx,dy,dz).multiplyScalar(.52);
      const elbow=base.clone().lerp(tip,.42).add(V(-.026,.035,.004));
      const end=elbow.clone().lerp(tip,.9);
      const curve=new T.CatmullRomCurve3([base,elbow,end,tip]);
      const count=compact?11:17,stem=new T.TubeGeometry(curve,count,.0036,5);
      const position=stem.attributes.position;
      for(let j=0;j<=count;j++){
        const t=j/count,mid=curve.getPointAt(t);
        for(let i=6*j;i<6*(j+1);i++){
          const b=V().fromBufferAttribute(position,i).lerp(mid,.86*t);
          position.setXYZ(i,b.x,b.y,b.z);
        }
      }
      g.add(stem,BRANCH,293,0,0,0);
      for(let j=0;j<5;j++){
        const node=curve.getPointAt(.465+.133*j);
        const reach=node.clone().add(V((randomLeaf()-.52)*.38,randomLeaf()*.17+.035,(randomLeaf()-.5)*.28).multiplyScalar(.52));
        if(j===4)reach.lerp(tip,.8);
        rod(g,BRANCH,node,reach,.00142,.0006,293,5);
        leaf(reach,PI*(randomLeaf()+.11),randomLeaf()*.96,.05824*(.63+randomLeaf()*.55));
      }
    }
  }
  // M5. Both stone legs roll into the walnut top, with a radiused inside corner.
  function writing(g,compact){
    const [cx,cz,w,d]=P.console;
    for(let i=0;i<3;i++)book(g,P.x-2.639,.489+.038*i,32.765,.268-.009*i,.092*i,.283);
    // House the walnut in two matching rebates. Expose a narrow shadow
    // at the end grain and a fine eased edge along the writing surface.
    g.box(WALNUT,cx,.746,cz,w,.074,d-.442,.014,1.63,4);
    g.box(WALNUT,cx+.014,.696,cz,w-.085,.032,d-.654,.01,1.63,3);
    for(const s of [-1,1]){
      const arch=new T.Shape();
      arch.moveTo(0,.019);arch.lineTo(0,.59);
      arch.bezierCurveTo(0,.728,.075,.778,.182,.778);
      arch.lineTo(.196,.778);arch.lineTo(.196,.703);arch.lineTo(.359,.703);
      arch.lineTo(.359,.659);arch.bezierCurveTo(.273,.659,.242,.606,.242,.533);
      arch.lineTo(.242,.019);arch.closePath();
      const stone=new T.ExtrudeGeometry(arch,{depth:w-.024,steps:1,curveSegments:compact?10:22,
        bevelSegments:5,bevelSize:.012,bevelThickness:.012});
      stone.translate(0,0,-(w-.024)/2).rotateY(s*PI/2);
      g.add(stone,TRAVERTINE,s,cx,-.007,cz+s*(d/2-.012));
      // Let the contours rise, separate and taper back into the plaster
      // at the borders. The pair is cut from two neighbouring sections.
      const n=compact?54:96,face=new T.PlaneGeometry(1.026,1.026,n,n),p=face.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i);
        const t=max(0,min(1,(.513-max(abs(u),abs(v)))*21));
        const x=u+s*.568;
        const bank=v+.088*sin(x*7.5+1.2*sin(6*v))+.022*sin(x*17-8*v)+.008*cos(v*18+x*13);
        const wave=54*bank+2*cos(11*x+2*v)-.6*sin(23*v);
        const fold=.005*sin(wave)+.0026*cos(1.7*wave+1.16*x)+.006*cos(23*bank-6*x);
        // Flatten to the carrier at the edge and allow a 1 mm reveal.
        // The two faces use one continuous contour field across the gap.
        p.setZ(i,t*t*(3-2*t)*(.013+.82*fold));
      }
      face.computeVertexNormals();face.rotateY(-PI/2);
      g.box(RELIEF,50.801,1.858,cz+s*.568,.058,1.032,1.032,.0035,0,3);
      g.add(face,RELIEF,s,50.771,1.858,cz+s*.568);
    }
    saddleChair(g,compact);
    const bloom=cz-1.027;
    // Thrown stoneware with an inset foot and a thin, flared mouth.
    const pot=[[0,.006],[.072,.006],[.076,0],[.085,0],[.09,.005],[.09,.014],[.094,.018],
      [.101,.021],[.111,.03],[.12,.041],[.13,.059],[.139,.084],[.147,.115],[.151,.141],
      [.151,.162],[.149,.184],[.145,.202],[.139,.219],[.131,.233],[.12,.247],[.108,.256],
      [.095,.263],[.08,.27],[.069,.277],[.062,.283],[.058,.289],[.057,.296],[.058,.303],
      [.061,.306],[.065,.308],[.066,.312],[.064,.314],[.055,.314],[.05,.311],
      [.048,.305],[.047,.287],[.058,.269]];
    lathe(g,VASE,cx,.783,bloom,pot,293,compact?40:72);
    g.disc(COAL,cx,1.062,bloom,.052,.004);
    const start=g.p.length;
    writingMaple(g,compact);
    turn(g,start,cx,1.064,bloom,1.32);
    // Two clothbound volumes. Turn the spine towards the aisle.
    for(let i=0;i<2;i++){
      const width=.313-.022*i,first=g.p.length;
      const depth=width*.623;
      g.box(BOOK,0,.019,0,depth,.03,width,.001,91+i);
      for(const side of [-1,1])g.box(LINEN,0,.019+side*.017,0,depth+.009,.004,width+.01,.0016,91+i);
      g.box(LINEN,-depth/2,.019,0,.015,.0375,width+.008,.007,91+i,3);
      for(const side of [-1,1]){
        g.box(BRASS,-depth/2-.0075,.019,side*(width/2-.028),.00048,.019,.002,.0002,87);
      }
      turn(g,first,cx,.783+i*.038,cz-.621,-.051+.13*i);
    }
    const x=cx-.009,z=cz+1.034;
    const stock=compact?40:76;
    lathe(g,ENAMEL,x,.783,z,[[0,0],[.121,0],[.126,.003],[.134,.006],[.136,.012],
      [.135,.018],[.13,.023],[.121,.025],[0,.025]],1,stock);
    lathe(g,BRASS,x,.788,z,[[.132,0],[.135,.001],[.135,.003],[.132,.004]],2,stock);
    // Knurled dimmer. Use a real break between the rotating knob
    // and the fixed collar, even when seen level with the desk.
    const dial=z-.067;
    lathe(g,BRASS,x,.808,dial,[[.018,0],[.018,.002],[.017,.004],[.015,.005],[0,.005]],85,32);
    g.disc(ENAMEL,x,.8134,dial,.012,.002);
    const knobStart=g.p.length;
    const flutes=38;
    lathe(g,BRASS,x,.814,dial,[[.013,0],[.014,.001],[.014,.014],[.013,.015],[.0115,.0155],[0,.0155]],86,flutes*2);
    for(let i=knobStart;i<g.p.length;i+=3){
      const h=g.p[i+1]-.814;
      if(h<.0005||h>.0145)continue;
      const a=Math.atan2(g.p[i]-x,g.p[i+2]-dial);
      const cut=.00035*(1-cos(a*flutes));
      g.p[i]-=cut*sin(a);g.p[i+2]-=cut*cos(a);
    }
    g.box(ENAMEL,x,.8296,dial+.008,.0013,.00045,.006,.00016,4);
    lathe(g,ENAMEL,x,.806,z+.088,[[.021,0],[.021,.005],[.02,.007],[.017,.008],
      [.014,.011],[.013,.017],[.011,.02],[0,.02]],2,32);
    g.disc(BRASS,x,.826,z+.088,.011,.002,undefined,85);
    // Straight stem, then a continuous semicircle and pivot collar.
    const arc=Array.from({length:19},(_,i)=>V(x,1.383+.113*sin(i*PI/18)+.009*(1-cos(i*PI/18)),z-.025+.113*cos(i*PI/18)));
    rod(g,ENAMEL,V(x,.821,z+.088),arc[0],.0085,.0085,3,16);
    line(g,ENAMEL,arc,.0085,3,compact?24:50,12);
    const cap=z-.138;
    lathe(g,BRASS,x,1.383,cap,[[.013,0],[.017,.003],[.019,.006],[.019,.01],
      [.018,.012],[.014,.014],[.013,.02],[.011,.021],[0,.021]],85,36);
    const dome=[[.149,.003],[.156,.003],[.1575,.004],[.158,.006]];
    for(let j=0;j<=18;j++){
      const t=j*1.51/18;
      dome.push([.158*cos(t),.008+.096*sin(t)]);
    }
    dome.push([0,.104]);
    lathe(g,ENAMEL,x,1.285,cap,dome,2,stock);
    lathe(g,BRASS,x,1.285,cap,[[.15,0],[.156,.001],[.156,.004],[.154,.005]],1,stock);
    lathe(g,LIGHT,x,1.277,cap,[[0,0],[.112,.001],[.137,.005],[.149,.009],[.149,.014]],2,stock);
  }
  function scroll(g,x,y,z,w,h,index){
    const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      uv.setXY(i,(index+.008+u*.984)/3,.44+v*.552);
    }
    g.add(geo,SILK,index,x,y,z);
  }
  function create(RU,compact,stock){
    const root=new T.Group();
    root.name='M3 · Window chaise';root.position.set(-30,0,-24);
    const shell=new Batch(),g=new Batch(),b=new Batch(),chairs=new Batch(),sheers=new Batch();
    floorAndWalls(shell);bedroom(g,b,compact);sitting(chairs,compact);
    curtain(sheers,41.269,34.715,2.232,PI/2,compact,.22);
    // Filter the west light and leave the whole southern garden view clear.
    curtain(sheers,41.267,38.673,3.977,PI/2,compact,1.3);
    curtain(sheers,41.269,40.535,1.878,PI/2,compact,.367);
    curtain(sheers,41.362,40.643,1.39,0,compact,.581);
    curtain(sheers,49.161,40.642,1.431,0,compact,.86);
    const uniforms={cut:RU.uCutY,phase:{value:0},field:stock.field,yarn:stock.yarn,boughs:stock.boughs};
    const mat=host.SerraSuiteFinish(uniforms,compact,[g,b,chairs]);
    for(const [batch,name] of [[shell,'Plaster and stone'],[g,'Oak and maple'],[b,'Bedding'],[chairs,'Chaise at the glass'],[sheers,'Sheers']])
      root.add(batch.mesh(mat,'M3 | '+name));
    return {root,update(s,phase){
      uniforms.phase.value=phase;
    }};
  }
  host.SerraSuite={create,duvet,maple,vase,book,curtain,bowl};
})(globalThis);
