// Silver Reed guest room. Metres in plan space, shared with the scan.
(function(host){
  'use strict';
  const T=host.THREE;
  const {rod,lathe,turn}=host.SerraLiving.tools;
  const {PI,sin,cos,hypot}=Math;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const METAL=5,GLOW=6,WOOD=7,LINEN=8,PAPER=16,INK=23,BRASS=26;
  const floor=.011,top=.758;
  const {desk:[L,wall,width,depth],chair:[seatX,seatZ]}=host.SerraGuestPlan;

  // Sweep a rounded rectangular section in the plane of the bend. Each
  // station is [x,y,thickness,normal angle]. The same profile works for
  // both the broad desk and the tapered members of the armchair.
  function bentOak(g,path,z,width,radius,grain,compact){
    const steps=compact?2:3,count=4*(steps+1);
    let length=0;
    function section(j,id){
      const [x,y,t,angle]=path[j],nx=cos(angle),ny=sin(angle);
      const h=t*.5,d=width*.5,r=Math.min(radius,h*.92,d*.92);
      const start=g.p.length/3;
      for(let c=0;c<4;c++)for(let i=0;i<=steps;i++){
        const a=(c+i/steps)*PI/2,u=cos(a),v=sin(a);
        const along=(c===0||c===3?1:-1)*(h-r)+r*u;
        const across=(c<2?1:-1)*(d-r)+r*v;
        g.point(x+nx*along,y+ny*along,z+across,nx*u,ny*u,v,WOOD,id,length,across);
      }
      return start;
    }
    function cap(j,which,id){
      const [x,y,,angle]=path[j],a=section(j,id);
      const n=[-sin(angle)*which,cos(angle)*which,0];
      for(let i=a;i<a+count;i++){
        g.n[i*3]=n[0];g.n[i*3+1]=n[1];g.n[i*3+2]=0;
      }
      g.point(x,y,z,...n,WOOD,id,length,0);
      for(let i=0;i<count;i++){
        const b=a+(i+1)%count;
        if(which<0)g.i.push(a+count,a+i,b);
        else g.i.push(a+count,b,a+i);
      }
    }
    let prev,seed;
    for(let j=1;j<path.length;j++){
      const [x,y,,a]=path[j],old=path[j-1];
      const id=typeof grain==='function'?grain((a+old[3])/2):grain;
      // Duplicate the ring at a change in grain direction. Interpolating
      // stock IDs across a triangle would introduce a band of pale oak.
      if(j===1)cap(0,1,id);
      if(seed!==id)prev=section(j-1,id);
      length+=hypot(x-old[0],y-old[1]);
      const next=section(j,id);
      for(let i=0;i<count;i++){
        const b=(i+1)%count;
        g.i.push(prev+i,prev+b,next+i,prev+b,next+b,next+i);
      }
      prev=next;seed=id;
    }
    cap(path.length-1,-1,seed);
  }

  function desk(g,compact){
    const R=L+width,t=.043,r=.041;
    const left=L+t/2,right=R-t/2,h=top-t/2;
    const path=[[left,floor,t,PI]],steps=compact?7:13;
    for(const side of [-1,1]){
      const x=side<0?left+r:right-r;
      for(let j=0;j<=steps;j++){
        const a=(side<0?PI:PI/2)-j*PI/(2*steps);
        path.push([x+r*cos(a),h-r+r*sin(a),t,a]);
      }
    }
    path.push([right,floor,t,0]);
    bentOak(g,path,wall+depth/2,depth,.0045,a=>sin(a)>.72?.64:2.874,compact);
    // A recessed rail ties both cheeks together behind the knee space.
    g.box(WOOD,3.515,.647,wall+.045,1.664,.108,.028,.003,.36);
    const front=wall+depth-.023,inner=3.903,outer=R-t;
    const z0=wall+.048,span=outer-inner,cx=(outer+inner)/2;
    // Floor-standing pedestal. The drawer slips sit just inside the oak
    // return. The dark carcass behind defines each 4 mm reveal.
    g.box(WOOD,inner-.012,.387,(z0+front)/2,.024,.656,front-z0,.003,2.83);
    g.box(INK,cx,.38,(z0+front-.023)/2,span,.642,front-z0-.023,.002);
    g.box(WOOD,cx,.066,(z0+front)/2,span,.014,front-z0,.002,.37);
    for(const x of [inner+.008,outer-.034])for(const z of [z0+.037,front-.038])
      g.box(WOOD,x,(floor+.059)/2,z,.037,.059-floor,.037,.003,2.84);
    const pitch=.635/6;
    for(let j=0;j<6;j++){
      const y=.073+(j+.5)*pitch;
      g.box(WOOD,cx,y,front-.0115,span-.006,pitch-.004,.023,.003,.47+.058*j,2);
      for(const s of [-1,1]){
        const x=cx+.055*s;
        rod(g,BRASS,V(x,y+.017,front),V(x,y+.017,front+.018),.0045,.0036,.39,8);
      }
      g.box(BRASS,cx,y+.017,front+.018,.137,.0068,.008,.003,.83);
    }
  }

  function chair(g,compact){
    const first=g.p.length;
    // The two rear legs flare towards the floor, then lean back to hold
    // the upholstered panel. The forelegs turn directly into the arms.
    const rear=[
      [.262,floor,.024,PI],[.206,.312,.035,PI+.11],[.199,.402,.042,PI],
      [.194,.495,.045,PI-.022],[.195,.575,.044,PI-.058],
      [.207,.653,.038,PI-.17],[.223,.716,.032,PI-.19],
      [.224,.721,.029,PI-.19],[.225,.724,.022,PI-.19]
    ];
    const arm=[[-.224,floor,.023,PI],[-.199,.316,.033,PI-.063],
      [-.192,.406,.036,PI-.036],[-.19,.56,.032,PI]];
    const steps=compact?6:10;
    for(let i=0;i<=steps;i++){
      const a=PI-i*(PI/2)/steps;
      arm.push([-.158+.032*cos(a),.58+.032*sin(a),.032,a]);
    }
    arm.push([-.083,.61,.032,1.54],[.042,.602,.033,1.51],[.096,.602,.034,1.61],
      [.133,.607,.037,1.82],[.162,.62,.036,2.18],[.182,.642,.033,2.57],
      [.199,.677,.033,2.78],[.213,.703,.028,2.91]);
    for(const s of [-1,1]){
      const start=g.p.length;
      bentOak(g,rear,0,.036,.007,2.833,compact);
      bentOak(g,arm,0,.039,.008,a=>a<2.3?3.38:2.857,compact);
      turn(g,start,s*.244,0,0,-PI/2);
      g.box(WOOD,s*.244,.35,.001,.036,.053,.395,.006,3.42,2);
    }
    for(const z of [-.193,.192])g.box(WOOD,0,.35,z,.457,.053,.034,.005,.47);
    g.box(WOOD,0,.366,0,.461,.021,.359,.005,.35);
    // The two tenoned rails are parallel to the support plane. Keep the
    // back cushion just in front of the rails, clear of the bent posts.
    const lean=.181,cy=.644,cz=.156;
    for(const u of [-.066,.024]){
      const k=g.p.length;
      g.box(WOOD,0,0,0,.474,.024,.024,.004,.51);
      turn(g,k,0,cy+u*cos(lean)-.0507*sin(lean),cz+u*sin(lean)+.0507*cos(lean),0,lean);
    }
    const deskPad=host.SerraGuests.tailoredPad;
    deskPad(g,.4172,-.009,.44,.457,.081,.031,0,false,compact,.38);
    deskPad(g,cy,cz,.44,.285,.077,.029,-PI/2+lean,true,compact,.82);
    turn(g,first,seatX,0,seatZ,0);
  }

  function stationery(g){
    // Two case-bound notebooks, with a separate text block and rounded spine.
    for(let i=0;i<2;i++){
      const first=g.p.length;
      g.box(PAPER,0,.015,0,.297,.024,.203,.002,i);
      for(const y of [.0015,.0285])g.box(PAPER,0,y,0,.303,.003,.209,.001,3+i);
      g.box(PAPER,0,.015,.102,.303,.029,.006,.002,3+i);
      turn(g,first,3.302+i*.002,top+i*.03,17.789,i?-.046:.013);
    }
    const open=g.p.length,arch=u=>.011+.012*sin(PI*u)*(.91+.52*(1-u));
    g.box(WOOD,0,.002,0,.362,.004,.239,.001,.39);
    for(const s of [-1,1]){
      g.box(PAPER,s*.089,.007,0,.176,.006,.231,.002,2);
      const base=g.p.length/3;
      for(let i=0;i<=16;i++){
        const u=i/16,y=arch(u),slope=(arch(u+.001)-arch(u-.001))/.000354;
        const n=V(-s*slope,1,0).normalize();
        for(const z of [-.114,.114])g.point(s*u*.177,y,z,n.x,n.y,0,PAPER,s<0?5:6,u,z);
        const a=base+i*2;
        if(i){
          if(s>0)g.i.push(a-2,a-1,a,a-1,a+1,a);
          else g.i.push(a-2,a,a-1,a-1,a,a+1);
        }
      }
    }
    // The lacquer barrel lies on the arched right leaf. The narrow clip
    // folds over the cap and the nib projects from a spun brass collar.
    const x=.121,y=arch(x/.177)+.0055;
    rod(g,INK,V(x,y,-.078),V(x,y,.062),.0056,.0052,.77,12);
    rod(g,BRASS,V(x,y,.028),V(x,y,.033),.0058,.0058,.67,12);
    rod(g,BRASS,V(x,y,.062),V(x,y,.074),.0052,.0006,.67,12);
    g.box(BRASS,x,y+.006,-.072,.003,.005,.006,.001);
    g.box(BRASS,x,y+.008,-.055,.003,.0018,.038,.0008);
    turn(g,open,3.465,top,18.057,-.077);
  }

  function lamp(g,compact){
    const x=4.185,z=17.815,X=3.872,Z=17.95;
    const n=compact?24:40;
    lathe(g,METAL,x,top,z,[[.001,0],[.095,0],[.103,.003],[.104,.006],
      [.104,.019],[.102,.022],[.096,.024],[.001,.024]],.2,n);
    const r=.045,h=1.312,d=hypot(X-x,Z-z);
    const stem=g.p.length;
    const sides=compact?8:12;
    rod(g,METAL,V(0,top+.022,0),V(0,h-r,0),.009,.009,.23,sides);
    const elbow=new T.TorusGeometry(r,.009,sides,compact?9:14,PI/2).rotateZ(PI/2);
    g.add(elbow,METAL,.23,r,h-r,0);
    rod(g,METAL,V(r,h,0),V(d,h,0),.009,.009,.23,sides);
    turn(g,stem,x,0,z,Math.atan2(z-Z,X-x));
    lathe(g,METAL,X,1.235,Z,[[.042,0],[.046,0],[.048,.002],[.048,.084],
      [.047,.087],[.044,.089],[.001,.089]],.37,n);
    g.disc(GLOW,X,1.236,Z,.042,.002,undefined,.94);
  }
  function build(g,compact,sprig){
    desk(g,compact);
    chair(g,compact);
    stationery(g);
    sprig(g,2.968,top,17.85);
    lamp(g,compact);
  }
  host.SerraWriting={build};
})(globalThis);
