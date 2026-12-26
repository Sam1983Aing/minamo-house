// Casa Serra · guest wing. Use the drawing's metres x,z and height y.
// Each batch keeps the same stock attribute as the entry and living room.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {wall,rod,line,lathe,turn,pebble,pad}=host.SerraLiving.tools;
  const {PI,sin,cos,abs,max,min,sqrt,exp}=Math,TAU=2*PI;
  const V=(...v)=>new T.Vector3(...v),up=V(0,1,0);
  const LIME=0,CEIL=1,FLOOR=2,STONE=3,ART=4,METAL=5,GLOW=6,WOOD=7,
    LINEN=8,WOOL=9,POT=10,BARK=11,LEAF=12,MOSS=13,RUSH=14,
    CHINA=15,PAPER=16,SKY=17,QUILT=18,THROW=19,TEA=21,NEEDLE=22,INK=23,BUD=27;
  const WALNUT=40,BOTTLE=41,TWIG=42,MAPLE=43;
  function bedroom(b,centre,tea,compact){
    const s=centre-4,n=centre+4;
    // Two floor rectangles meet the vanity return without covering the sill.
    const edges=[[.1,tea?s+1.60:s+.1,4.654,tea?n-.1:n-1.60],
      [4.654,s+.1,8.887,n-.1]];
    for(const [x,z,X,Z] of edges){
      wall(b,FLOOR,x,z,X,Z,-.016,.011);
      wall(b,CEIL,x,z,X,Z,3.553,3.592);
    }
    const horiz=(z,x,X,h=0)=>wall(b,LIME,x,z-.015,X,z+.015,h,3.565);
    const vert=(x,z,Z,h=0)=>wall(b,LIME,x-.015,z,x+.015,Z,h,3.565);
    if(tea){
      // Carry the same planks through the jambs to the hall tile.
      wall(b,FLOOR,8.887,19.01,9,20.19,-.016,.011);
      horiz(n-.14,.105,8.89);horiz(s+.13,4.646,8.89);
      const {z,half,bottom,top}=host.SerraGuestPlan.alcove;
      vert(8.86,s+.11,z-half);vert(8.86,z+half,19);
      wall(b,LIME,8.845,z-half,8.875,z+half,0,bottom);
      vert(8.86,z-half,z+half,top);
      vert(8.86,20.2,n-.1);vert(8.86,19,20.2,2.98);
      doorAlcove(b,compact);

    }else{
      // Continuous plaster and real openings. The east side is one
      // uninterrupted wall, the landing opens along the north return.
      horiz(8.14,.105,7.52);horiz(8.14,8.62,8.89);horiz(8.14,7.52,8.62,2.98);
      vert(8.857,8.133,15.88);horiz(15.86,4.645,8.89);
      vert(.215,8.12,9.5);
      wall(b,LIME,.151,9.455,.20,9.5,0,3.565);
    }
    const ret=tea?17.604:14.396,lo=tea?16.29:14.77;
    horiz(ret,.104,4.662);
    vert(4.647,tea?16.1:14.39,lo);vert(4.647,lo+.94,tea?17.602:15.9);
    vert(4.647,lo,lo+.94,2.5);
    // Window reveals and slender black perimeter.
    const [first,last]=tea?host.SerraGuestPlan.glass:[centre-2.5,centre+2.5];
    for(let j=0;j<=3;j++)b.box(METAL,tea?host.SerraGuestPlan.sun.frameX:.103,1.785,first+j*(last-first)/3,.096,3.54,.064,.003);
    for(const y of [.046,3.521])b.box(METAL,.115,y,(first+last)*.5,.074,.068,last-first+.02,.003);
    // Use the same regressed lens and eased rim in both bedrooms.
    function pin(x,z,level){
      lampRing(b,x,3.553,z,-1,.052,.026,.009,24);
      b.disc(GLOW,x,3.552,z,.026,.002,up,level);
    }
    if(tea){
      for(const x of [1.38,3.285,5.19,7.095])for(const dz of [-2.03,.18,2.39])pin(x,centre+dz,.34);
    }else{
      for(const x of [1.48,3.724,5.57,7.85]){
        for(const z of [9.55,12.29])pin(x,z,.31);
        // Stop the first two rows in front of the bathroom wall.
        pin(x,x<4.65?13.81:14.97,.31);
      }
      pin(host.SerraGuestPlan.indigo.moon[0],15.39,1.14);
    }
  }
  // Recess the five boards into the partition. The face projects only 7 mm
  // past the plaster. All of the contents travel with the room's survey.
  function doorAlcove(g,compact){
    const {z,half,bottom,top,front,back,lip,vaseX,vaseOffset}=host.SerraGuestPlan.alcove;
    const left=z-half,right=z+half,sill=bottom+lip,head=top-lip;
    const board=(x0,x1,z0,z1,y0,y1,seed)=>
      wall(g,WALNUT,x0,z0,x1,z1,y0,y1,.0018,seed,compact?1:3);
    board(back,back+.012,left,right,bottom,top,2.87);
    board(front,back,left,left+lip,bottom,top,2.93);
    board(front,back,right-lip,right,bottom,top,2.81);
    board(front,back,left+lip,right-lip,bottom,sill,3.74);
    board(front,back,left+lip,right-lip,head,top,3.29);
    // Bottle in charcoal stoneware. Turn a small foot, a smooth shoulder
    // and a rolled rim. Continue down the inside to leave an open mouth.
    const vz=z+vaseOffset;
    lathe(g,BOTTLE,vaseX,sill,vz,[
      [0,0],[.066,0],[.072,.002],[.076,.005],[.08,.011],[.084,.02],
      [.086,.036],[.087,.059],[.087,.251],[.086,.272],[.083,.294],
      [.079,.31],[.073,.322],[.066,.332],[.054,.344],[.041,.354],
      [.033,.362],[.029,.369],[.027,.378],[.026,.394],[.026,.429],
      [.028,.436],[.028,.439],[.026,.441],[.022,.441],[.02,.438],
      [.02,.39],[.023,.366],[0,.329]
    ],.27,compact?24:44);
    // A single cutting. Forks start at nodes on the main stem. The plane
    // of each spray tilts around the stalk, with tips falling under gravity.
    const rand=random(761);
    const point=(u,h,d=0)=>V(vaseX+d,sill+.441+h,vz+u);
    function stem(path,r,t){
      const radius=i=>r+(t-r)*i/(path.length-1);
      for(let i=1;i<path.length;i++)
        rod(g,TWIG,path[i-1],path[i],radius(i-1),radius(i),rand(),compact?5:7);
      return path;
    }
    const trunk=stem([point(-.004,-.058),point(.002,.032),point(.025,.102,.012),
      point(.069,.175),point(.112,.252,-.011),point(.153,.308,-.006),
      point(.205,.398,.014),point(.251,.452,.011),point(.299,.558,-.008)],.0061,.0023);
    function leaf(a,angle,r){
      const tint=rand(),tilt=.45+.53*rand(),twist=rand()-.5;
      const rotation=angle*PI/180;
      const node=a.clone().add(V(.011*twist,.017*cos(rotation),.021*sin(rotation)));
      rod(g,TWIG,a,node,.00135,.0008,tint,4);
      const origin=g.p.length/3;
      g.point(node.x,node.y,node.z,-1,.4,0,MAPLE,tint,0,0);
      // Each lobe folds either side of its midrib. Store radial position
      // and distance from the vein for the translucent bronze margins.
      for(let j=-3;j<=3;j++){
        const extent=r*(1-.047*j*j)*(.93+.14*rand());
        const a0=rotation+j*.605;
        const start=g.p.length/3;
        for(const [u,v] of [[-.302,.27],[-.217,.57],[-.116,.69],[0,1],[.116,.69],[.217,.57],[.302,.27]]){
          const along=cos(a0+u)*extent*v,across=sin(a0+u)*extent*v;
          const curl=r*v*v;
          g.point(node.x+along*(1-tilt)+across*twist-.16*curl,
            node.y+along*tilt-.32*curl,node.z+across,
            -1,.35-v*.47,.58*twist+u,MAPLE,tint,u,v);
        }
        for(let i=0;i<6;i++)g.i.push(origin,start+i,start+i+1);
        if(j>-3)g.i.push(origin,start-1,start);
      }
    }
    function spray(base,path,angle,size){
      const nodes=stem([base,...path],.0031,.00136);
      leaf(nodes[1],angle-77,size*.92);
      leaf(nodes[2],angle,size);
      leaf(nodes[2],angle+74,size*.8);
    }
    spray(trunk[2],[point(-.032,.176,.018),point(-.079,.195,.012)],-81,.075);
    spray(trunk[3],[point(.147,.21,.026),point(.212,.26,.028)],65,.076);
    spray(trunk[4],[point(.042,.328,-.016),point(.012,.356,-.022)],-52,.069);
    spray(trunk[5],[point(.237,.306,-.018),point(.302,.291,-.023)],107,.066);
    spray(trunk[6],[point(.153,.453,-.021),point(.112,.456,-.02)],-83,.065);
    spray(trunk[7],[point(.309,.475,.028),point(.375,.472,.028)],110,.061);
    spray(trunk[7],[point(.225,.533,.023),point(.263,.58,.016)],-44,.05);
    leaf(trunk[8],54,.061);leaf(trunk[8],114,.063);
  }
  function wardrobe(g,x,z,sign){
    // Shadow gaps between quarter-sawn stiles, with integral finger pulls.
    g.box(METAL,x,1.756,z,2.74,3.49,.512,.006);
    // The view out of C5 looks along the exposed end of this case.
    // Carry the first door's quarter-sawn oak back to the plaster.
    g.box(WOOD,x-1.379,1.797,z-sign*.031,.020,3.457,.532,.002,2.0);
    for(let j=-1;j<=1;j++){
      const X=x+.92*j;
      g.box(WOOD,X,1.797,z+sign*.262,.911,3.457,.044,.005,2.12+.12*j);
      g.box(METAL,X+.345,.984,z+sign*.285,.029,.422,.009,.004);
      g.box(WOOD,X+.37,.984,z+sign*.296,.025,.431,.028,.004,2.49);
    }
  }
  // The two A5 layers share the same unrolled crown, including the samples
  // at the wool edges. Roll the wool 13 mm outside the cotton on the turn.
  function silverLinen(b,width,y,end,seed,wool,low){
    const r=.108,arc=r*PI/2,half=width/2+.024,foot=end-.129;
    const lo=1.416,hi=2.038;
    const grid=(start,runs)=>{
      const out=[start];
      for(const [next,n] of runs){
        for(let i=1;i<=n;i++)out.push(start+(next-start)*i/n);
        start=next;
      }
      return out;
    };
    const halfU=grid(0,[[half,low?17:35],[half+arc,low?5:9],
      [half+arc+.157,low?4:7],...(wool?[]:[[half+arc+.191,2]])]);
    const U=halfU.slice(1).reverse().map(x=>-x).concat(halfU);
    const rows=grid(wool?lo:.695,[...(wool?[]:[[lo,low?15:30]]),[hi,low?14:28],
      ...(wool?[]:[[foot,low?4:9],[foot+arc,low?5:9],[foot+arc+.19,low?5:8]])]);
    const nx=U.length-1,nz=rows.length-1;
    const geo=new T.PlaneGeometry(1,1,nx,nz),{position:p,uv}=geo.attributes;
    const lifts=wool?new Float32Array(p.count):null;
    const bend=d=>{
      const a=min(PI*.5,max(0,d/r));
      return [min(0,d)+r*sin(a),r*(1-cos(a))+max(0,d-arc),sin(a),cos(a)];
    };
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=U[i],v=rows[j],s=Math.sign(u),k=j*(nx+1)+i;
      const [w,h,a,c]=bend(abs(u)-half),[l,f,t]=bend(v-foot);
      const roll=a*t,drop=sqrt(h*h+f*f);
      // A diagonal pinch feeds surplus cloth into the hanging corner.
      // Let its tip fall under its own weight. Ease the vertical folds
      // into the plane of the upper surface before the cotton turns.
      const diagonal=h-f;
      const fan=(.119*roll+48*h*h*f*f)*diagonal;
      const tuck=roll*(.038*exp(-23*diagonal*diagonal)+.003*sin(31*diagonal));
      const side=sin(v*15+2*sin(v*7)+3*u)+.46*cos(v*39+9*h-2*u);
      const toe=sin(24*u+2.1*sin(12*u)+3*f)+.43*sin(54*u+6*f+9*sin(4*u));
      const body=.005*sin(9*u+v*4+seed)+.0032*cos(21*v+sin(5*u+v*8))
        +.0019*sin(32*u-v*7+1.7*sin(4*v+2*u))+.006*cos(8*v+seed)*exp(-2*u*u);
      const ridge=v-1.145+.009*sin(7*u+1.71)+.002*cos(14*u);
      const pop=.033*exp(-137*(v-.79+.025*sin(8*u))**2)
        +.012*exp(-186*ridge*ridge)-.004*exp(-1100*(ridge-.065)**2);
      const edgeFold=exp(-15*(abs(u)-.87)**2);
      const tension=sin(46*u+4*f+1.9*sin(11*u+f*8)+s*.2);
      let x=s*(half+w+a*(.058*h+(.0031+.018*h)*side*(1.-.92*t))+tuck+fan);
      let z=-foot-l-t*(.059*f+((.0024+.012*f)*toe+.011*f*tension)*(1.-.94*a))-tuck+fan;
      let height=y-drop+body+pop-.004*roll+.006*(h*side+f*toe)
        +.003*edgeFold*sin(17*v+3*sin(4*u+v)+u*9)
        +.005*exp(-63*(v-2.375)**2)*tension;
      if(wool){
        const rib=.0019*sin(v*120+2.5*u)+.001*sin(v*52+4*u);
        const lift=.013+rib+.0015*side;
        lifts[k]=lift;
        x+=s*a*lift;
        height+=c*lift;
      }else{
        // Under the lumbar, flatten the folded edge and keep the 6 mm
        // welt against the cushion without pulling through its underside.
        const weight=T.MathUtils.smoothstep(.571-abs(u),0,.15)*T.MathUtils.smoothstep(.91-v,0,.14);
        height+=weight*(y+.003-height);
      }
      p.setXYZ(k,x,height,z);uv.setXY(k,u,v);
    }
    // Positive winding along local +Y at the crown.
    const idx=geo.index.array;
    for(let i=0;i<idx.length;i+=3){
      const next=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=next;
    }
    geo.computeVertexNormals();
    b.add(geo,wool?THROW:QUILT,seed,0,0,0);
    if(wool){
      // Turn the binding back to the cotton in one continuous loop. Use
      // the edge vertices themselves so the seam follows every short fold.
      const boundary=[],ring=nx+1;
      for(let i=0;i<nx;i++)boundary.push(i);
      for(let j=0;j<nz;j++)boundary.push(j*ring+nx);
      for(let i=nx;i>0;i--)boundary.push(nz*ring+i);
      for(let j=nz;j>0;j--)boundary.push(j*ring);
      const count=boundary.length,start=b.p.length/3;
      const pos=i=>V().fromBufferAttribute(p,boundary[(i+count)%count]);
      const seam=boundary.map((k,i)=>{
        const u=uv.getX(k),v=uv.getY(k),[, ,a,c]=bend(abs(u)-half);
        const normal=V(Math.sign(u)*a,c,0);
        const outward=pos(i+1).sub(pos(i-1)).cross(normal).normalize();
        return {u,v,normal,outward,top:pos(i),height:lifts[k]-.0016};
      });
      for(const [layer,depth,flare,tilt] of [[0,0,0,.33],[1,.27,.0032,1.23],[2,.73,.0032,1.91],[3,1,0,2.78]]){
        for(let i=0;i<count;i++){
          const {u,v,top,outward,normal,height}=seam[i];
          const q=top.clone().addScaledVector(normal,-height*depth).addScaledVector(outward,flare);
          const n=normal.clone().multiplyScalar(cos(tilt)).addScaledVector(outward,sin(tilt));
          b.point(q.x,q.y,q.z,n.x,n.y,n.z,THROW,.9,u,v);
          if(layer){
            const x=start+layer*count+i,z=start+layer*count+(i+1)%count;
            b.i.push(x-count,x,z-count,x,z,z-count);
          }
        }
      }
      return;
    }
    for(const j of [0,nz]){
      const hem=[];for(let i=0;i<=nx;i++)hem.push(V().fromBufferAttribute(p,j*(nx+1)+i));
      line(b,LINEN,hem,.006,seed,nx,6);
    }
    for(const i of [0,nx]){
      const hem=[];for(let j=0;j<=nz;j++)hem.push(V().fromBufferAttribute(p,j*(nx+1)+i));
      line(b,LINEN,hem,.005,seed,nz,6);
    }
  }
  // Plane coordinates are rest distances along each yarn. Wrap the outer
  // 90 degrees over a radius, then let the loose cloth fall vertically.
  function twinCover(b,width,y,end,seed,throwOnly,low){
    const r=throwOnly?.118:.096,half=width/2+.031,ub=half+r*PI/2+(throwOnly?.166:.225);
    const top=throwOnly?1.475:.558,base=throwOnly?1.98:end+.309;
    const nx=low?52:172,nz=throwOnly?(low?12:40):(low?46:132);
    const geo=new T.PlaneGeometry(1,1,nx,nz),{position:p,uv}=geo.attributes;
    function bend(d){
      const a=min(PI*.5,max(0,d/r));
      return [min(0,d)+r*sin(a),r*(1-cos(a))+max(0,d-PI*r*.5),sin(a)];
    }
    function point(u,v){
      let [w,h,a]=bend(abs(u)-half),[l,k,t]=bend(v-end+.129);
      // Round the foot corner the cloth turns on one soft radius, its own corner cut round, and the length it has too much
      // stands out as an ear with a fold on either side. (Both overhangs added up before, and the panels cut each other.)
      const over=abs(u)-half,foot=v-end+.129;
      if(over>0&&foot>0){
        const d=max(over,foot),g=(over>foot?foot/over:2-over/foot)*PI/4,[W,H,A]=bend(d),full=min(1,H/.24);
        const out=W+.050*full*sin(2*g)**2+.011*full*sin(6*g)**2*sin(2*g);
        w=out*cos(g);l=out*sin(g);h=k=H/1.218;a=A*cos(g);t=0;
      }
      const wave=sin(22*v+seed+u*4)+.48*cos(44*u+2*sin(v*9)+seed)+.26*sin(u*77-v*24);
      const ridge=.008*sin(u*9+v*4+seed)+.0045*wave+.012*cos(8*v+seed)*exp(-2*u*u);
      const s=Math.sign(u),corner=a*t;
      const x=s*(half+w+(.008*wave+.036*h+.047*corner)*a);
      const z=-end+.129-l-t*(.009*sin(u*37+v*3)+corner*.026);
      // Extra fabric at the two foot corners gathers in a single mitre.
      const height=y-max(h,k)-.218*min(h,k)+ridge+.011*corner*sin(48*(h-k))
        +.017*exp(-(((v-top)*30)**2))*(!throwOnly?1:0);
      // The inner and outer corners of a blanket have different overhang.
      const cornerFold=corner*.017*sin(47*(h-k)+2.8*u);
      const tuck=exp(-((v-top)**2)*168)*.016;
      return V(x+s*cornerFold,height+cornerFold-.021*a*max(0,u)-tuck,z+cornerFold);
    }
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=(i/nx*2-1)*ub,v=top+j/nz*(base-top),q=point(u,v),k=j*(nx+1)+i;
      // A soft return over the foot. Gather the extra length of the two
      // corners on top of the platform without exposing an empty underside.
      const side=Math.sign(u),lip=max(0,abs(u)-half),toe=max(0,v-end+.118);
      const t=sin(26*u+19*v+2.66*seed)+.41*sin(62*u-11*v+.4);
      q.y+=.0034*t+.012*sin(13*u+seed*4)*exp(-((v-1.4)**2)*2.6);
      const drape=exp(-38*(abs(u)-.579)**2);
      const cap=exp(-44*(v-top)**2);
      const soft=sin(u*8.23+15*seed+v*2.14);
      q.z-=toe*(.037*t+.059*soft+.028*sin(44*u+7*seed));
      q.z-=.014*soft*cap;
      q.y+=drape*.012*sin(v*15.71-5.12*u+seed*11.218);
      if(!throwOnly){
        q.y+=.047*exp(-196*(v-.701-.029*soft)**2)+.011*soft*cap;
        q.x+=Math.sign(u)*.026*drape*toe;
      }
      q.x+=side*lip*.054*sin(v*26+8*lip+seed);
      q.y=.225+Math.log1p(exp(97*(q.y-.225)))/97;
      p.setXYZ(k,q.x,q.y,q.z);uv.setXY(k,u,v);
    }
    geo.computeVertexNormals();b.add(geo,throwOnly?THROW:QUILT,seed,0,0,0);
    // The edge is the same cloth turned under, no thicker than a finger. (It was a grey cord as fat as a garden hose.)
    function selvedge(path,n){
      const roll=new T.TubeGeometry(new T.CatmullRomCurve3(path),n,throwOnly?.0065:.0078,8),w=roll.attributes.uv;
      for(let i=0;i<w.count;i++)w.setXY(i,.0258+.0002*w.getX(i),.0258);
      b.add(roll,throwOnly?THROW:QUILT,seed,0,0,0);
    }
    for(const j of [0,nz]){
      const hem=[];for(let i=0;i<=nx;i++)hem.push(V().fromBufferAttribute(p,j*(nx+1)+i));
      selvedge(hem,nx);
    }
    for(const i of [0,nx]){
      const hem=[];for(let j=0;j<=nz;j++)hem.push(V().fromBufferAttribute(p,j*(nx+1)+i));
      selvedge(hem,nz);
    }
  }
  // A5 pillowcases. Sew the two panels together along a thin flange.
  // The two shared leaning planes describe how the filling flattens
  // between rows. Coordinates in the weave stay with the cut fabric.
  function pillow(g,row,side,base,low){
    const rear=row===0,accent=row===2;
    const [hw,hh]=host.SerraGuestPlan.pillowCases[row];
    const depth=rear?.119:accent?.099:.105;
    const nx=low?28:42,ny=accent?(low?12:20):(low?18:28);
    const stride=nx+1,face=stride*(ny+1),pos=new Float32Array(6*face);
    const uv=new Float32Array(4*face),idx=[],phase=1.34+row*5.117+side*1.751;
    const cx=side*(rear?.397:.371)+(accent?.007:0);
    const floor=base+.244+(accent?.05055:.00015),edge=accent?.006:.012;
    // Round just the compressed part of the fill. The contact patch has a
    // common tangent, even along the crest of a wrinkle.
    function above(x,limit,r){
      const a=x-limit;
      return a<=-r?limit:a>=r?x:limit+(a+r)*(a+r)/(4*r);
    }
    // Cosine spacing reserves extra rings for the turned edge.
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=-cos(PI*i/nx),v=-cos(PI*j/ny);
      const a=(1-abs(u))*hw,b=(1-abs(v))*hh;
      const tx=u*hw,ty=v*hh;
      // Radius the corners of the flange in its own plane. Warp reduces
      // toward the bottom so the bearing edge lies flat along the mattress.
      const r=.013,rx=max(0,r-a),ry=max(0,r-b);
      const soften=d=>1-sqrt(1-.385*(d/r)**2);
      const t=(1+v)*.5;
      const x=cx+tx-u*((side*u<0?.009:.017)*(1-v*v)+.002*sin(v*6+phase))
                +.003*v*sin(phase)-Math.sign(u)*soften(ry)*rx;
      const hem=accent?.011:.024;
      const lift=.005*sin(9*tx+phase)+.003*sin(19*tx+2*v+phase);
      const lean=(accent?-.018:side*.032+.020*sin(phase))*tx;
      const y=floor+(v+1)*hh+t*(lean+lift-hem*(1-u*u))
                +.008*(1-t)*u**6-Math.sign(v)*soften(rx)*ry;
      const h=y-base-.244;
      const first=-.431+.213*(h-.22),second=-.606+.188*(h-.2);
      const top=rear?-.234+.017*(1-u*u)*max(0,1-((y-.731)/.332)**2):accent?second-.0005:first-.0005;
      const bottom=rear?first+.0005:accent?-1:second+.0005;
      const z0=(rear?-.334:accent?-.68:-.519)
               +(h-.2)*(rear?.202:accent?.23:.216)+.008*u*cos(phase)
               +.005*sin(u*6+v*3+phase)+.009*v*v+(accent?.019*max(0,-v)**3:0);
      const gain=d=>1-exp(-max(0,d-edge)*21);
      const fill=sqrt(gain(a)*gain(b))*(.84+.16*(1-u*u)*(1-v*v));
      const cross=.004*sin(55*tx+v*3.6+phase)+.002*sin(104*tx+phase*2-v*4);
      const folds=exp(-b*17)*cross+exp(-a*18)*.0045*sin(67*ty+3*u+phase);
      const roll=.0012*exp(-(((min(a,b)-.004)*310)**2));
      const half=.0024+roll+depth*fill;
      const n=j*stride+i;
      for(let f=0;f<2;f++){
        const k=n+f*face;
        const z=z0+folds+(f?half:-half);
        pos[k*3]=x;pos[k*3+1]=y;
        pos[k*3+2]=-above(-above(z,bottom,.019),-top,.016);
        uv[k*2]=tx;uv[k*2+1]=ty;
        if(i&&j){
          const l=k-stride-1,r=k-stride;
          if(f)idx.push(l,r,k,l,k,k-1);
          else idx.push(l,k,r,l,k-1,k);
        }
      }
    }
    function join(a,b){idx.push(a,b,b+face,a,b+face,a+face);}
    for(let i=0;i<nx;i++){join(i,i+1);join(face-1-i,face-2-i);}
    for(let j=0;j<ny;j++){join((j+1)*stride,j*stride);join(j*stride+nx,(j+1)*stride+nx);}
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    g.add(geo,LINEN,rear?.47:accent?3.24:.81,0,0,0);
  }
  function bedding(g,x,z,w,angle,base,seed,low){
    const start=g.p.length,queen=w>1.5;
    const mattress=host.SerraGuestPlan.mattress;
    g.box(LINEN,0,base+.122,queen?mattress[1]-z:-1.174,w,.244,queen?mattress[3]:2.061,.072,.25,4);
    if(!queen){
      twinCover(g,w,base+.353,2.372,seed,false,low);
      twinCover(g,w,base+.379,2.372,seed,true,low);
      for(const s of [-1,1]){
        pad(g,s*.28,base+.484,-.317,.542,.511,.221,.065,.028*s,.261,.51+seed*.12,2,low,-.044*s+.071*(seed-.5));
      }
      pad(g,.028*(seed-.42),base+.507,-.59,.698,.254,.165,.069,.018,.178,1.365,2,low,.068*(seed-.3));
      turn(g,start,x,0,z,angle);return;
    }
    silverLinen(g,w,base+.286,2.372,seed,false,low);
    silverLinen(g,w,base+.286,2.372,seed,true,low);
    for(const side of [-1,1]){
      pillow(g,0,side,base,low);
      pillow(g,1,side,base,low);
    }
    pillow(g,2,0,base,low);
    turn(g,start,x,0,z,angle);
  }
  // The iron kettle sits on a turned foot. Its spout is a hollow
  // sweep with a returned lip, with the dark iron body behind the bore.
  function ironPot(g,X,H,Z,low){
    const x=X-.074,z=Z,n=low?28:52;
    lathe(g,POT,x,H,z,[
      [0,.004],[.048,.004],[.051,0],[.057,0],[.059,.002],[.059,.006],
      [.072,.009],[.085,.017],[.094,.026],[.101,.038],[.104,.05],[.1045,.062],
      [.102,.075],[.097,.088],[.089,.099],[.079,.107],[.066,.113],
      [.063,.116],[.063,.12],[.061,.121],[0,.121]
    ],1.12,n);
    lathe(g,POT,x,H,z,[
      [0,.121],[.058,.121],[.06,.122],[.061,.124],[.06,.126],[.055,.127],
      [.048,.13],[.033,.133],[.019,.134],[.011,.134],[.009,.136],[.008,.14],
      [.011,.143],[.012,.147],[.01,.15],[.005,.1515],[0,.152]
    ],1.25,n);
    // Two pins pass through the cheeks of the bail. The grip has a
    // heavier section than the hinged steel wire.
    for(const s of [-1,1]){
      rod(g,POT,V(x,H+.085,z+s*.082),V(x,H+.085,z+s*.104),.012,.008,1.35,low?10:18);
      pebble(g,POT,x,H+.085,z+s*.104,.008,.008,.005,1.35,1);
    }
    line(g,METAL,[V(x,H+.085,z-.101),V(x,H+.15,z-.108),V(x,H+.209,z-.08),
      V(x,H+.236,z-.038),V(x,H+.242,z),V(x,H+.236,z+.038),
      V(x,H+.209,z+.08),V(x,H+.15,z+.108),V(x,H+.085,z+.101)],.0053,0,low?27:46,low?6:9);
    line(g,POT,[V(x,H+.232,z-.049),V(x,H+.239,z-.027),V(x,H+.242,z),
      V(x,H+.239,z+.027),V(x,H+.232,z+.049)],.0072,1.41,low?9:16,9);
    // The spout flares where it meets the belly. Turn the last ring
    // inward and sweep back down the inside, leaving the throat open.
    const path=new T.CubicBezierCurve3(V(0,.052,0),V(.028,.055,0),V(.053,.092,0),V(.071,.128,0));
    const shape=[[0,.028],[.18,.026],[.35,.021],[.53,.016],[.74,.013],[.91,.0127],
      [.98,.0137],[1,.0128],[1,.0104],[.986,.0099],[.78,.0098],[.54,.0125],[.33,.017],[0,.023]];
    const spout=new T.LatheGeometry(shape.map(([t,r])=>new T.Vector2(r,t)),low?10:20);
    const p=spout.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=p.getY(i),a=path.getPoint(t),b=path.getTangent(t);
      p.setXYZ(i,.087+a.x+b.y*p.getX(i),a.y-b.x*p.getX(i),p.getZ(i));
    }
    spout.computeVertexNormals();
    // Join the duplicate meridian of the revolved surface after bending.
    const normals=spout.attributes.normal;
    for(let i=0;i<shape.length;i++){
      const j=normals.count-shape.length+i;
      const shared=V().fromBufferAttribute(normals,i).add(V().fromBufferAttribute(normals,j)).normalize();
      normals.setXYZ(i,shared.x,shared.y,shared.z);
      normals.setXYZ(j,shared.x,shared.y,shared.z);
    }
    g.add(spout.rotateY(.25),POT,1.51,x,H,z);
    for(const s of [-1,1]){
      const u=X+.098,v=z+s*.118;
      lathe(g,CHINA,u,H,v,[
        [0,.004],[.021,.004],[.023,0],[.028,0],[.029,.002],[.029,.006],
        [.033,.009],[.039,.014],[.044,.022],[.048,.033],[.05,.046],
        [.0505,.06],[.05,.069],[.049,.072],[.047,.073],[.045,.072],[.044,.069],
        [.044,.052],[.042,.036],[.039,.026],[.034,.019],[.024,.014],[0,.013]
      ],1.14,low?20:36);
      lathe(g,TEA,u,H,v,[[.044,.0547],[.04383,.05425],[.0435,.05391],
        [.043,.05365],[.0423,.05347],[.041,.0534],[0,.0534]],1.1,low?20:36);
    }
  }
  function kyusu(g,X,H,Z,white,low){
    if(!white)return ironPot(g,X,H,Z,low);
    const k=CHINA,x=X,z=Z-.112;
    lathe(g,k,x,H,z,[[0,0],[.061,0],[.083,.013],[.105,.049],[.105,.08],[.087,.11],[.062,.117],[0,.117]],.51,36);
    g.disc(k,x,H+.124,z,.068,.012);g.disc(k,x,H+.14,z,.014,.023);
    line(g,METAL,[V(x,H+.079,z-.092),V(x,H+.189,z-.095),V(x,H+.245,z),V(x,H+.189,z+.095),V(x,H+.079,z+.092)],.006,0,24);
    line(g,CHINA,[V(x,H+.05,z-.07),V(x,H+.079,z-.119),V(x,H+.117,z-.145)],.018,.4,10,12);
    g.disc(TEA,x,H+.117,z-.144,.011,.001);
    for(const s of [-1,1]){
      const a=X-.092+s*.028,b=Z+.111+s*.066;
      lathe(g,CHINA,a,H,b,[[0,0],[.028,0],[.032,.007],[.049,.032],[.052,.069],[.048,.074],[.044,.071],[.04,.036],[0,.02]]);
      g.disc(TEA,a,H+.055,b,.044,.002);
    }
  }
  function sprig(g,x,y,z,gold=false){
    lathe(g,gold?CHINA:POT,x,y,z,[[0,0],[.055,0],[.062,.005],[.075,.016],
      [.084,.027],[.092,.041],[.097,.057],[.099,.073],[.098,.086],[.095,.098],[.088,.113],
      [.076,.126],[.056,.138],[.034,.145],[.026,.15],[.023,.16],[.02,.162],[.015,.16],[.012,.127]],.75,48);
    const rng=random(gold?(x<5?229:314):88);
    for(let j=0;j<6;j++){
      const a=j*2.4+.7*(x<5?1:0),h=.32+.22*rng(),v=V(x,y+.135,z);
      const m=V(x+.084*sin(a),y+.256,z+.101*cos(a));
      const w=V(x+.191*sin(a),y+h,z+.17*cos(a));
      line(g,BARK,[v,m,w],.0024,.32,7,4);
      for(let i=0;i<6;i++){
        const start=m.clone().lerp(w,rng());
        const end=start.clone().add(V(.087*(rng()-.5),.026+.067*rng(),.102*(rng()-.5)));
        rod(g,BARK,start,end,.0016,.0009,.41,4);
        if(gold)pebble(g,BUD,end.x,end.y,end.z,.008+rng()*.004,.009+rng()*.008,.008,rng(),1);
        else g.add(new T.SphereGeometry(1,6,4).scale(.011,.024,.006).rotateZ(a+i*.41),MOSS,rng(),...end.toArray());
      }
    }
  }
  // The chair cushions are upholstered on one flat support face. Crown
  // the exposed side only, and route the piping on the straight gusset.
  function tailoredPad(g,y,z,w,d,h,r,tilt,back,low,linen){
    const start=g.p.length,m=low?12:20;
    const box=new T.BoxGeometry(2,2,2,m,low?6:10,m);
    const {position:p,normal:n,uv}=box.attributes;
    const a=w/2-r,b=h/2-r,c=d/2-r,top=back?.021:.017;
    const v=V(),outer=V();
    const inside=(x,l)=>max(-l,min(l,x));
    for(let j=0;j<p.count;j++){
      const u=sin(p.getX(j)*PI*.5),t=p.getY(j),l=sin(p.getZ(j)*PI*.5);
      outer.set(u*w*.5,t*h*.5,l*d*.5);
      v.set(inside(outer.x,a),inside(outer.y,b),inside(outer.z,c));
      outer.sub(v).normalize();
      v.addScaledVector(outer,r);
      const x=v.x/(w*.5),s=v.z/(d*.5),rise=top*max(0,outer.y);
      v.y+=rise*(1-x*x)*(1-s*s);
      outer.x+=4*rise*x*(1-s*s)/w;
      outer.z+=4*rise*s*(1-x*x)/d;
      outer.normalize();
      p.setXYZ(j,v.x,v.y,v.z);n.setXYZ(j,outer.x,outer.y,outer.z);
      uv.setXY(j,v.x,v.z);
    }
    const id=linen??(back?1.48:1.46);
    g.add(box,LINEN,id,0,0,0);
    const path=[];
    for(let i=0;i<4;i++){
      const sx=i===0||i===3?1:-1,sz=i<2?1:-1;
      for(let j=0;j<=6;j++){
        const angle=(i+j/6)*PI/2;
        path.push(V(sx*a+r*cos(angle),b-.004,sz*c+r*sin(angle)));
      }
      for(let j=1;j<9;j++){
        const t=1-j/4;
        path.push(V(sx*(i%2?a+r:a*t),b-.004,sz*(i%2?c*t:c+r)));
      }
    }
    line(g,linen?LINEN:20,path,linen?.0021:.0028,linen?.31:id,low?84:140,low?5:7,true);
    turn(g,start,0,y,z,0,tilt);
  }
  function chair(g,x,z,a,low){
    const start=g.p.length;
    // Each runner is cut from one continuous timber cheek with a curved
    // negative space between the seat and floor. Two rails tie the pair.
    for(const sign of [-1,1]){
      const s=new T.Shape();
      // Leave one bevel radius below each end so both feet bear evenly.
      s.moveTo(-.356,.008);s.lineTo(-.412,.524);
      s.quadraticCurveTo(-.414,.581,-.361,.554);
      s.bezierCurveTo(-.222,.517,-.244,.188,-.038,.171);
      s.lineTo(.324,.185);s.quadraticCurveTo(.37,.19,.37,.15);
      s.lineTo(.37,.008);s.lineTo(.323,.008);
      s.bezierCurveTo(.249,.148,-.204,.11,-.272,.008);s.closePath();
      const wood=new T.ExtrudeGeometry(s,{depth:.036,bevelSegments:2,bevelSize:.008,bevelThickness:.006,curveSegments:9});
      wood.rotateY(-PI/2);g.add(wood,WOOD,.58,.388*sign+.018,0,0);
    }
    // Rail tops are coplanar with the inclined seat. A third brace
    // connects the runners behind the inclined back rest.
    const rake=.062,lean=.41;
    for(const z0 of [.26,-.121]){
      const t=g.p.length;
      g.box(WOOD,0,0,0,.766,.064,.093,.013,.47);
      turn(g,t,0,.247+(z0-.051)*sin(rake)-.10115*cos(rake),
           .051+(z0-.051)*cos(rake)+.10115*sin(rake),0,-rake);
    }
    const t=g.p.length;
    g.box(WOOD,0,0,0,.766,.052,.032,.006,.47);
    turn(g,t,0,.419-.035*sin(lean),-.352-.035*cos(lean),0,-lean);
    const u=g.p.length;
    g.box(WOOD,0,0,0,.748,.26,.047,.019,.51,2);
    turn(g,u,0,.419,-.352,0,-lean);
    tailoredPad(g,.247,.051,.714,.627,.138,.042,-rake,false,low);
    tailoredPad(g,.5116,-.28734,.714,.431,.145,.046,PI/2-lean,true,low);
    turn(g,start,x,host.SerraGuestPlan.rugTop,z,-a*PI/180);
  }
  // B4. A single low hinoki platform faces the three west lights.
  // All furniture dimensions are shared with the B4 plan in opening/furniture.
  // The lining belongs to C5. Close only the north opening. The west
  // face carries the privacy turn and the east face sits 7 mm inboard
  // of the bedroom plaster. Both levers return towards the hinge.
  function closedLeafHardware(g,door,low){
    const {x,z,width,depth}=door;
    const half=depth/2;
    const handle=z-width*.5+.09,grip=1.024;
    const stop=x-half-.008;
    for(const s of [-1,1]){
      g.box(INK,stop,1.229,z+s*.44,.016,2.426,.015,.001);
      const side=V(s,0,0),base=x+s*half;
      g.disc(METAL,base+s*.003,grip,handle,.031,.006,side,4.4);
      g.disc(INK,base+s*.008,grip,handle,.025,.004,side);
      g.disc(METAL,base+s*.027,grip,handle,.011,.034,side,4.6,.012);
      g.box(METAL,base+s*.052,grip,handle+.056,.018,.019,.137,.006,4.6,low?1:3);
      g.disc(METAL,base+s*.003,grip-.072,handle,.019,.006,side,4.4);
      g.box(INK,base+s*(s>0?.0065:.012),grip-.072,handle,s>0?.002:.012,.006,.02,.001);
    }
    g.box(INK,stop,2.448,z,.016,.012,.895,.001);
    // A folded bronze cap on the dry side. Clear the leaf by 5 mm.
    g.box(METAL,4.6435,.017,z,.055,.002,.894,.0006,4.6);
    g.box(METAL,4.668,.0135,z,.006,.005,.894,.0006,4.6);
  }
  // Woven linen on blackened dowels. In plan the door is on the wall
  // to the west. There is only one moon, above the right-hand bed return.
  function hanging(g,low){
    const [x,z]=host.SerraGuestPlan.indigo.moon;
    const bottom=.708,top=2.813,H=top-bottom,W=.806,r=.0205,hem=.0022;
    const nx=low?28:56,ny=low?26:52,ends=low?6:10,folds=low?3:5;
    const stock=26;
    const pos=[],uv=[],tri=[];
    const pt=(X,Y,Z,u,v)=>{pos.push(x+X,Y,z+Z);uv.push(u,v)};
    const side=nx+1+2*folds;
    function row(j){
      const t=Math.min(1,Math.max(0,j/ny)),v=j<0?r*PI*j/ends:j>ny?H+r*PI*(j-ny)/ends:H*t;
      const turn=j<0?v/r:j>ny?(v-H)/r:0;
      const y=top-t*H-r*sin(turn);
      const dz=-r*cos(turn),a=.067*sin(PI*t);
      const xx=[0],zz=[0],ds=W/nx;
      // Integrate the tangent angle. Each yarn stays one material
      // interval from its neighbour even on the two centre ridges.
      let sum=0;
      for(let i=1;i<=nx;i++){
        const u=(i-.5)/nx;
        const angle=a*(sin(21.2*u+.8*t)+.38*sin(29.4*u-2*t+.5)+.27*sin(64.9*u+.4));
        xx[i]=xx[i-1]+ds*cos(angle);
        zz[i]=zz[i-1]+ds*sin(angle);sum+=zz[i];
      }
      const offset=-sum/(nx+1)-.0038*sin(PI*t);
      const ox=-xx[nx]*.5;
      for(let i=-folds;i<=nx+folds;i++){
        const f=Math.max(0,Math.min(nx,i));
        const angle=(i-f)*PI/folds;
        const ret=hem*(1-cos(angle));
        const u=ds*f+hem*angle;
        pt(ox+xx[f]+hem*sin(angle),y+.0021*sin(PI*t)*cos(f*TAU*2/nx)+ret*sin(turn),
           dz+offset+zz[f]+ret*cos(turn),u,v);
        if(i>-folds&&j>-ends){
          const n=pos.length/3-1;
          tri.push(n-side-1,n-side,n,n-side-1,n,n-1);
        }
      }
    }
    for(let j=-ends;j<=ny+ends;j++)row(j);
    const sheet=new T.BufferGeometry();
    sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    sheet.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    sheet.setIndex(tri);sheet.computeVertexNormals();
    g.add(sheet,stock,0,0,0,0);
    for(const y of [bottom,top]){
      g.disc(INK,x,y,z,.015,.922,V(1,0,0));
      for(const s of [-1,1]){
        const axis=V(s,0,0);
        g.disc(METAL,x+s*.463,y,z,.016,.004,axis,4.6);
        g.disc(INK,x+s*.471,y,z,.017,.012,axis,2,.016);
      }
    }
    // Cord, wraps, shallow wall hook and an aged brass head.
    const peak=3.157;
    g.disc(INK,x,peak,z+.009,.006,.054,V(0,0,-1));
    g.disc(METAL,x,peak,z-.022,.014,.008,V(0,0,-1),4.6,.011);
    for(const s of [-1,1]){
      const start=x+.439*s;
      for(let j=-1;j<=1;j++)g.disc(INK,start+s*.006*j,top,z,.017,.0055,V(s,0,0));
      rod(g,INK,V(start,top+.013,z),V(x,peak+.007,z),.0038,.0038,0,low?6:10);
      g.disc(INK,x+s*.329,bottom,z+.02825,.008,.0155,V(0,0,1));
    }
  }
  // A narrow wall vase on the way back to the landing. The 19 mm
  // plank hangs off two hidden spacers. A bronze ring holds the pot.
  function wallVase(g,low){
    const [x,z]=host.SerraGuestPlan.indigo.vase;
    const y=1.281;
    const at=(u,v,w)=>V(x+u,y+v,z+w);
    for(const h of [1.195,2.058]){
      g.box(INK,x,h,8.1605,.152,.068,.011,.002);
      g.disc(METAL,x,h,8.187,.007,.004,V(0,0,1),4.6);
    }
    g.box(WOOD,x,1.628,8.1755,.237,1.112,.019,.004,2.893,low?1:3);
    g.box(METAL,x,y+.18,8.194,.067,.071,.018,.004,4.4);
    // Let the shoulder sit on the collar, with a 5 mm turned foot.
    lathe(g,METAL,x,y,z,[[.068,.162],[.073,.162],[.075,.164],
      [.075,.185],[.073,.187],[.068,.187],[.068,.162]],4.62,low?32:64);
    lathe(g,POT,x,y,z,[[0,0],[.045,0],[.046,.005],[.046,.014],
      [.052,.016],[.055,.021],[.056,.032],[.0675,.162],
      [.0678,.185],[.0695,.188],[.074,.197],[.078,.225],
      [.0785,.245],[.077,.263],[.073,.279],[.067,.293],[.058,.305],
      [.044,.318],[.038,.326],[.037,.342],[.038,.356],[.04,.358],
      [.04,.363],[.038,.365],[.032,.365],[.031,.36],[.03,.329],
      [.04,.3],[.055,.24],[.05,.19],[0,.17]],4.72,low?32:64);
    g.disc(INK,x,y+.279,z,.044,.001);
    const rng=random(422);
    // Arcing stems and split spikes of susuki. Generate every awn
    // around a tapered stem. Keep the same silhouette at lower density.
    for(const [k,u,v,w,b] of [
      [0,-.288,1.002,.025,-.191],[1,.193,.885,.037,.082],
      [2,.085,1.128,-.031,.03],[3,-.081,.825,.095,-.204]
    ]){
      const root=.004*k-.008;
      const curve=t=>at(root+(u-root)*t*t+b*t*(1-t),
        .278+(v-.278)*t+.051*sin(t*PI),w*t*t);
      const pts=Array.from({length:13},(_,j)=>curve(j/12));
      line(g,BARK,pts,.00215,.2,low?12:24,6);
      const d=curve(1).sub(curve(.99)).normalize();
      const n=V(-d.y,d.x,0).normalize(),side=n.clone().cross(d).normalize();
      for(let i=0;i<22;i++){
        const f=i/21,p=curve(1-.23*f),turn=i*2.4+k*.54;
        const dir=n.clone().multiplyScalar(cos(turn)).addScaledVector(side,.41*sin(turn));
        const len=(.053+.033*rng())*(.38+.73*f);
        const width=(.014+.024*rng())*(.47+.6*f),a=1+rng();
        if(low&&i%2)continue;
        const tip=p.clone().addScaledVector(dir,width).addScaledVector(d,len);
        const mid=p.clone().lerp(tip,.43).addScaledVector(dir,.003);
        rod(g,LEAF,p,mid,.0008,.0034,a,5);
        rod(g,LEAF,mid,tip,.0034,.00046,a,5);
        if(!low)rod(g,LEAF,mid,tip.clone().addScaledVector(d,.026).addScaledVector(dir,.004),.00067,.00012,a,4);
      }
      // Thin blades curl toward the floor. Bend around the midrib to
      // separate the lighter planes from the dark faces at grazing angles.
      const s=k%2?1:-1,org=curve(.205+.056*k),len=.292+.059*k;
      const count=low?10:18;
      for(let j=0;j<=count;j++){
        const t=j/count;
        const P=org.clone().add(V(s*len*(.31*t+.69*t*t),(.254-.012*k)*sin(t*(2.29+k*.103))-(k===0?.147:k===2?.057:.093)*t*t,.055*sin(t*2)+.037*t));
        const half=.013*(1+.094*k)*Math.pow(sin(PI*(.035+.963*t)),.71);
        const axis=V((.254-.012*k)*(2.29+k*.103)*cos((2.29+k*.103)*t)-2*(k===0?.147:k===2?.057:.093)*t,-s*len*(.31+1.38*t),.31*sin(3*t+.58*k)).normalize();
        const N=V(.13*s*cos(t*3.42),-.14-.33*sin(t*4.3+k),1).normalize();
        for(const e of [-1,0,1]){
          const p=P.clone().addScaledVector(axis,e*half);
          p.z+=abs(e)*.28*half;
          const r=N.clone().addScaledVector(axis,-.41*e).normalize(),m=g.p.length/3;
          g.point(...p.toArray(),...r.toArray(),LEAF,3.1,t,e);
          if(j&&e>-1)g.i.push(m-4,m-3,m,m-4,m,m-1);
        }
      }
    }
  }
  // Indigo dusk. Turn the seat inside a 359 mm radius opening with
  // clearance for the piping. The upholstered shell wraps around the seat, with a rolled
  // edge at the top and a half round return on the end of each arm.
  const SEAT=28,BOLSTER=29,WRAP=30,LOOP=31;
  function barrel(g,low){
    const start=g.p.length,n=low?32:60;
    const {reading:[x,z,r,angle],rugTop}=host.SerraGuestPlan.indigo;
    // A supporting ring extends under the shell at the rear but
    // draws back under the cushion at the front.
    const profile=[[0,0],[.301,0],[.308,.004],[.313,.012],[.313,.032],
      [.32,.039],[.327,.048],[.327,.057],[.324,.06],[0,.06]];
    const toe=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n);
    const q=toe.attributes.position;
    for(let i=0;i<q.count;i++){
      const v=max(0,q.getZ(i)-.098),z=1.275*q.getZ(i)-1.34*v*v;
      q.setXYZ(i,q.getX(i)*1.275,q.getY(i),z);
    }
    toe.computeVertexNormals();
    const normals=toe.attributes.normal;
    for(let i=0;i<q.count;i+=profile.length){
      normals.setXYZ(i,0,-1,0);normals.setXYZ(i+profile.length-1,0,1,0);
    }
    g.add(toe,WOOD,.658,0,rugTop,0);
    lathe(g,SEAT,0,0,0,[[0,.091],[.294,.091],[.31,.092],[.326,.097],[.34,.11],
      [.348,.128],[.351,.159],[.351,.192],[.349,.23],[.349,.284],
      [.351,.302],[.351,.323],[.347,.349],[.337,.366],[.324,.379],[.31,.388],
      [.287,.397],[.26,.403],[.222,.406],[.17,.408],[.116,.409],[.055,.408],[0,.408]],.75,n);
    lathe(g,SEAT,0,0,0,[[.3504,.301],[.353,.302],[.354,.304],[.353,.306],[.3504,.307]],.28,n);
    const arc=1.864,R=(r+.359)*.5,half=r-R;
    // Keep the radius and profile derivatives continuous over the two
    // caps. Plan-length UVs run over the outer face then back inside.
    const pts=[],m=low?22:40,end=low?6:10;
    const at=(a,u,v)=>pts.push([sin(a),-cos(a),u,v,.381+.429*(1-.22*(1-cos(a*PI/arc))-.14*(1-cos(a*PI/arc))**2)]);
    for(let i=0;i<m;i++)at(arc*(2*i/m-1),1,0);
    for(let i=0;i<end;i++)at(arc,cos(PI*i/end),sin(PI*i/end));
    for(let i=0;i<m;i++)at(arc*(1-2*i/m),-1,0);
    for(let i=0;i<end;i++)at(-arc,-cos(PI*i/end),-sin(PI*i/end));
    const rings=[[0,0],[.4,.001],[.65,.006],[.85,.016],[.95,.028],[1,.051],
      [1,.098],[1,.169],[1,.218],
      [1,-.079],[1,-.051],[.975,-.037],[.925,-.028],[.866,-.023],
      [.707,-.014],[.5,-.007],[.259,-.002],[0,0]];
    const geo=new T.BufferGeometry(),pos=[],tex=[],idx=[],len=pts.length;
    for(let j=0;j<rings.length;j++){
      const [w,h]=rings[j];
      for(let i=0;i<len;i++){
        const [ux,uz,a,b,cap]=pts[i];
        const y=j<6?.091+h:j<9?.142+(cap-.221)*(j-5)/4:cap+h,t=min(1,max(0,(y-.321)/.456));
        const radius=R+.023*t*t;
        const offset=w*half*(1+.066*sin(PI*t));
        pos.push(ux*(radius+a*offset)-uz*b*offset,y,uz*(radius+a*offset)+ux*b*offset);
        tex.push(a,y);
        const u=len*j+i,v=len*j+(i+1)%len;
        if(j>0)idx.push(u-len,u,v,v,v-len,u-len);
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    g.add(geo,SEAT,.791,0,0,0);
    const rail=pts.map(([u,v,a,b,y])=>{
      const t=min(1,max(0,(y-.358)/.456)),d=half*(1+.066*sin(PI*t))*.975+.0008;
      const rad=R+.023*t*t+a*d;
      return V(u*rad-v*b*d,y-.037,v*rad+u*b*d);
    });
    line(g,SEAT,rail,.0024,.31,low?74:136,low?4:6,true);
    turn(g,start,x,0,z,angle);
  }
  // Low chaise. The walnut apron overhangs the toe recess and the
  // bound end of the carpet. Pull a sewn cover over the foam, letting it
  // swell a little between the side panels.
  function divan(g,low){
    const [x,z,w,d]=host.SerraGuestPlan.indigo.divan;
    g.box(WOOD,x,.054,z,w-.172,.086,d-.188,.005,.466,2);
    g.box(INK,x,.101,z,w-.08,.008,d-.088,.002);
    g.box(WOOD,x,.141,z,w,.072,d,.009,.772,low?1:3);
    const half=V(w/2-.012,.133,d/2-.012),radius=.061;
    const m=low?26:46,geom=new T.BoxGeometry(2,2,2,m,low?10:16,low?14:22);
    const {position:p,normal:n,uv}=geom.attributes;
    const core=half.clone().addScalar(-radius),neg=core.clone().negate();
    const a=V(),b=V(),normal=V();
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i);
      a.set(sin(a.x*PI/2),sin(a.y*PI/2),sin(a.z*PI/2)).multiply(half);
      b.copy(a).clamp(neg,core);normal.subVectors(a,b).normalize();
      b.addScaledVector(normal,radius);
      const u=b.x/half.x,v=b.z/half.z;
      const arch=max(0,normal.y)*.016;
      const pinch=exp(-(((b.y-.045)/.011)**2));
      const wall=.002*(.47*sin(59*b.x+11*b.y)+.53*sin(16*b.x-12*b.y));
      b.z+=normal.z*(wall-.001*pinch);
      b.y+=arch*(1-u*u)*(1-v*v);
      p.setXYZ(i,b.x,b.y,b.z);
      normal.x+=arch*2*u*(1-v*v)/half.x;
      normal.z+=arch*2*v*(1-u*u)/half.z;
      normal.normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
      uv.setXY(i,b.x,b.z);
    }
    g.add(geom,SEAT,1.07,x,.31,z);
    // Welt follows the straight panel, 27 mm below the roll.
    const path=[];
    for(let i=0;i<4;i++){
      const a=i%3===0?1:-1,b=i<2?1:-1;
      for(let j=0;j<=5;j++){
        const turn=(i+j/5)*PI/2;
        path.push(V(x+a*core.x+radius*cos(turn),.355,z+b*core.z+radius*sin(turn)));
      }
      const count=i%2===0?35:9;
      for(let j=1;j<count;j++){
        const t=1-2*j/count;
        path.push(V(x+a*(i%2?half.x:t*core.x),.355,z+b*(i%2?t*core.z:half.z)));
      }
    }
    line(g,SEAT,path,.003,.49,low?106:178,5,true);
    // Turn the compressed half of the cylindrical bolster down to the
    // crown of the pad. Two piped caps and gathered buttons at each end.
    const start=g.p.length,segments=low?38:64;
    const prof=[[.14,0],[.14,.24],[.139,.45],[.14,.66],[.141,.83],[.14,1.02],
      [.14,1.201],[.14,1.32],[.139,1.376],[.136,1.407],[.133,1.412],
      [.136,1.414],[.1365,1.418],[.134,1.42],[.129,1.421],[.123,1.424],
      [.112,1.426],[.093,1.427],[.068,1.425],[.042,1.416],[.024,1.41],[.013,1.405],[0,1.401]];
    const profile=prof.slice(1).reverse().map(([r,h])=>[r,-h]).concat(prof);
    const cylinder=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments);
    const pos=cylinder.attributes.position;
    for(let i=0;i<pos.count;i++){
      const h=pos.getY(i),a=TAU*Math.floor(i/profile.length)/segments;
      const pinch=.0065*exp(-(((abs(h)-1.406)/.047)**2));      // (at three times this the end of the roll read as a polygon)
      const ripple=1+pinch*(sin(14*a+8*h)+.46*sin(10*a+31*h));
      const roll=pos.getX(i)*ripple;
      const depth=pos.getZ(i)*ripple;
      const sink=.443+.016*(1-((h-.072)/1.662)**2)*(1-((.272+depth)/.435)**2)+.00012-.584;
      pos.setXYZ(i,h,max(sink,-roll),depth);
    }
    cylinder.computeVertexNormals();
    const ns=cylinder.attributes.normal;
    for(let i=0;i<profile.length;i++){
      const j=ns.count-profile.length+i;
      a.fromBufferAttribute(ns,i).add(b.fromBufferAttribute(ns,j)).normalize();
      ns.setXYZ(i,...a.toArray());ns.setXYZ(j,...a.toArray());
    }
    g.add(cylinder,BOLSTER,.9,0,0,0);
    for(const side of [-1,1])g.disc(BOLSTER,side*1.418,0,0,.016,.022,V(1,0,0),.58);
    turn(g,start,x-.072,.584,z+.272,0);
    drape(g,low,x+.409,z);
  }
  // Weave across the hills of the throw in equal steps. A high fold
  // travels further around the rolled front of the pad, so shorten the
  // vertical drop by that extra arc length. Both faces and hems are real.
  function drape(g,low,x,z){
    const width=.791,n=low?45:82,rows=low?11:18,m=low?9:14,drop=low?7:11;
    const length=rows+m+drop,count=n+1,face=count*(length+1);
    const top=z-.374,seat=.382,t=.0032;
    // Five loose gathers between the pressed edges. Start with the
    // hem flat on the cushion and distribute the extra width into the
    // folds. Solve for the laid width at the desired cut length.
    const hills=[],rest=[0],pitch=width/n;
    const bump=x=>abs(x)>=1?0:.5+.5*cos(x*PI);
    for(let i=0;i<=n;i++){
      const u=i/n;
      hills.push(.015*bump((u-.138)/.103)+.024*bump((u-.34)/.119)+
        .008*bump((u-.482)/.073)+.022*bump((u-.604)/.134)+
        .028*bump((u-.848)/.129)+.003*sin(u*47)**2*sin(PI*u)**2);
    }
    let lo=.8*pitch,hi=pitch;
    for(let j=0;j<16;j++){
      const dx=.5*(lo+hi);
      for(let i=1;i<=n;i++)rest[i]=rest[i-1]+Math.hypot(dx,hills[i]-hills[i-1]);
      if(rest[n]>width)hi=dx;else lo=dx;
    }
    const tilt=i=>Math.atan2(hills[min(n,i+1)]-hills[max(i-1,0)],hi*(i===0||i===n?1:2));
    // After the turn, the bottom edge gathers towards the centre.
    // Solve the crosswise projection from each pair of neighbours.
    const laid=[];
    for(let j=0;j<=drop;j++){
      const row=[0],s=j/drop;
      for(let i=1;i<=n;i++){
        const delta=(hills[i]-hills[i-1])*(PI/2)*s;
        row.push(row[i-1]+sqrt(max(.000001,hi*hi-delta*delta)));
      }
      laid.push(row);
    }
    const pos=[],tex=[],idx=[],ends=[];
    for(const side of [1,-1]){
      for(let j=0;j<=length;j++)for(let i=0;i<=n;i++){
        const u=rest[i],fold=hills[i],r=.0701+fold;
        const a=tilt(i),f=j/rows;
        const shift=.015*(1-f)+.002*sin(.19*j);
        const over=side*t+((i===0||i===n||j===0||j===length)?side*.0011:0);
        const b=max(0,min(PI/2,(j-rows)*PI/(2*m)));
        const s=max(0,j-rows-m)/drop;
        const dr=(.28-PI*.5*fold)*s;
        const cross=laid[max(0,j-rows-m)];
        const hang=j<rows?.475*(1-f):0;
        const p=x+cross[i]-cross[n]/2+shift-sin(a)*over;
        const v=r+cos(a)*over;
        const crown=.016*(1-((p-x+.409)/1.662)**2)*(1-((top+hang-z)/.435)**2);
        let y=seat+v*cos(b)-dr+max(0,crown-.0035)*min(1,hang/.042);
        let depth=top+hang-v*sin(b)-.021*s*s;
        if(side===1&&j===length)ends.push(V(p,y,depth));
        pos.push(p,y,depth);tex.push(u,.475-hang+r*b+dr);
        const k=pos.length/3-1;
        if(i&&j){
          if(side===1)idx.push(k-count-1,k-count,k,k,k-1,k-count-1);
          else idx.push(k-1,k,k-count,k-count,k-count-1,k-1);
        }
      }
    }
    function join(a,b){idx.push(a,b,a+face,b,b+face,a+face)}
    for(let i=0;i<n;i++){join(i+1,i);join(face-count+i,face-count+i+1)}
    for(let i=0;i<length;i++){join(i*count,(i+1)*count);join((i+2)*count-1,(i+1)*count-1)}
    const piece=new T.BufferGeometry();
    piece.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    piece.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    piece.setIndex(idx);piece.computeVertexNormals();
    g.add(piece,WRAP,.68,0,0,0);
    const rand=random(3789);
    for(let i=0;i<n;i++){
      const a=ends[i].clone().lerp(ends[i+1],.5);
      const b=a.clone().add(V(.007*(rand()-.5),-.014,-.004));
      const c=b.clone().add(V(.016*(rand()-.5),-.038-.011*rand(),-.021*rand()));
      rod(g,SEAT,a,b,.0024,.0034,2,4);
      rod(g,SEAT,b,c,.0034,.002,2,4);
      if(!low)rod(g,SEAT,b,c.clone().add(V(.008*(rand()-.3),.005*rand(),-.005*rand())),.0016,.0008,2,3);
    }
  }
  function gardenSeat(g,low){
    const {rug:[x,z,w,d],tea:[tx,tz,r],rugTop}=host.SerraGuestPlan.indigo;
    g.box(LOOP,x,.021,z,w,.02,d,.007,.68,low?2:4);
    divan(g,low);
    barrel(g,low);
    // Ebonised tea stand. Cove the underside of the top and ease the
    // raised rim. The three foot rings stand on the recessed flat.
    const n=low?48:80;
    lathe(g,WOOD,tx,rugTop,tz,[[0,0],[.16,0],[.17,.004],[.174,.009],
      [.174,.016],[.172,.019],[.178,.021],[.178,.031],[.174,.06],[.154,.19],
      [.133,.312],[.123,.386],[.121,.414],[.123,.444],[.132,.457],
      [.139,.461],[.139,.467],[0,.467]],.694,n);
    lathe(g,WOOD,tx,.498,tz,[[0,0],[.198,0],[.241,.004],[.274,.012],
      [.286,.017],[r,.025],[r,.032],[r-.003,.035],[r-.008,.035],
      [r-.011,.034],[r-.014,.029],[r-.021,.026],[0,.026]],.32,n);
    lathe(g,37,tx,.498,tz,[[r-.0007,.024],[r+.0003,.025],[r+.0003,.028],[r-.0006,.029]],1,n);
    ironPot(g,tx,.524,tz,low);
  }

  // Two washi shades share a steel stem. The open rims turn into the
  // ring at each end. The maker's ribs follow the changing radius,
  // with a shallow swell between the bamboo turns.
  function floorLantern(g,low){
    const {lantern:[x,z,r],shade:{foot,half,count}}=host.SerraGuestPlan.indigo;
    const PAPER_SKIN=33,BRONZE=34,BINDING=35;
    const first=g.n.length;
    const n=low?40:72,neck=.091;
    const profile=[[0,.011],[.156,.011],[.164,.014],[.168,.02],
      [.168,.042],[.166,.045],[.16,.047],[.153,.048],[.148,.051],
      [.142,.053],[.137,.053],[.132,.05],[.066,.05],[.041,.056],
      [.028,.064],[.022,.072],[.022,.077],[0,.077]];
    lathe(g,BRONZE,x,0,z,profile,.66,n);
    const end=foot+2*half;
    g.disc(BRONZE,x,(end+.077)*.5,z,.009,end-.077);
    for(let j=0;j<3;j++){
      const height=foot+j*half;
      lathe(g,BRONZE,x,height,z,[[0,-.008],[.082,-.008],[neck,-.006],
        [neck+.001,-.004],[neck+.001,.004],[neck,.006],[.082,.008],[0,.008]],.51,n);
    }
    // Cast bail with brass ferrules, tied off on the top frame.
    const path=[];
    for(let i=0;i<=14;i++){
      const a=i*PI/14;
      path.push(V(x+.013*cos(a),end+.009+.049*sin(a),z+.046*cos(a)));
    }
    line(g,BRONZE,path,.0031,.39,low?14:26,6);
    for(const s of [-1,1])g.disc(BRONZE,x+s*.013,end+.011,z+s*.046,.006,.008,up,.75);
    const knots=low?2:4;
    for(let lobe=0;lobe<2;lobe++){
      const bottom=foot+half*lobe;
      const span=half-.012;
      const curve=t=>{
        const u=min(1,min(t,1-t)*5.1);
        return neck+(r-neck-.0025)*sqrt(max(0,u*(2-u)));
      };
      const profile=[[neck-.006,.005],[neck-.006,.006],[neck,.006]];
      const segments=count*knots;
      for(let i=1;i<segments;i++){
        const t=i/segments;
        const belly=.0025*sin(t*count*PI)**2;
        profile.push([curve(t)+belly,.006+span*t]);
      }
      profile.push([neck,half-.006],[neck-.006,half-.006],[neck-.006,half-.005]);
      const shell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n);
      const {position:p,uv}=shell.attributes;
      for(let i=0;i<p.count;i++){
        // Turn the seam towards the plaster and keep paper in physical
        // metres. Stagger the upper wrap by a few degrees.
        const a=TAU*uv.getX(i)+PI*1.29+.056*lobe;
        const u=Math.hypot(p.getX(i),p.getZ(i));
        p.setXYZ(i,u*sin(a),p.getY(i),u*cos(a));
        uv.setXY(i,uv.getX(i)*TAU*r,p.getY(i));
      }
      const normal=shell.attributes.normal,rot=PI*1.29+.056*lobe;
      for(let i=0;i<p.count;i++){
        const a=normal.getX(i),b=normal.getZ(i);
        normal.setXYZ(i,a*cos(rot)+b*sin(rot),normal.getY(i),b*cos(rot)-a*sin(rot));
      }
      g.add(shell,PAPER_SKIN,lobe,x,bottom,z);
      // Bound vertical edges, secured under both collars. Fine hoops
      // read through the paper in the material rather than as opaque wire.
      for(let j=0;j<5;j++){
        const a=TAU*j/5+rot;
        const cord=profile.slice(2,-2).map(([r,y])=>V(x+(r+.0006)*sin(a),bottom+y,z+(r+.0006)*cos(a)));
        line(g,BINDING,cord,.00145,.44,low?22:48,4);
      }
    }
    // LatheGeometry stores a tangent-length normal on the last ring.
    // Bring it to unit length before interpolation across the return.
    for(let i=first;i<g.n.length;i+=3){
      const scale=1/Math.hypot(g.n[i],g.n[i+1],g.n[i+2]);
      g.n[i]*=scale;g.n[i+1]*=scale;g.n[i+2]*=scale;
    }
  }

  function guestReturn(g,low){
    const PRINT=36,BRASS=37,GLASS=38,TRAY=39;
    // Frame on the plaster face at 14.381 m. The mount is recessed behind
    // the brass slip. Each rail meets the end of the adjacent rail.
    const x=2.61,y=1.718,w=2.69,h=1.134,rail=.033;
    g.box(INK,x,y,14.371,w-.083,h-.081,.018,.003);
    g.box(PRINT,x,y,14.349,w-.059,h-.059,.028,.002);
    for(const s of [-1,1]){
      g.box(WOOD,x,y+s*(h-rail)/2,14.35,w,rail,.061,.004,2.893,3);
      g.box(WOOD,x+s*(w-rail)/2,y,14.35,rail,h-2*rail,.061,.004,2.893,3);
      g.box(BRASS,x,y+s*(h/2-rail-.004),14.333,w-2*rail,.008,.012,.0015,1);
      g.box(BRASS,x+s*(w/2-rail-.004),y,14.333,.008,h-2*rail-.016,.012,.0015,1);
    }

    // A low, shallow key shelf leaves 1.16 m to the door jamb. The
    // vertical vase stays in place beside a hand-rubbed bronze glass.
    const cx=5.24,cy=.916,mx=4.866,my=1.723;
    g.box(INK,cx,cy-.042,8.312,2.166,.035,.286,.006);
    g.box(WOOD,cx,cy-.022,8.32,2.24,.044,.33,.008,2.893,3);
    g.box(BRASS,cx,.88,8.458,2.116,.003,.004,.0006,1);
    for(const s of [-1,1]){
      g.box(WOOD,cx+s*.55,.794,8.273,1.086,.151,.228,.006,2.893,2);
      g.box(BRASS,cx+s*.55,.844,8.392,.176,.009,.014,.003,1,2);
    }
    const start=g.p.length;
    lathe(g,BRASS,0,0,0,[[0,0],[.494,0],[.505,.007],[.511,.015],[.511,.047],
       [.508,.053],[.503,.057],[.489,.057],[.483,.052],[.482,.028],[0,.028]],1,low?72:132);
    lathe(g,GLASS,0,0,0,[[.484,.038],[.481,.041],[.471,.043],[0,.043]],0,low?72:132);
    turn(g,start,mx,my,8.156,0,PI/2);
    // A leather dish with a room key, a split ring and a dyed wooden fob.
    const dx=4.87,dz=8.318;
    lathe(g,TRAY,dx,cy,dz,[[0,0],[.097,0],[.105,.003],[.127,.017],[.135,.028],
      [.137,.036],[.136,.04],[.13,.04],[.12,.024],[.105,.014],[.086,.01],[0,.01]],1,56);
    const key=g.p.length;
    g.add(new T.TorusGeometry(.017,.0018,6,36).rotateX(PI/2),BRASS,1,0,.002,0);
    g.disc(BRASS,.023,.0035,0,.011,.003,up,1);
    g.box(BRASS,.048,.002,0,.042,.003,.008,.001,1);
    for(let j=0;j<3;j++)g.box(BRASS,.053+j*.006,.002,.005,.004,.003,.006,.001,1);
    g.box(TRAY,-.042,.004,.001,.063,.008,.027,.004,2,3);
    g.disc(BRASS,-.022,.008,.001,.003,.001,up,1);
    turn(g,key,dx,cy+.01,dz,-.52);
    // Two thin local guides, one pulled forward under the wall vase.
    for(let i=0;i<2;i++){
      const j=g.p.length;
      g.box(PAPER,0,.012,0,.303,.018,.212,.001,.2);
      for(const side of [.0015,.0225])
        g.box(TRAY,0,side,0,.309,.003,.217,.001,i?2:1);
      g.box(TRAY,0,.012,.107,.311,.023,.006,.002,i?2:1);
      for(let k=0;k<2;k++)g.box(BRASS,-.119+k*.008,.012,.1105,.002,.019,.001,0,1);
      turn(g,j,5.885,cy+.024*i,8.324,i?-.132:.04);
    }
  }

  function twins(g,low){
    const {bathDoor,deck,board}=host.SerraGuestPlan.indigo;
    const [cx,cz]=deck;
    closedLeafHardware(g,bathDoor,low);
    hanging(g,low);
    wallVase(g,low);
    guestReturn(g,low);
    gardenSeat(g,low);
    host.SerraCurtains.indigo(g,low);
    floorLantern(g,low);
    // The landing door uses the same light field as the rest of the room.
    g.box(WOOD,8.585,1.483,8.67,.05,2.934,1.08,.005,2.568);
    for(const s of [-1,1]){
      const x=8.585+s*.033;
      g.disc(METAL,x,1.032,9.074,.039,.017,V(s,0,0));
      g.disc(INK,x+s*.039,1.032,9.074,.012,.073,V(s,0,0));
      g.box(INK,x+s*.073,1.032,9.009,.018,.023,.156,.006);
    }
    g.box(INK,cx,.033,cz,2.35,.044,4.13,.006);
    g.box(WOOD,cx+.029,.1045,cz,2.462,.099,4.32,.006,4.25);
    g.box(WOOD,cx,.181,cz,2.52,.054,4.32,.006,1.535,2);
    g.box(INK,6.315,.1045,cz,.006,.099,4.21,.001);
    for(const s of [-1,1]){
      // Drawer faces, narrow reveals and mitred returns at the foot.
      g.box(WOOD,6.286,.1045,cz+s*1.054,.052,.097,2.098,.003,4.44+.066*s);
      g.box(WOOD,6.289,.1045,cz+s*2.1325,.058,.099,.055,.003,4.51);
      bedding(g,8.796,12.29+s*1.16,1.15,PI/2,.208,.421+.247*s,low);
    }
    // One walnut face from end to end. Its front meets the deck at
    // x 8.78. A dark backing closes the shadow line on the plaster.
    const [bx,bz,d,length]=board;
    g.box(WOOD,bx,.568,bz,d,1.114,length,.005,3.46,low?1:3);
    g.box(INK,8.84,.554,bz,.004,1.086,length-.032);
    g.box(GLOW,8.829,1.126,bz,.012,.002,length-.036,.0007,.95);

    // A low smoked oak shelf stands on the timber between the beds.
    for(const side of [-1,1])g.box(WOOD,8.396,.236,12.29+.314*side,.614,.056,.046,.003,.24);
    g.box(WOOD,8.393,.2985,12.29,.756,.069,.786,.007,3.471,2);
    kyusu(g,8.348,.333,12.166,true);
    // A small hand-bound washi globe. The profile and bamboo cage meet
    // at both collars, so the silhouette holds as the viewer turns.
    const x=8.409,z=12.482,Y=.611;
    g.disc(INK,x,.348,z,.086,.03);g.disc(METAL,x,.411,z,.008,.097);
    const profile=[];
    for(let j=0;j<=32;j++){
      const t=(j/32-.5)*2.732;
      profile.push([.168*cos(t),.162*sin(t)]);
    }
    lathe(g,24,x,Y,z,profile,.67,low?24:48);
    for(const s of [-1,1])g.disc(INK,x,Y+.16*s,z,.036,.007);
    g.disc(METAL,x,Y+.176,z,.004,.03);
    for(let j=0;j<6;j++){
      const a=j*PI/3,points=profile.map(([r,h])=>V(x+(r+.0005)*cos(a),Y+h,z+(r+.0005)*sin(a)));
      line(g,25,points,.0014,.6,20,4);
    }
  }
  // One continuous skin wraps the upholstered board. A shallow, rounded
  // welt in the return follows the same vertices as the foam beneath it.
  function backPanel(g,x,low){
    const n=low?14:18;
    const geo=new T.BoxGeometry(2,2,2,n,n-2,low?12:18);
    const {position:p,normal,uv}=geo.attributes;
    const a=V(),c=V(),dir=V(),half=V(.4385,.332,.0746),radius=.033;
    const warp=t=>Math.sign(t)*(1-(1-abs(t))**1.72);
    for(let i=0;i<p.count;i++){
      a.set(warp(p.getX(i)),warp(p.getY(i)),p.getZ(i)).multiply(half);
      for(let j=0;j<3;j++){
        const size=half.getComponent(j)-radius;
        c.setComponent(j,min(size,max(-size,a.getComponent(j))));
      }
      dir.subVectors(a,c).normalize();
      c.addScaledVector(dir,radius);
      const u=c.x/half.x,v=c.y/half.y;
      const bow=.023*(1-u*u)*(1-v*v);
      const roll=exp(-(((c.z+.027)/.0075)**2))*.0028;
      const face=max(0,-dir.z);
      c.x+=roll*dir.x;c.y+=roll*dir.y;
      c.z+=bow*face;
      dir.x-=face*.046*u*(1-v*v)/half.x;
      dir.y-=face*.046*v*(1-u*u)/half.y;
      dir.normalize();
      normal.setXYZ(i,dir.x,dir.y,dir.z);
      uv.setXY(i,c.x,c.y);p.setXYZ(i,c.x,c.y,c.z);
    }
    g.add(geo,LINEN,.26,x,.731,23.6604);
  }
  // Section through the blackened collar. A small brass bevel faces the
  // glass and the lens sits behind it. The same trim is used overhead.
  function lampRing(g,x,y,z,direction,outer,inner,depth,segments){
    const lip=outer-.0015;
    const profile=[[outer,0],[outer,depth-.002],[lip,depth],
      [inner+.004,depth],[inner+.001,depth-.0014],[inner,.001]];
    const ring=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments);
    if(direction<0)ring.rotateX(PI);
    g.add(ring,METAL,4.2,x,y,z);
  }
  function readingLight(g,X,low){
    const {light,sun}=host.SerraGuestPlan;
    const {y,z,width,depth,half}=light;
    const reach=sun.wallZ-z-depth*.5;
    const post=reach-.009;
    g.box(METAL,X,y,sun.wallZ-.0045,.078,.161,.009,.002,4.1,2);
    g.box(METAL,X,y,z+depth*.5+post*.5,.045,.092,post,.002,4.1,2);
    // Two small set screws on the plate, visible from the side.
    for(const sign of [-1,1]){
      g.disc(METAL,X,y+sign*.064,sun.wallZ-.0098,.0034,.0016,V(0,0,1),4.2);
    }
    const body=half-.009;
    g.box(METAL,X,y,z,width,body*2,depth,.003,4.1,low?2:3);
    for(const sign of [-1,1]){
      lampRing(g,X,y+sign*body,z,sign,.037,.029,.009,low?20:32);
      g.disc(GLOW,X,y+sign*(body+.001),z,.029,.002,up,.94);
    }
  }
  function teaRoom(g,low){
    const {axis:x,bedRug,teaRug,teaZ,tableX,chairX,art}=host.SerraGuestPlan;
    const {board,frame,mattress,shelf,rugTop}=host.SerraGuestPlan;
    function rug([cx,cz,w,d],kind,r){
      g.box(kind,cx,rugTop-.0125,cz,w,.025,d,.011,0,2);
      for(const s of [-1,1]){
        const X=cx+s*(w*.5-r),Z=cz+s*(d*.5-r);
        rod(g,kind,V(X,.031,cz-d*.5+r),V(X,.031,cz+d*.5-r),r,r,.45,10);
        rod(g,kind,V(cx-w*.5+r,.031,Z),V(cx+w*.5-r,.031,Z),r,r,.45,10);
      }
    }
    wardrobe(g,7.2,16.445,1);
    rug(bedRug,WOOL,.01);
    g.box(WOOD,x,.528,board[1],board[2],1.034,board[3],.009,.4,2);
    for(const s of [-1,1]){
      backPanel(g,x+.443*s,low);
      const X=x+shelf.offset*s,caseFront=shelf.front+.0165;
      g.box(WOOD,X,.422,(caseFront+shelf.back)/2,shelf.width,.164,shelf.back-caseFront,.006,.46,2);
      g.box(WOOD,X,.419,shelf.front+.0105,.473,.138,.021,.004,.61);
      sprig(g,X,.504,23.44,true);
      readingLight(g,X,low);
    }
    // Inset the load-bearing plinth 75 mm on all four sides, inside the binding.
    g.box(METAL,x,(rugTop+.125)/2,frame[1],frame[2]-.15,.125-rugTop,frame[3]-.15,.01);
    g.box(WOOD,x,.168,frame[1],frame[2],.086,frame[3],.008,.32);
    bedding(g,x,23.82,mattress[2],0,.211,.1,low);
    const [,y,w,h]=art;
    // Orient the front face of the print toward the foot of the bed.
    g.box(INK,x,y,23.815,w+.042,h+.042,.053,.005);
    g.add(new T.PlaneGeometry(w,h).rotateY(PI),ART,0,x,y,23.786);
    rug(teaRug,RUSH,.007);
    chair(g,chairX,teaZ-.984,55,low);chair(g,chairX,teaZ+.984,125,low);
    lathe(g,STONE,tableX,rugTop,teaZ,[
      [0,0],[.32,0],[.324,.002],[.326,.006],[.326,.018],[.346,.018],
      [.351,.0195],[.354,.023],[.355,.027],[.355,.431],[.354,.435],
      [.352,.438],[.349,.4396],[.346,.44],[0,.44]
    ],.22,low?48:80);
    kyusu(g,tableX,rugTop+.44,teaZ,false,low);
    host.SerraWriting.build(g,low,sprig);
    host.SerraGuestDresser.build(g);
    host.SerraCurtains.build(g,low);
  }
  function court(g,c,low){
    // A moss cushion as in the other gardens, in the numbers of this room's own materials.
    const cushion=(x,y,z,w,h,d,id,seed)=>{
      const first=g.a.length;
      host.SerraGarden.tuft(g,x,y,z,w,h,d,seed,low);
      for(let i=first;i<g.a.length;i+=4){g.a[i]=MOSS;g.a[i+1]=id;}
    };
    // Actual parallax behind the three glazed lights. A sheltered 4 m strip
    // with distinct foreground leaves, moss beds, stepping stones and a pine.
    const rng=random(420+c);
    g.box(MOSS,-2.6,-.043,c,5.1,.064,11,0,.48);
    g.box(SKY,-5.13,3.86,c,.01,10,20);
    for(let i=0;i<82;i++){
      let z=c+8*rng()-4,x=-.39-rng()*3.35,h=.09+.41*rng();
      if(i%5===1)g.oval(STONE,x,h*.13,z,.56*h,h*.8,.95*h,.9);
      else cushion(x,-.02,z,.56,h*.94,.74,.14+rng()*.76,i+c*7);
    }
    // Cluster rough stones and dwarf azalea tips below the trained pine.
    for(let j=0;j<37;j++){
      const x=-1.57-rng()*2.967,z=c+8*rng()-4,H= .325+.774*rng();
      for(let i=0;i<7;i++){
        const a=i*2.39,R=.145+.241*rng();
        const top=H*(.62+rng()*.28)-.075,id=rng()*.28;
        // One hill with a few shoulders, each standing on the ground. (Seven balls floated here, and a bed of them was a crate of melons.)
        if(!i)cushion(x,-.03,z,.66,H*1.02,.86,id,j*3+c);
        else if(i%2)cushion(x+.44*cos(a),-.03,z+.56*sin(a),R*1.6,top*.86,R*1.9,id,j*11+i+c);
      }
    }
    for(let j=0;j<12;j++){
      const z=c+6*rng()-3,x=-.94-2.3*rng();
      const H=.151+rng()*.397,D=.211+.35*rng(),lean=.27*rng();
      host.SerraGarden.wornStone(g,x,.181-H*.62,z,.74,H*1.72,D*2.05,Math.floor(rng()*997)+j,lean*.3,STONE,low);
    }
    for(let j=0;j<25;j++){
      const x=-.65-2.12*rng(),z=c+(rng()-.5)*7;
      for(let i=0;i<21;i++){
        const a=2.4*i,h=.2+rng()*.682,L=.208+rng()*.25,m=g.p.length/3;
        const id=.3+.67*rng();
        // A grass blade: folded along its rib, broadest a third of the way up, drawn out to a point.
        const steps=low?5:10,fold=.30,yaw=.9*(id-.6),S=sin(a),C=cos(a);
        for(let k=0;k<=steps;k++){
          const t=k/steps,w=.027*(.55+1.3*t)*Math.pow(1-t,.8);
          const out=L*t*t,up=h*(t*1.6-.82*t*t),bend=yaw*.10*t*t;
          const dx=2*L*t,dy=h*(1.6-1.64*t),d=Math.hypot(dx,dy)||1,nr=-dy/d,ny=dx/d;
          for(const side of [-1,0,1]){
            const r=side*w,lift=Math.abs(side)*w*fold;
            g.point(x+(out+lift*nr)*S+(r+bend)*C,(k?.07:-.03)+up+lift*ny,z+(out+lift*nr)*C-(r+bend)*S,
              nr*S-side*fold*C,ny+.12,nr*C+side*fold*S,NEEDLE,id,side,t);
          }
          if(k)for(let s=0;s<2;s++){const q=m+k*3+s;g.i.push(q-3,q-2,q,q-2,q+1,q)}
        }
      }
    }
  }
  function create(RU,compact,stock,pine){
    const root=new T.Group();root.position.set(-30,0,-24);root.name='Guest wing';
    const programs=[];
    function addRoom(id,label,build){
      const room=new Batch(),pieces=new Batch(),garden=new Batch();
      build(room,pieces,garden);
      const uniforms={field:stock.field,yarn:stock.yarn,boughs:stock.boughs,cut:RU.uCutY,phase:{value:0},doorPhase:{value:0},
        survey:{value:new T.Vector3(...host.SerraSurvey.origins[id])}};
      const mat=host.SerraGuestFinish(uniforms,compact,pieces);
      host.SerraDrape.apply(mat,{rules:[['k==18.||k==19.',1.,1.,1],['k==8.&&abs(id-.26)>.001&&(id<1.4||id>1.5)',.5,.8]],light:[-.55,.75,.2]});
      // The three tree instances share the arrival's buffers. Growth direction
      // and size vary per specimen. No second mesh build or needle upload.
      if(garden.i.length){
        const center=id==='guest2'?20:12;
        const grove=id==='guest2'
          ? [[-2.79,.05,1.03,.666,1.32],[-3.14,-2.09,.81,.824,-1.28],[-2.94,2.94,.94,.734,2.07]]
          : [[-2.79,.38,1.03,.666,1.32],[-3.34,-2.6,.72,.83,-1.28],[-3.27,3.56,1.1,.86,2.07]];
        for(const [u,v,w,h,a] of grove){
          if(compact&&v>2.9)continue;
          const mesh=new T.Mesh(pine,mat);mesh.name=label+' | trained pine';
          mesh.scale.set(w,h,w);mesh.rotation.y=a;
          mesh.position.set(u,.091,center+v);
          mesh.position.sub(V(w*4.66,.08*h,w*4.3).applyQuaternion(mesh.quaternion));
          root.add(mesh);programs.push({id,mesh,uniforms,garden:true});
        }
      }
      for(const [batch,name] of [[room,'shell'],[pieces,'joinery'],[garden,'west garden']]){
        if(!batch.i.length)continue;
        const mesh=batch.mesh(mat,label+' | '+name);
        root.add(mesh);programs.push({id,mesh,uniforms,garden:batch===garden});
        // Living moss outside, a cut wool rug under the bed.
        const pile=batch===garden?host.SerraPile.grow(mesh,{kinds:[MOSS],low:compact})
          :host.SerraPile.grow(mesh,{kinds:[WOOL],look:'rug',low:compact,reach:[6.,10.]});
        if(pile)root.add(pile);
      }
    }
    addRoom('guest2','A5 · Silver reed',(r,g,v)=>{
      bedroom(r,20,true,compact);teaRoom(g,compact);court(v,20,compact);
    });
    const reflect=host.SerraGuestDresser.reflection(root,programs[0].mesh.material,compact);
    addRoom('guest1','B4 · Indigo dusk',(r,g,v)=>{
      bedroom(r,12,false);twins(g,compact);court(v,12,compact);
    });
    return {root,reflect,update(s,a,b,inTwins){
      const bath=host.SerraSurvey.progress('sharedBath',s);
      for(const item of programs){
        item.uniforms.doorPhase.value=bath;
        item.uniforms.phase.value=item.id==='guest2'?a:b;
        item.mesh.visible=item.id==='guest2'?!inTwins&&(!item.garden||s>412&&s<724):
          !item.garden||s>1126&&s<1390;
      }
    }};
  }
  host.SerraGuests={create};
  host.SerraGuests.tailoredPad=tailoredPad;
})(globalThis);
