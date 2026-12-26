// M3 · Window chaise. Metres from the plan origin, heights above the slab.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {rod,lathe,line,turn,pad,wall}=host.SerraLiving.tools;
  const {sin,cos,PI,min,max,abs,exp,sign}=Math, P=host.SerraSuitePlan;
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
  // How a quilt falls over the edge of a bed: a few folds, none alike. Each one begins as a pinch near the edge,
  // leans a little, opens as it drops and is rounder on one flank than on the other. Between them the cloth is slack.
  function falls(from,to,pitch,seed){
    const rnd=random(seed),list=[];
    for(let at=from+pitch*rnd();at<to;at+=pitch*(.55+.95*rnd()))
      list.push([at,(rnd()-.5)*.36,.052+.050*rnd(),.55+.75*rnd(),.72+.56*rnd(),.10*rnd()]);
    return (s,d)=>{                                         // d: 0 at the edge of the mattress, 1 at the hem
      if(d<=0)return 0;
      let h=0;
      for(const [at,lean,wide,tall,skew,start] of list){
        const t=max(0,(d-start)/(1-start)),e=(s-at-lean*t*.35)/(wide*(.42+.95*t));
        const q=e<0?e*skew:e/skew;
        h+=tall*Math.pow(t,.8)*(1.22*exp(-q*q*1.35)-.52*exp(-((abs(q)-1.75)**2)*1.1));
      }
      return h;
    };
  }
  function duvet(g,x,z,width,depth,top,compact,throwOnly=false){
    const nx=compact?90:230,nz=throwOnly?(compact?24:54):(compact?64:132);
    const r=throwOnly?.177:.144,half=width*.5-(throwOnly?.026:.054),lip=r*PI*.5;
    const tail=throwOnly?.104:.349,cap=half+lip+tail;
    const head=throwOnly?depth*.44:depth*.142,foot=depth-.107;
    const end=throwOnly?depth*.782:foot+lip+tail;
    const geo=new T.PlaneGeometry(1,1,nx,nz),{position:p,uv}=geo.attributes;
    const deep=r+tail,rise=throwOnly?.010:.034;
    const atFoot=falls(-half,half,.34,41),atSide=[falls(head+.1,foot,.38,17),falls(head+.1,foot,.38,29)];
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
      const fall=(.003+.015*gather)*ripple+rise*atFoot(u,b/deep)*(1-.75*a);
      const wrinkle=sin(18.15*v+2.47*sign+1.76*sin(9.*v+1.3*sign)+4.7*h);
      const ridge=.0057*sin(3.23*u+1.97*v)+.0038*sin(9*v+1.8*cos(3.46*u))+
        .0025*cos(15.81*u+2.72*v)+.00129*sin(38.3*u+3.29*cos(5.7*v));
      const drop=max(h,b)+(throwOnly?.177:.03)*min(h,b);
      const fold=.043*sin(20*(h-b)+.36*sign)*corner;
      const X=sign*(half+w+.004*a*side+.005*a*wrinkle+rise*.85*a*(1-.8*c)*atSide[sign<0?0:1](v,h/deep)+.225*h*corner+.085*a*h+fold);
      const Z=foot+l+c*fall+corner*(.074*b-fold);
      const tuck=exp(-((v-head-.17-.014*sin(5*u))**2)*236);
      const curl=throwOnly?.006*sin(17*v+1.17*side)+.008*sin(21*v+1.13*u)+.009*sin(31*v+.48*u):.021*tuck;
      let y=top-drop+ridge+curl+.004*sin(u*19+v*2)*c-(throwOnly?.026:-.004)*corner+.26*fold;
      const floor=P.height+.009;
      y=floor+Math.log1p(exp((y-floor)*92))/92;
      p.setXYZ(k,x+X,y,z+Z);uv.setXY(k,u,v);
    }
    geo.computeVertexNormals();
    const kind=throwOnly?THROW:QUILT;
    g.add(geo,kind,0,0,0,0);
    const hem=(n,at)=>{
      const path=[];for(let i=0;i<=n;i++)path.push(V().fromBufferAttribute(p,at(i)));
      line(g,kind,path,throwOnly?.0045:.0052,1,n,6);      // (a turned and stitched edge, not a rope)
    };
    for(const j of [0,nz])hem(nx,i=>j*(nx+1)+i);
    for(const i of [0,nx])hem(nz,j=>j*(nx+1)+i);
  }
  function maple(g,x,y,z,h,seed){
    const main=random(seed),rnd=main;
    const side=random(seed+77);
    function leaf(tip,angle,tilt,size,rnd=main){
      const start=g.p.length;
      const ink=.14+rnd()*.838;
      for(let j=-3;j<=3;j++){
        const a=angle+j*.627,L=size*(1-.073*j*j)*(.948+.115*rnd());
        const w=size*(.158-.014*abs(j)),X=cos(a),Y=sin(a);
        const first=g.p.length/3;
        // Each lobe is a small roof along its rib. It swells, narrows to a long point and hangs at the tip.
        const dot=(u,v,b)=>g.point((L*u*X-w*v*Y),(L*u*Y+w*v*X),b*size,.42*sign(v)*-Y,.15+.42*sign(v)*X,.89,MAPLE,ink,u,v);
        const rows=[[.17,.50],[.34,.90],[.50,1],[.66,.76],[.82,.36]];
        const rise=u=>.30*u*(1-u)*1.55-.17*u*u*u;
        dot(0,0,0);
        for(const [u,v] of rows){dot(u,-v,rise(u)-.045*v);dot(u,0,rise(u)+.012);dot(u,v,rise(u)-.045*v)}
        dot(1,0,rise(1));
        g.i.push(first,first+1,first+2,first,first+2,first+3);
        for(let m=0;m<4;m++){const q=first+1+3*m;for(const [A,B] of [[0,1],[1,2]])g.i.push(q+A,q+A+3,q+B+3,q+A,q+B+3,q+B)}
        const q=first+13,tipAt=first+16;g.i.push(q,tipAt,q+1,q+1,tipAt,q+2);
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
        const bow=from.clone().lerp(reach,.55).add(V(0,-.018*h,0));
        line(g,BRANCH,[from,bow,reach],.0023*h,0,6,6);
        const face=PI*(rnd()+.11),size=.112*h*(.63+rnd()*.55);
        leaf(reach,face,rnd()*.96,size);
        // Maples carry their leaves in opposite pairs. The second one is younger and sits a little lower on the twig.
        const half=side(),back=reach.clone().lerp(bow,.34),held=back.clone().add(V(-.030*h*cos(face),.012*h+.02*h*half,.026*h*(half-.5)));
        rod(g,BRANCH,back,held,.0014*h,.0009*h,0,5);
        leaf(held,face+PI*(.82+.3*half),.25+half*.8,size*(.52+.26*half),side);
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
    }
    const dish=(u,w)=>.018*w*w+.011*u*u-.01*u;
    loft(WALNUT,4,3.1,3.4,(u,v,w)=>V(a+.247*u,.393+.016*v+dish(u,w),b+.269*w));
    loft(SADDLE,1,3.2,2.6,(u,v,w)=>V(a+.249*u,.44+.038*v+dish(u,w)-.006*(1-u*u)*(1-w*w),b+.275*w));
    const curve=(u,v,w)=>V(a-.224-.021*v+.143*w*w+(.029-.008*w*w)*u,
      .666+.105*v+.051*w*w+.018*v*w*w,b+.28*w*(.965+.035*v));
    loft(SADDLE,2,3.1,3.8,curve);
    // Slender walnut legs sit under the bent pan. The back stiles meet
    // the lower edge of the pad, with the centre strap on the outside.
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const foot=V(a+t*.229,.002,b+s*.228),top=V(a+t*.157,.411,b+s*.178);
        rod(g,WALNUT,foot.clone().lerp(top,.048),top,.011,.018,3,compact?10:18);
        rod(g,BRASS,foot,foot.clone().lerp(top,.056),.0115,.012,0,16);
      }
      line(g,WALNUT,[V(a-.148,.395,b+s*.194),V(a-.193,.419,b+s*.234),
        V(a-.19,.479,b+s*.238),V(a-.152,.58,b+s*.212),V(a-.132,.636,b+s*.203)],.01,3,22,10);
    }
    line(g,WALNUT,[V(a-.201,.396,b),V(a-.253,.42,b),V(a-.265,.493,b),V(a-.252,.592,b),V(a-.262,.693,b)],.013,3,24,12);
    g.disc(BRASS,a-.274,.685,b,.0065,.004,V(1,0,0),0);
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
      arch.lineTo(.2,.778);arch.lineTo(.2,.704);arch.lineTo(.359,.704);
      arch.lineTo(.359,.659);arch.bezierCurveTo(.273,.659,.242,.606,.242,.533);
      arch.lineTo(.242,.019);arch.closePath();
      const stone=new T.ExtrudeGeometry(arch,{depth:w-.024,steps:1,curveSegments:compact?10:22,
        bevelSegments:5,bevelSize:.012,bevelThickness:.012});
      stone.translate(0,0,-(w-.024)/2).rotateY(s*PI/2);
      g.add(stone,TRAVERTINE,s,cx,-.007,cz+s*(d/2-.012));
      // Let the contours rise, separate and taper back into the plaster
      // at the borders. The pair is cut from two neighbouring sections.
      const n=compact?44:86,face=new T.PlaneGeometry(1.026,1.026,n,n),p=face.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i);
        const edge=min(1,(.513-max(abs(u),abs(v)))*27);
        const x=u+s*.568;
        const bank=v+.088*sin(x*7.5+1.2*sin(6*v))+.022*sin(x*17-8*v+s)+.008*cos(v*18+x*13);
        const wave=54*bank+2*cos(11*x+2*v)-.6*sin(23*v);
        const fold=.005*sin(wave)+.003*cos(1.7*wave+1.16*s)+.006*cos(23*bank-6*x);
        p.setZ(i,edge*(.014+.76*fold)-.002);
      }
      face.computeVertexNormals();face.rotateY(-PI/2);
      g.box(RELIEF,50.801,1.858,cz+s*.568,.058,1.032,1.032,.007,0,3);
      g.add(face,RELIEF,s,50.771,1.858,cz+s*.568);
    }
    saddleChair(g,compact);
    const bloom=cz-1.027;
    // Thrown stoneware with an inset foot and a thin, flared mouth.
    const pot=[[0,0],[.084,0],[.09,.006],[.09,.016],[.101,.021],[.12,.041],[.139,.084],
      [.151,.141],[.149,.184],[.139,.219],[.12,.247],[.095,.263],[.069,.277],[.058,.289],
      [.058,.304],[.065,.308],[.066,.312],[.064,.314],[.053,.314],[.048,.305],[.047,.287],[.058,.269]];
    lathe(g,VASE,cx,.783,bloom,pot,293,compact?40:72);
    g.disc(COAL,cx,1.062,bloom,.052,.004);
    const start=g.p.length;
    maple(g,0,0,0,.52,293);
    turn(g,start,cx,1.064,bloom,1.32);
    for(let i=0;i<2;i++)book(g,cx,.783+i*.038,cz-.621,.313-.022*i,1.52+.13*i,.27);
    const x=cx-.009,z=cz+1.034;
    const stock=compact?40:76;
    lathe(g,ENAMEL,x,.783,z,[[0,0],[.121,0],[.126,.003],[.134,.006],[.136,.012],
      [.135,.018],[.13,.023],[.121,.025],[0,.025]],1,stock);
    lathe(g,BRASS,x,.788,z,[[.132,0],[.135,.001],[.135,.003],[.132,.004]],2,stock);
    lathe(g,BRASS,x,.808,z-.067,[[.018,0],[.017,.006],[.014,.008],[.014,.019],[.013,.021],[0,.021]],2,28);
    lathe(g,ENAMEL,x,.806,z+.088,[[.021,0],[.017,.016],[.012,.02],[0,.02]],2,26);
    // Straight stem, then a continuous semicircle and pivot collar.
    const arc=Array.from({length:19},(_,i)=>V(x,1.383+.113*sin(i*PI/18),z-.025+.113*cos(i*PI/18)));
    rod(g,ENAMEL,V(x,.821,z+.088),arc[0],.0085,.0085,3,16);
    line(g,ENAMEL,arc,.0085,3,compact?24:50,12);
    const cap=z-.138;
    lathe(g,BRASS,x,1.388,cap,[[.014,0],[.019,.001],[.019,.011],[.015,.015],[0,.015]],2,30);
    const dome=[[.149,.003],[.156,.003],[.158,.006]];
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
    host.SerraDrape.apply(mat,{rules:[['k==17.',.84,.72,.80],['k==18.',.95,1.,.92],['k==7.||k==8.&&id<2.',.55,.8]],light:[-.5,.7,.5],fuzz:.20});
    for(const [batch,name] of [[shell,'Plaster and stone'],[g,'Oak and maple'],[b,'Bedding'],[chairs,'Chaise at the glass'],[sheers,'Sheers']])
      root.add(batch.mesh(mat,'M3 | '+name));
    for(const m of root.children.slice()){
      const pile=host.SerraPile.grow(m,{kinds:[RUG],look:'rug',low:compact,reach:[6.,10.]});
      if(pile)root.add(pile);
    }
    return {root,update(s,phase){
      uniforms.phase.value=phase;
    }};
  }
  host.SerraSuite={create,duvet,maple,vase,book,curtain,bowl};
})(globalThis);
