// C5 | The two basins and the open wet room. All positions are plan metres.
(function(host){
  'use strict';
  const T=host.THREE,{Batch}=SerraEntry,{rod,lathe,wall,line}=SerraLiving.tools;
  const {slab,bowls,bowl,mirror,rim,shower,wc,towels,passage}=SerraBasinPlan;
  const V=(...p)=>new T.Vector3(...p),PI=Math.PI;
  const {screen:pane,channel}=SerraBasinPlan;
  const tileEdge=passage.x-.5*passage.thickness-.025;
  const valveZ=15.165,wandZ=14.912;
  const side=slab[2]/2+.002;
  const lightOffset=(side+mirror[3]/2+.0115)*.5;
  const PLASTER=0,TRAVERTINE=1,STONE=2,FLOOR=3,NUT=4,OAK=5,BLACK=6,BRONZE=7,
    STRIP=8,TOWEL=9,CLAY=10,MAPLE=11,TWIG=12,SEAM=13,GLAZE=14,GLASS=15,
    AMBER=16,SPRAY=17,RIFT=18,MIXER=19,PRINT=20,VOILE=21;
  const print={x:towels[0],y:1.902,w:1.171,h:.57};
  const tapZ=14.701,reach=.16,vesselZ=14.921;
  const stackX=[0,-.005,.004,-.002],foldBase=1.2595,foldHeight=.045;
  const firstDrop=.47,secondDrop=.528,clothRadius=.013,clothArc=clothRadius*PI;
  const drawerBase=.236,drawerTop=rim-.166,drawerGap=.006;
  const drawerCentre=(drawerBase+drawerTop)/2;
  const drawerFront=slab[1]+slab[3]/2-.004,drawerBack=drawerFront-.031;
  const toeLight=slab[1]+.121,flutes=82;
  const drawerWidth=slab[2]*.5-drawerGap;
  const fluteProfile=[[-.36,0,0],[-.164,.0012,1.13],[0,.00265,0],[.164,.0012,-1.13],[.36,0,0]];
  function outline(x,y,w,h,r){
    const s=new T.Shape(),a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2;
    s.moveTo(a+r,c);s.lineTo(b-r,c);s.absarc(b-r,c+r,r,-PI/2,0);
    s.lineTo(b,d-r);s.absarc(b-r,d-r,r,0,PI/2);
    s.lineTo(a+r,d);s.absarc(a+r,d-r,r,PI/2,PI);
    s.lineTo(a,c+r);s.absarc(a+r,c+r,r,PI,PI*1.5);s.closePath();
    return s;
  }
  const carve=(s,depth,r=.002,steps=6)=>new T.ExtrudeGeometry(s,{depth,bevelSize:r,
    bevelThickness:r,bevelSegments:2,curveSegments:steps});
  // One return in the plan, stone on the shower side and a painted reveal
  // around the aperture. Continue the finish over the structural lintel.
  function reveal(g){
    const {x,thickness,start:a,end:b,head,lining:t}=passage;
    const west=x-thickness*.5,east=x+thickness*.5,low=head-t;
    const s=west-.025,d=slab[0]-side;
    for(const [z,Z] of [[14.609,a],[b,17.397]])
      wall(g,FLOOR,s,z,west+.001,Z,.013,3.554);
    // One plane across both returns and lintel, flush with the vanity end.
    wall(g,PLASTER,east-.001,14.609,d,a,.013,3.554,0,2);
    wall(g,PLASTER,east-.001,b,d,17.397,.013,3.554);
    wall(g,FLOOR,s,a,west+.001,b,head,3.554);
    wall(g,PLASTER,east-.001,a,d,b,head,3.554);
    wall(g,PLASTER,s-.001,a,d+.001,a+t,.013,3.554,.0025);
    wall(g,PLASTER,s-.001,b-t,d+.001,b,.013,head,.0025);
    wall(g,PLASTER,s-.001,a+t,d+.001,b-t,low,head,.002);
  }
  function shell(g){
    // Leave the wet quadrant open for the falls to the linear drain.
    wall(g,FLOOR,.159,pane.z,4.454,17.416,.001,.013);
    wall(g,FLOOR,tileEdge,14.58,4.454,pane.z,.001,.013);
    wall(g,TRAVERTINE,2.125,14.594,4.453,14.616,.013,3.554);
    reveal(g);
    wall(g,PLASTER,.178,17.385,4.451,17.406,.013,3.554);
    wall(g,PLASTER,.173,14.594,4.451,17.39,3.55,3.56);
    for(const [a,b] of [[14.601,14.749],[15.731,16.27],[17.25,17.39]])
      wall(g,PLASTER,4.427,a,4.457,b,.013,3.55);
    wall(g,PLASTER,4.427,14.74,4.457,17.26,2.512,3.55);
    // The short return stops at the near bedroom jamb. Leave the entire
    // door clear, with a 2 mm joint either side of the stone at the back.
    wall(g,PLASTER,slab[0]+side,14.61,4.437,14.724,.013,3.55,.003,2);
    // Wrap each existing opening with a single lining. The outer faces
    // meet the bedroom plaster, leaving 895 mm clear between the stiles.
    for(const Z of [15.24,16.76]){
      for(const side of [-1,1])g.box(OAK,4.543,1.237,Z+side*.481,.268,2.456,.067,.004,2.38+side*.248);
      g.box(NUT,4.543,2.483,Z,.268,.058,1.041,.004,.78);
      g.box(FLOOR,4.546,.009,Z,.235,.014,.896,.001);
    }
    linen(g);
    // Set the print on the wall behind the viewer. Both cameras see the
    // same mount, recessed artwork and shadow line above the folded linen.
    const art=print;
    g.box(NUT,art.x,art.y,17.366,art.w,art.h,.038,.003,.86,2);
    g.box(SEAM,art.x,art.y,17.346,art.w-.021,art.h-.021,.004,.001);
    g.add(new T.PlaneGeometry(art.w-.031,art.h-.031).rotateY(PI),PRINT,0,art.x,art.y,17.342);
  }
  function linen(g){
    const [x,z,w,d]=towels;
    const front=z-d/2;
    wall(g,NUT,x-w/2,front,x+w/2,17.385,1.2105,foldBase,.004);
    wall(g,SEAM,x-w/2+.03,17.347,x+w/2-.03,17.385,1.191,1.2105,.002);
    // Compress each fold to the height actually available. The turnover
    // wraps from the bottom to the top in cloth metres around the nose.
    for(let j=0;j<4;j++){
      const first=g.p.length/3,cx=x+stackX[j];
      const cz=front+.086+[0,.003,-.001,.002][j],cy=foldBase+(j+.5)*foldHeight;
      const width=.469-.003*j,depth=.162-.002*j;
      g.box(TOWEL,cx,cy,cz,width,foldHeight,depth,.021,j,4);
      for(let i=first;i<g.p.length/3;i++){
        const u=g.p[i*3]-cx,v=g.p[i*3+1]-cy,t=g.p[i*3+2]-cz;
        const bend=Math.atan2(v,Math.max(.0001,-t-depth*.5+.021));
        g.a[4*i+2]=u+.0014*Math.sin(21*t+1.7*j+4*u);
        g.a[4*i+3]=.022*bend+Math.sign(v)*Math.max(0,t+depth*.5-.021);
        const end=Math.max(0,(Math.abs(u)-width*.5+.022)/.022);
        const centre=v+.0018*Math.sin(32*t+j);
        g.p[i*3]-=Math.sign(u)*(.004+.0006*j)*end*Math.exp(-centre*centre/.000029);
        g.p[i*3+1]+=.0012*Math.sin(31*t+1.2*j+7*u)*end*(1-4*v*v/(foldHeight*foldHeight));
        g.p[i*3+2]+=.0027*Math.sin(8*u+j*2.4)+.0015*u*j;
      }
    }
    const cx=4.015,cy=1.525,cz=17.338;
    rod(g,BLACK,V(cx-.162,cy,cz),V(cx+.162,cy,cz),.009,.009,6,32);
    for(const s of [-1,1])g.box(BLACK,cx+s*.15,cy,17.366,.02,.02,.038,.003,7);
    // Match the 32-sided rail exactly. Both falls share a continuous
    // centre surface, 4 mm of pile on either side and a turned lower hem.
    const rows=[],steps=32,du=.269/steps;
    function row(side,drop,angle){
      const r=drop/.53;
      const a=[],b=[];
      let x=0,z=0,mean=0;
      for(let i=0;i<=steps;i++){
        if(i){
          const k=(i-.5)/steps;
          const tilt=r*(.27*Math.sin(k*18+.6*r)+.105*Math.sin(k*29+.9)+.07*Math.sin(k*9));
          x+=du*Math.cos(tilt);z+=du*Math.sin(tilt);mean+=z;
        }
        a.push(x);b.push(z);
      }
      const v=side<0?-drop:side>0?clothArc+drop:angle*clothRadius;
      rows.push({v,points:a.map((u,i)=>{
        const off=b[i]-mean/(steps+1);
        const f=r*r;
        return V(cx+u-.5*x+.0028*f,cy-drop+Math.sin(angle)*clothRadius+f*(.24*off+.005*(i/steps-.5)),
          cz-clothRadius*Math.cos(angle)+off-.008*f);
      })});
    }
    for(let j=10;j>0;j--)row(-1,j*firstDrop/10,0);
    for(let j=0;j<=16;j++)row(0,0,PI*j/16);
    for(let j=1;j<=11;j++)row(1,j*secondDrop/11,PI);
    const end=rows.length-1,base=g.p.length/3,span=steps+1;
    function vertex(p,n,id,i,v){
      g.point(p.x,p.y,p.z,n.x,n.y,n.z,TOWEL,id,i*du-.1345,v);
    }
    function quad(a,b,c,d){g.i.push(a,b,c,c,b,d);}
    for(const s of [1,-1])rows.forEach(({v,points},j)=>{
      points.forEach((p,i)=>{
        const u=points[Math.min(steps,i+1)].clone().sub(points[Math.max(0,i-1)]);
        const n=rows[Math.min(end,j+1)].points[i].clone().sub(rows[Math.max(0,j-1)].points[i]).cross(u).normalize();
        if(j>=10&&j<=26){
          const angle=PI*(j-10)/16;
          n.set(0,Math.sin(angle),-Math.cos(angle));
        }
        n.multiplyScalar(s);
        const k=g.p.length/3;
        vertex(p.clone().addScaledVector(n,.004),n,s>0?4:5,i,v);
        if(i&&j)quad(k-span-1,s>0?k-1:k-span,s>0?k-span:k-1,k);
      });
    });
    const layer=rows.length*span;
    for(const i of [0,steps])for(let j=0;j<=end;j++){
      const a=base+j*span+i,k=g.p.length/3,n=V(i?1:-1,0,0);
      // The binding turns across the thickness. Give it the extra 8 mm
      // of weave or a single thread stretches into a stripe at the edge.
      for(const v of [a,a+layer]){
        const p=V().fromArray(g.p,3*v);
        g.point(p.x,p.y,p.z,n.x,0,0,TOWEL,6,(i?1:-1)*(v===a?.1345:.1425),rows[j].v);
      }
      if(j){
        if(i===0)quad(k-2,k-1,k,k+1);
        else quad(k-2,k,k-1,k+1);
      }
    }
    for(const j of [0,end]){
      const {points,v}=rows[j];
      let prior=base+j*span;
      for(let k=1;k<=6;k++){
        const start=k===6?base+j*span+layer:g.p.length/3;
        points.forEach((p,i)=>{
          if(k!==6){
            const n=V().fromArray(g.n,3*(base+j*span+i));
            n.multiplyScalar(Math.cos(PI*k/6));n.y-=Math.sin(PI*k/6);
            n.normalize();
            vertex(p.clone().addScaledVector(n,.004),n,4,i,v);
          }
          if(i)quad(prior+i-1,j?start+i-1:prior+i,j?prior+i:start+i-1,start+i);
          if(k>1&&(i===0||i===steps)){
            const a=base+j*span+i;
            if((j===0)===(i===0))g.i.push(a,prior+i,start+i);
            else g.i.push(a,start+i,prior+i);
          }
        });
        prior=start;
      }
    }
  }
  // Cut the flutes across the thickness of one solid front. The grooves
  // continue through the bevel into the cut ends. One mesh for the room.
  function drawer(g,x,y,h,id){
    const first=x-drawerWidth/2,step=drawerWidth/flutes;
    const r=.0014,b=y-h/2,t=y+h/2;
    let previous;
    function slice(X,depth,nx,end){
      const z=drawerFront-depth;
      const nd=Math.hypot(nx,1);
      const row=[
        [b,drawerBack, 0,-1,0],[b,z-r, 0,-1,0],
        [b+r,z, nx/nd,0,1/nd],[t-r,z, nx/nd,0,1/nd],
        [t,z-r, 0,1,0],[t,drawerBack, 0,1,0],
        [t,drawerBack, 0,0,-1],[b,drawerBack, 0,0,-1]
      ];
      const base=g.p.length/3;
      for(const [Y,Z,i,j,k] of row)g.point(X,Y,Z,i,j,k,RIFT,id,depth,1);
      if(previous!=null){
        for(let k=0;k<7;k++){
          if(k===5)continue;
          const a=previous+k,d=base+k;
          g.i.push(a,d,d+1,a,d+1,a+1);
        }
      }
      previous=base;
      if(end){
        const s=g.p.length/3;
        for(let i=0;i<6;i++)g.point(X,row[i][0],row[i][1],end,0,0,RIFT,id);
        for(let i=1;i<5;i++)g.i.push(s,s+i+(end>0?1:0),s+i+(end>0?0:1));
      }
    }
    slice(first,.0011,-1,-1);
    for(let i=0;i<flutes;i++){
      const mid=first+(i+.5)*step;
      // Flat land, rounded shoulder, valley, opposite shoulder and land.
      for(const [u,depth,slope] of fluteProfile)slice(mid+u*step,depth,slope,0);
    }
    slice(first+drawerWidth,.0011,1,1);
  }
  function cabinet(g){
    const [x,z,w,d]=slab,low=z-d/2+.001;
    const height=drawerTop-drawerBase,h=(height-drawerGap)*.5;
    const centre=(low+drawerBack)/2,depth=drawerBack-low;
    // Dark carcase at the joint, flanked by full depth, continuous ends.
    g.box(SEAM,x,(rim-.157+drawerBase)/2,centre,w-.048,rim-.157-drawerBase,depth);
    // Dark rails behind the two reveals. End trims stop the raking view
    // through the slot without filling or widening the drawer fronts.
    g.box(SEAM,x,drawerCentre,drawerBack+.011,w-.006,drawerGap,.022);
    for(const s of [-1,1])
      g.box(SEAM,x,drawerCentre+s*(h+drawerGap)/2,drawerBack+.012,drawerGap,h,.024);
    for(const s of [-1,1]){
      g.box(RIFT,x+s*(w/2-.0135),drawerBase+height/2,centre,.021,height,depth,.001,3+s,2);
      g.box(RIFT,x+s*(w/2-.0015),drawerCentre,(low+drawerFront)/2,.003,height,drawerFront-low,.00063,3+s,2);
      for(let i=0;i<2;i++)drawer(g,x+s*w/4,drawerBase+h/2+(h+drawerGap)*i,h,s<0?0:1);
    }
    g.box(STRIP,x,drawerBase-.0025,toeLight,w-.094,.005,.022);
  }
  // The circular section follows a tangent bend. The last ring faces
  // down into the collar, so the end never exposes a cut cylinder.
  function spout(g,x){
    const bend=.0215,section=.0145,n=32;
    let prior;
    function ring(z,a){
      const base=g.p.length/3,cs=Math.cos(a),sn=Math.sin(a);
      for(let i=0;i<n;i++){
        const t=2*PI*i/n,u=Math.cos(t),v=Math.sin(t);
        g.point(x+section*u,rim+.09+(bend+section*v)*cs,
          z+(bend+section*v)*sn,u,v*cs,v*sn,MIXER,3);
      }
      if(prior!=null)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        g.i.push(prior+i,prior+j,base+i,base+i,prior+j,base+j);
      }
      prior=base;
    }
    ring(tapZ+.011,0);
    for(let i=0;i<=12;i++)ring(tapZ+reach-bend,PI*i/24);
    const tip=tapZ+reach;
    lathe(g,MIXER,x,rim,tip,[[.0101,.09],[.0101,.0801],[.0107,.0796],[.0131,.0796],
      [.0137,.0801],[.0137,.0868],[.0144,.0872],[.0145,.088],[.0145,.09],[.0101,.09]],4,32);
    g.disc(MIXER,x,rim+.0821,tip,.0101,.001,undefined,5);
  }
  function mixer(g,x,z){
    const deck=(id,profile)=>lathe(g,MIXER,x,rim,tapZ,profile,id,40);
    deck(0,[[0,0],[.029,0],[.0298,.0005],[.03,.0013],[.03,.0047],
      [.0296,.0056],[.0287,.006],[.024,.006],[.0221,.0068],[.021,.0082],
      [.021,.009],[.0202,.009],[.0202,.0102],[.021,.0102],
      [.021,.137],[.0208,.138],[.0198,.139],[0,.139]]);
    deck(1,[[0,.139],[.0178,.139],[.0175,.146],[0,.146]]);
    deck(2,[[0,.146],[.0202,.146],[.0208,.1468],[.0208,.1577],
      [.0202,.1587],[.0193,.159],[0,.159]]);
    g.box(MIXER,x,rim+.162,tapZ+.022,.025,.006,.072,.0015,2,3);
    spout(g,x);
    // Waste seat starts exactly at the inner floor of the stone basin.
    const floor=rim-.124+.045/2;
    lathe(g,MIXER,x,floor,z,[[0,0],[.0325,0],[.0321,.0007],[.031,.0013],
      [.027,.0016],[.026,.001],[.026,.0007],[0,.0007]],6,40);
    g.disc(SEAM,x,floor+.0022,z,.026,.003,undefined,4);
    lathe(g,MIXER,x,floor,z,[[0,.0037],[.023,.0037],[.0235,.0043],
      [.0235,.0052],[.0229,.0059],[.021,.0062],[.012,.0065],[0,.0066]],7,40);
  }
  function wash(g,face){
    const [x,z,w,d]=slab,[bw,bd,bz]=bowl;
    const slabPath=outline(0,0,w-.006,d-.006,.005);
    for(const X of bowls)slabPath.holes.push(outline(X-x,z-bz,bw,bd,.021));
    g.add(carve(slabPath,.151,.003,4).rotateX(-PI/2),STONE,0,x,rim-.154,z);
    for(const X of bowls){
      g.box(STONE,X,rim-.124,bz,bw+.028,.045,bd+.028,.01,1);
      mixer(g,X,bz);
    }
    cabinet(g);
    const [mx,mz,my,mw,mh,mr]=mirror;
    g.add(carve(outline(0,0,mw+.019,mh+.019,mr+.009),.041,.002,12),BRONZE,0,mx,my,mz-.045);
    face.add(new T.ShapeGeometry(outline(0,0,mw,mh,mr),16),GLASS,0,mx,my,mz);
    for(const s of [-1,1]){
      const X=mx+s*lightOffset;
      g.box(BRONZE,X,my,14.642,.033,.687,.052,.005);
      g.box(STRIP,X,my,14.668,.018,.666,.01,.004);
    }
  }
  // Seven lobes share a web from the petiole to the first deep cut.
  // Fold each vein in depth and give the tips a little weight.
  function mapleLeaf(g,o,t,l,id,tilt){
    const half=.331,r=l*.174,m=16;
    for(let j=-3;j<=3;j++){
      const angle=t+2*j*half,c=Math.cos(angle),s=Math.sin(angle);
      const length=l*(1-.064*j*j),fold=.063*length;
      function point(a,b,h,u,i){
        const x=a*s+b*c,y=a*c-b*s;
        const nz=tilt*x+y*.22;
        const normal=V(-tilt+i*c*.36,-.22-i*s*.36+.27*u,1).normalize();
        g.point(o.x+x,o.y+y-.144*(x*x+y*y)/l,o.z+nz+h,
          normal.x,normal.y,normal.z,MAPLE,id,u,i);
      }
      const first=g.p.length/3;
      point(0,0,0,0,0);
      for(let k=0;k<m;k++){
        const u=k/m,f=r*Math.cos(half)*(1-u)+length*u;
        const w=(1-u)*r*Math.sin(half)+length*.096*Math.sin(PI*u)*(1-u*u);
        const tooth=k%2?.84:1;
        const drop=-.11*length*u*u;
        point(f,-w*tooth,drop,f/length,-1);
        point(f,0,drop+fold*Math.sin(PI*f/length),f/length,0);
        point(f,w*tooth,drop,f/length,1);
        const n=first+k*3+1;
        if(!k)g.i.push(first,n+1,n,first,n+2,n+1);
        else for(let b=n;b<=n+1;b++)g.i.push(b-3,b-2,b,b-2,b+1,b);
      }
      point(length,0,-.11*length,1,0);
      const tip=first+1+3*m;
      g.i.push(tip-3,tip-2,tip,tip-2,tip-1,tip);
    }
  }
  function cutting(g){
    const x=slab[0],z=vesselZ;
    lathe(g,CLAY,x,rim,z,[[0,0],[.0268,0],[.0277,.0007],[.0277,.0039],
      [.033,.0054],[.038,.0082],[.042,.0125],[.0455,.018],[.0476,.026],
      [.0488,.035],[.049,.054],[.0486,.081],[.0481,.091],[.0478,.093],
      [.0469,.0938],[.0457,.094],[.0443,.0938],[.0435,.0931],[.043,.091],
      [.043,.076],[.0426,.04],[.041,.025],[.038,.018],[.029,.012],[0,.012]],0,48);
    g.disc(CLAY,x,rim+.074,z,.0429,.001,undefined,1);
    const at=(a,b,c=0)=>V(x+a,rim+b,z+c);
    const path=new T.CatmullRomCurve3([at(0,.023),at(.002,.087),at(.024,.16,.004),
      at(.051,.197,-.004),at(.089,.246,-.007),at(.121,.293,-.016)]);
    const twig=new T.TubeGeometry(path,32,.00195,8);
    g.add(twig,TWIG,0,0,0,0);
    mapleLeaf(g,path.getPointAt(1),.48,.055,0,.29);
    // Attach at the actual sampled ring so there are no floating forks.
    for(const [i,a,b,c,t,l,id,tilt] of [
      [23,.121,.21,.026,1.79,.065,1,-.17],[18,.051,.257,.037,-.39,.051,2,.13],
      [12,.066,.163,.060,2.22,.054,3,.27],[10,-.052,.196,-.031,-1.24,.056,4,.26],
      [6,-.104,.176,.021,-2.1,.063,5,-.34],[16,-.019,.242,.009,-.36,.044,6,-.39]]){
      const root=path.getPointAt(i/32),o=at(a,b,c);
      const mid=root.clone().lerp(o,.53);mid.y+=.012;
      line(g,TWIG,[root,mid,o],.00112,id+1,10,6);
      mapleLeaf(g,o,t,l,id,tilt);
    }
  }
  // Sweep the flat wall fixing into a round nose. Each row specifies
  // height, projection, half width, setback and the radius at the back.
  function porcelain(g,kind,id,rows){
    const [x,z]=wc;
    const rings=rows.map(([y,d,w,a,r])=>{
      const row=[];
      function corner(cx,cz,rad,start,n,angle){
        for(let j=0;j<=n;j++){
          const t=start+angle*j/n;
          row.push(V(x+cx+rad*Math.cos(t),y,z+cz+rad*Math.sin(t)));
        }
      }
      corner(a+r,r-w,r,PI,6,PI/2);
      corner(d-w,0,w,-PI/2,40,PI);
      corner(a+r,w-r,r,PI/2,6,PI/2);
      return row;
    });
    const n=rings[0].length,offset=g.p.length/3;
    const dir=(a,b)=>b.clone().sub(a).normalize();
    for(const [i,row] of rings.entries()){
      for(let k=0;k<n;k++){
        const p=row[k],j=(k+1)%n;
        const along=dir(row[(k+n-1)%n],p).add(dir(p,row[j]));
        const vertical=i===0?V(0,-1,0):i===rows.length-1?V(0,1,0):
          dir(rings[i-1][k],p).add(dir(p,rings[i+1][k])).cross(along).normalize();
        g.point(p.x,p.y,p.z,vertical.x,vertical.y,vertical.z,kind,id);
        if(i){
          const l=offset+(i-1)*n+k,m=offset+(i-1)*n+j;
          g.i.push(l,l+n,m,m,l+n,m+n);
        }
      }
    }
    for(const side of [-1,1]){
      const i=side<0?0:rows.length-1,c=g.p.length/3;
      g.point(x+(rows[i][1]+rows[i][3])*.5,rows[i][0],z,0,side,0,kind,id);
      for(let k=0;k<n;k++){
        const a=offset+i*n+k,b=offset+i*n+(k+1)%n;
        if(side>0)g.i.push(c,b,a);else g.i.push(c,a,b);
      }
    }
  }
  function lavatory(g){
    const [x,z]=wc,{width,depth:d,base:b,rim:h,lid:t}=SerraBasinPlan.pan,w=width/2;
    // A dark compressible pad separates the ceramic and the wall tile.
    g.box(SEAM,x+.003,.297,z,.008,.204,.266,.003,2);
    porcelain(g,GLAZE,0,[
      [b,.303,.119,.039,.034],[b+.003,.338,.129,.024,.033],
      [b+.011,.372,.136,.014,.032],[b+.023,.407,.143,.008,.031],
      [.207,.447,.152,.006,.03],[.24,.485,.163,.006,.029],
      [.28,.515,.174,.006,.029],[.327,.538,.183,.006,.028],
      [.365,.549,.187,.006,.027],[h-.019,d-.001,w-.0005,.006,.027],
      [h-.011,d,w,.006,.027],[h-.005,d-.001,w-.001,.007,.026],
      [h-.002,d-.004,w-.004,.009,.026],[h,d-.009,w-.009,.012,.025]
    ]);
    porcelain(g,SEAM,1,[
      [h,d-.018,w-.017,.045,.034],[h+.003,d-.012,w-.011,.043,.034],
      [h+.007,d-.012,w-.011,.043,.034],[h+.009,d-.015,w-.014,.046,.034]
    ]);
    porcelain(g,GLAZE,1,[
      [h+.009,d-.009,w-.01,.033,.03],[h+.011,d-.005,w-.005,.028,.029],
      [h+.014,d-.003,w-.003,.025,.028],[t-.012,d-.003,w-.003,.025,.028],
      [t-.006,d-.005,w-.005,.027,.028],[t-.002,d-.01,w-.01,.032,.028],
      [t,d-.02,w-.019,.041,.026]
    ]);
    // Two recessed keys sit flush inside the stepped brass surround.
    g.box(SEAM,x+.003,1.037,z,.008,.153,.231,.002);
    g.box(BRONZE,x+.008,1.037,z,.008,.151,.229,.00145,6,3);
    g.box(SEAM,x+.012,1.019,z,.002,.047,.163,.0008);
    for(const [dz,len] of [[-.031,.095],[.049,.059]])
      g.box(BRONZE,x+.014,1.019,z+dz,.005,.042,len,.0011,7,3);
  }
  // The opening is seen obliquely. The taps are on the visible west
  // return, with the hose connected at the wall outlet below the cradle.
  function controls(g){
    const east=V(1,0,0),z=valveZ,y=1.154;
    const collar=(x,Y,Z,r,l,r2=r)=>g.disc(BRONZE,x,Y,Z,r,l,east,8,r2);
    g.disc(SEAM,.215,y,z,.087,.003,east);
    collar(.219,y,z,.084,.008,.086);
    collar(.224,y,z,.082,.002,.084);
    // Diverter button, temperature barrel, handle and ceramic index.
    collar(.233,y+.047,z,.0135,.018,.015);
    collar(.242,y+.047,z,.012,.002,.0135);
    collar(.231,y-.012,z,.034,.014,.036);
    g.disc(SEAM,.24,y-.012,z,.031,.005,east);
    collar(.262,y-.012,z,.032,.041);
    collar(.284,y-.012,z,.03,.003,.032);
    rod(g,BRONZE,V(.271,y-.042,z),V(.271,y-.116,z+.013),.0047,.0052,8,14);
    g.box(GLAZE,.286,y+.008,z,.001,.011,.0017);
    const a=wandZ,base=1.117;
    collar(.218,1.184,a+.039,.028,.009,.03);
    collar(.244,1.184,a+.039,.019,.045);
    collar(.273,1.184,a+.039,.021,.019);
    g.box(BRONZE,.277,1.184,a+.02,.026,.031,.042,.006,8,2);
    g.disc(BRONZE,.279,1.184,a,.023,.036,undefined,8);
    g.disc(SEAM,.279,1.203,a,.017,.002);
    lathe(g,BRONZE,.279,base,a,[[0,0],[.013,0],[.015,.002],[.015,.017],[.013,.02],
      [.013,.086],[.016,.09],[.016,.287],[.015,.289],[0,.289]],10,24);
    // A narrow insert with rows of silicone jets on the side of the wand.
    g.box(BLACK,.294,1.355,a,.002,.079,.014,.0009);
    for(let j=0;j<9;j++)for(const dz of [-.003,.003]){
      const p=V(.2947,1.321+j*.0085,a+dz);
      rod(g,SEAM,p,p.clone().addScaledVector(east,.0016),.00148,.00118,0,7);
    }
    const feed=a+.13;
    collar(.219,1.103,feed,.026,.01,.028);
    collar(.246,1.103,feed,.017,.048);
    g.disc(BRONZE,.252,1.074,feed,.012,.037,undefined,8);
    g.disc(BRONZE,.279,1.102,a,.011,.031,undefined,8);
    line(g,BRONZE,[V(.252,1.058,feed),V(.254,.945,feed+.005),V(.273,.687,feed+.034),
      V(.291,.526,feed+.026),V(.301,.465,feed-.004),V(.309,.44,a+.069),
      V(.317,.457,a+.014),V(.322,.512,a-.025),V(.316,.673,a-.035),
      V(.287,.933,a-.007),V(.279,1.089,a)],.0063,9,66,9);
  }
  function showerShelf(g){
    // A 112 mm deep niche with continuous back tile and a hidden top wash.
    wall(g,FLOOR,.161,14.586,1.987,14.622,.001,3.552,0,3);
    for(const [l,r,b,t] of [[.174,1.985,.001,1.124],[.174,1.985,1.49,3.55],
      [.174,.331,1.124,1.49],[.984,1.985,1.124,1.49]])
      wall(g,FLOOR,l,14.621,r,14.734,b,t,0,4);
    g.box(STRIP,.657,1.487,14.702,.606,.005,.009,.001);
    g.box(BRONZE,.657,1.4865,14.724,.65,.007,.016,.001,12);
    for(const [i,x] of [.492,.631,.77].entries()){
      const z=14.679,y=1.124;
      lathe(g,AMBER,x,y,z,[[0,.001],[.024,.001],[.03,0],[.033,.001],[.035,.006],
        [.035,.122],[.034,.133],[.029,.141],[.017,.146],[.013,.149],[.013,.159],[0,.159]],i,26);
      g.disc(BRONZE,x,y+.163,z,.016,.02,undefined,12);
      g.disc(BLACK,x,y+.181,z,.006,.018);
      const angle=[.2,-.09,.09][i];
      const top=new T.BoxGeometry(.058,.009,.012).translate(.018,0,0).rotateY(angle);
      g.add(top,BLACK,0,x,y+.193,z);
      g.box(BLACK,x+.045*Math.cos(angle),y+.188,z-.045*Math.sin(angle),.006,.006,.011,.001);
    }
  }
  function rainfall(g){
    const [x,z]=shower;
    // Suspended plaster lid and a shallow setback for the perimeter light.
    wall(g,PLASTER,.239,14.756,1.946,17.361,2.534,2.654,.003,1);
    wall(g,PLASTER,.182,14.70,1.977,17.402,2.608,2.685,0,1);
    wall(g,STRIP,.222,14.745,.235,17.375,2.557,2.565);
    wall(g,STRIP,.224,14.741,1.954,14.752,2.557,2.565);
    lathe(g,BRONZE,x,2.298,z,[[.011,.009],[.018,.024],[.018,.034],[.013,.039],
      [.013,.217],[.021,.219],[.021,.224],[.045,.225],[.049,.228],[.049,.237]],11,36);
    lathe(g,BRONZE,x,2.298,z,[[.148,0],[.156,0],[.158,.002],[.158,.011],
      [.157,.014],[.152,.016],[.033,.019],[.014,.026]],11,72);
    g.disc(SPRAY,x,2.302,z,.15,.006);
  }
  function walkIn(g,screen){
    const {left,right,z,depth,base,top}=pane,centre=(left+right)*.5;
    const {length,width,z:slot}=channel;
    const x=shower[0],a=x-length/2,b=x+length/2;
    const lo=slot-width/2,hi=slot+width/2,bed=.004,finish=.013;
    // Three planes. The outer triangle finishes flush at the open side.
    // Split at each end of the channel to keep the recess open.
    function floor(A,B,C){
      const n=new T.Triangle(A,B,C).getNormal(V());
      const i=g.p.length/3;
      for(const v of [A,B,C])g.point(v.x,v.y,v.z,n.x,n.y,n.z,FLOOR,5);
      g.i.push(i,i+1,i+2);
    }
    function field(A,B,C,D){floor(A,B,C);floor(A,C,D);}
    const L=.214,R=tileEdge;
    const end=V(R,finish,passage.start),corner=V(R,finish,z);
    const lip=V(right,finish,z),low=V(R,bed,hi);
    field(V(L,.005,14.734),V(L,bed,lo),V(R,bed,lo),V(R,.005,14.734));
    for(const [u,v] of [[L,a],[b,R]])
      field(V(u,bed,lo),V(u,bed,hi),V(v,bed,hi),V(v,bed,lo));
    field(V(L,bed,hi),V(L,finish,z),lip,low);
    floor(low,lip,end);floor(end,lip,corner);
    g.box(SEAM,x,bed-.002,slot,length,.002,width,0,5);
    g.box(BRONZE,x,bed-.001,slot,length-.008,.0018,width-.009,.0006,13);
    // Return the west and east tile over the cut edges below floor level.
    wall(g,FLOOR,.164,14.733,L,z,.001,finish);
    wall(g,FLOOR,R,14.733,R+.01,passage.start,.001,finish);
    screen.box(GLASS,centre,.5*(top+base),z,right-left,top-base,depth,.00135,0,2);
    g.box(BRONZE,left-.003,1.273,z,.012,2.522,.014,.0014,13);
    for(const y of [.016,2.5315])
      g.box(BRONZE,centre,y,z,right-left+.002,.007,.015,.0013,13);
  }
  function wet(g,screen){
    showerShelf(g);
    rainfall(g);
    controls(g);
    wall(g,FLOOR,.164,14.6,.214,17.405,.013,3.55);
    walkIn(g,screen);
    lavatory(g);
  }
  // B3. Unroll the towel wall and the shower surround into one painted
  // sheet in metres. u=0 is the inside corner, v is height above the floor.
  function paintBamboo(compact){
    const width=compact?1536:3072,height=width*2/3;
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):document.createElement('canvas');
    sheet.width=width;sheet.height=height;
    const c=sheet.getContext('2d'),random=host.SerraEntry.random(3380);
    const scale=width/5.4;
    c.setTransform(scale,0,0,-scale,scale*2.4,height);
    const {cos,sin}=Math;
    c.fillStyle='#c1deda';c.fillRect(-2.4,0,5.4,3.6);
    // Broken edges on the near bank, lost edges in the distant wash.
    for(const [j,y] of [2.03,1.78,1.56,1.31,.992,.814,.285,.172].entries()){
      const a=random()*8,b=random()*5;
      const ridge=x=>y+.076*sin(4.13*x+a)+.044*cos(8.41*x+b)+.024*sin(14.71*x+a)+.009*sin(30.5*x+b);
      const wash=c.createLinearGradient(0,y+.06,0,y-.254);
      wash.addColorStop(0,'#407879');wash.addColorStop(.36,'#609899');wash.addColorStop(1,'#c1deda00');
      c.beginPath();c.moveTo(-2.4,-.25);
      let rough=0;
      for(let i=0;i<=1800;i++){
        const x=i*.003-2.4;
        rough=rough*.75+(random()-.5)*.011;
        const h=ridge(x)+rough;
        c.lineTo(x,h);
        if(j%3===0&&random()<.42){
          const r=.002+.008*random();
          c.bezierCurveTo(x-r,h+2*r,x+r,h+1.75*r,x+r,h);
        }
      }
      c.lineTo(3,-.25);c.closePath();
      c.globalAlpha=.102+j*.047;c.fillStyle=wash;c.fill();
    }
    const sunX=.258,sunY=2.055;
    const sun=c.createRadialGradient(sunX,sunY,.067,sunX,sunY,.302);
    sun.addColorStop(0,'#fff1c4');sun.addColorStop(.42,'#ffefc7a9');sun.addColorStop(1,'#fff6d900');
    c.globalAlpha=.83;c.fillStyle=sun;c.fillRect(sunX-.31,sunY-.31,.62,.62);
    c.beginPath();c.arc(sunX,sunY,.082,0,2*PI);c.fillStyle='#fff5d6';c.globalAlpha=1;c.fill();
    function leaf(x,y,angle,len,strength){
      const w=len*(.068+.033*random()),droop=-len*(.18+.31*random())*Math.sign(cos(angle));
      c.save();c.translate(x,y);c.rotate(angle);
      const ink=c.createLinearGradient(0,0,len,droop);
      ink.addColorStop(0,'#245554');ink.addColorStop(.61,'#427777');ink.addColorStop(1,'#62918d');
      c.fillStyle=ink;c.globalAlpha=strength*(.58+.42*random());
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(len*.25,w,len*.48,w+droop*.39,len,droop);
      c.bezierCurveTo(len*.59,-.44*w+droop*.73,len*.19,-1.7*w,0,0);c.fill();
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.32,-w*.22,len*.86,droop*.81);
      c.lineWidth=.0018;c.strokeStyle='#cfe1cc80';c.stroke();c.restore();
    }
    function bough(x,y,length,rise,strength){
      const direction=Math.sign(length);
      const at=t=>[x+t*length,y+t*rise+.186*t*(1-t)];
      c.lineCap='round';c.globalAlpha=strength;c.strokeStyle='#376560';c.lineWidth=.004;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+length*.5,y+rise*.5+.093,x+length,y+rise);c.stroke();
      for(let i=0;i<4;i++){
        const [u,v]=at(.19+.238*i+.078*random());
        const stem=.036+random()*.077,h=i%2===1?.051:-.041;
        const sway=.267*sin(x*19.+y*9.+i*2.157);
        c.beginPath();c.moveTo(u,v);c.lineTo(u+direction*stem,v+h);
        c.lineWidth=.0026;c.globalAlpha=strength;c.stroke();
        for(let j=0;j<4;j++){
          const angle=.71-.505*j+random()*.31+sway;
          const len=.077+random()*.135;
          if(i!==2||j!==1)leaf(u+direction*stem,v+h,direction>0?angle:PI-angle,len,strength);
        }
      }
    }
    function cane(x,slope,r,alpha){
      const at=y=>x+slope*y+.025*sin(3.2*y+x*5.);
      for(let y=-.21;y<3.65;){
        const h=.264+.142*random(),u=at(y),v=at(y+h),w=r*(1.-.14*y);
        c.save();c.translate(u,y);c.transform(1,0,(v-u)/h,1,0,0);
        const ink=c.createLinearGradient(-w,0,w,0);
        for(const [k,pigment] of [[0,'#215151'],[.27,'#3d7270'],[.68,'#709c94'],[1,'#265958']])ink.addColorStop(k,pigment);
        c.fillStyle=ink;c.globalAlpha=alpha;
        c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(-w*.75,.6*h,-w*.99,h);
        c.lineTo(w,h);c.quadraticCurveTo(w*.84,.27*h,w,0);c.fill();
        c.strokeStyle='#244f50';c.lineWidth=.007;c.beginPath();c.moveTo(-1.24*w,h);
        c.quadraticCurveTo(.007,h-.012,1.29*w,h+.004);c.stroke();
        c.strokeStyle='#d0d8b6';c.lineWidth=.002;c.stroke();c.restore();
        y+=h;
        if(random()>.4)bough(v,y,(.22+random()*.324)*(random()>.33?1:-1),.104+.168*random(),alpha*.83);
      }
    }
    cane(2.91,-.086,.022,.24);
    cane(-1.17,.37,.019,.18);cane(.02,-.167,.021,.23);
    cane(-.641,.211,.051,.91);cane(-.468,.244,.034,.89);cane(-.361,.225,.015,.69);
    bough(-.124,1.568,.523,.206,.72);bough(-.18,2.271,.742,.302,.94);
    bough(.072,2.503,1.015,.213,.75);bough(2.668,2.309,-.836,.342,.265);
    // Lift most of the pigment off the moon with a wet brush.
    c.globalAlpha=.74;c.fillStyle=sun;c.fillRect(sunX-.31,sunY-.31,.62,.62);
    c.beginPath();c.arc(sunX,sunY,.082,0,2*PI);c.fillStyle='#fff7d4';c.globalAlpha=.94;c.fill();
    const tex=new T.CanvasTexture(sheet);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return tex;
  }
  // Work in unfolded metres so the thread density follows the waves.
  // A sliding carrier at each crest takes the weight of the double hem.
  function drapes(g,compact){
    const {x,head,start,end,lining,stack}=passage;
    const low=.038,high=head-lining-.036,y=high+.018;
    rod(g,BRONZE,V(x,y,start),V(x,y,end),.008,.008,8,16);
    const folds=5,cols=folds*(compact?12:20),rows=compact?13:23;
    for(const side of [1,-1]){
      const z0=side>0?start+lining+.003:end-lining-.003;
      const phase=side>0?.62:2.17;
      for(let i=0;i<folds;i++){
        const z=z0+side*(i+.5)*stack*.86/folds;
        g.add(new T.TorusGeometry(.012,.002,6,16),BRONZE,8,x,y,z);
        g.box(BRONZE,x,y-.016,z,.006,.014,.004,.001,8);
      }
      const startVertex=g.p.length/3,span=cols+1;
      for(let j=0;j<=rows;j++){
        const t=j/rows;
        let u=0,prevX,prevZ;
        for(let i=0;i<=cols;i++){
          const a=i/cols,w=a*2*PI*folds;
          const ripple=Math.sin(w+.14*Math.sin(a*7+phase+t*3.6)+.15*t*Math.sin(w+phase));
          const relief=(.043-.005*t)*Math.tanh(1.19*ripple);
          const X=x+relief+.006*Math.sin(a*7+t*4+phase);
          const Y=low+t*(high-low)+.003*Math.cos(w+phase)*(1-t)**5;
          const Z=z0+side*(stack*a*(1-.14*t)+.0017*Math.sin(a*11+t*2.7+phase));
          if(i)u+=Math.hypot(X-prevX,Z-prevZ);
          prevX=X;prevZ=Z;
          g.point(X,Y,Z,0,0,0,VOILE,relief,u,Y-low);
          if(i&&j){
            const k=startVertex+j*span+i;
            if(side>0)g.i.push(k-span-1,k-1,k-span,k-span,k-1,k);
            else g.i.push(k-span-1,k-span,k-1,k-span,k,k-1);
          }
        }
      }
      const along=V(),up=V(),here=V();
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const k=startVertex+j*span+i;
        along.fromArray(g.p,3*(i===cols?k:k+1)).sub(here.fromArray(g.p,3*(i?k-1:k)));
        up.fromArray(g.p,3*(j===rows?k:k+span)).sub(here.fromArray(g.p,3*(j?k-span:k)));
        up.cross(along).normalize().multiplyScalar(side).toArray(g.n,3*k);
      }
    }
  }
  const vertexShader=`
    attribute vec4 stock;
    varying vec3 p,n;
    varying vec4 tag;
    void main(){
      p=position;n=normal;tag=stock;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  const base=`
    varying vec3 p,n; varying vec4 tag;
    uniform float phase,cut;
    ${SerraSurvey.field}
    float front(){return surveyFront(p-vec3(4.58,.05,16.76),phase,6.16);}
  `;
  const fragmentShader=base+`
    uniform sampler2D field,yarn;
    uniform sampler2D floorImage,mural;
    vec4 f(vec2 q){return texture2D(field,q);}
    float sat(float a){return clamp(a,0.,1.);}
    float bell(vec2 a){return exp(-dot(a,a));}
    float line(float a,float w){
      float aa=max(.00013,fwidth(a)*.72);
      return (1.-smoothstep(w-aa,w+aa,abs(a)))*min(1.,w/aa);
    }
    float rect(vec2 q,vec2 size){
      vec2 a=abs(q)-size;
      return length(max(a,0.))+min(max(a.x,a.y),0.);
    }
    // A small mountain lake on washi. Layer the washes from the far shore
    // towards the viewer, bleeding their edges along the paper grain.
    vec3 lake(vec2 q){
      vec2 a=q+vec2(.5,.225);
      vec4 tooth=f(q*8.);
      vec4 pulp=f(q*vec2(1.7,12.)+.009*(tooth.rg-.5));
      float fibre=.91+.12*pulp.r+.073*tooth.g;
      vec3 paper=vec3(.939,.883,.75)*fibre;
      float edge=rect(q,vec2(.507,.206))+.0017*(pulp.g-.5);
      if(edge>.002)return paper*(1.-.27*exp(-edge*280.));
      vec3 wash=paper*vec3(.89,.909,.952);
      float width=max(.001,fwidth(a.y));
      float disc=length(a-vec2(.656,.319))-.053;
      wash=mix(wash,vec3(.735,.166,.056)*fibre,1.-smoothstep(-width,width,disc));
      float grain=f(q*1.8).r-.5;
      float mist=.0018*(pulp.g-.5)+.004*grain;
      for(int i=0;i<4;i++){
        float t=float(i),u=a.x+t*.371;
        float rise=.246-.043*t+.079*sin(7.*u+.5)+.028*cos(14.*u);
        float ledge=rise+.063*(f(vec2(u*.53,.16*t)).r-.5)+.021*(f(vec2(u*2.72,.3*t)).g-.5);
        float d=ledge-a.y+mist;
        float ink=(.25+.23*t)*(1.-smoothstep(.001,.134,d))+.10;
        ink*=.84+.22*tooth.r+.33*grain;
        vec3 pigment=mix(vec3(.236,.377,.394),vec3(.014,.053,.051),t/3.);
        wash=mix(wash,pigment,sat(ink)*smoothstep(-width,width,d));
      }
      float horizon=.098+.002*(pulp.g-.5);
      float glint=f(q*vec2(.51,8.)).r;
      vec3 waterInk=mix(vec3(.286,.493,.505),paper,.19+.57*glint);
      waterInk+=vec3(.55,.153,.043)*bell(vec2((a.x-.656)*12.,0.))*glint;
      wash=mix(wash,waterInk,1.-smoothstep(horizon-width,horizon+width,a.y));
      float shore=.138-.242*min(a.x,1.-a.x)+.035*grain;
      float trees=f(vec2(a.x*5.1,.26)).b;
      shore+=.047*trees*trees;
      wash=mix(wash,vec3(.018,.044,.041)*fibre,smoothstep(-width,width,shore-a.y+mist));
      return mix(wash,paper,smoothstep(-width,width,edge));
    }
    // Two neighbouring slices of the same vein-cut block. Follow the
    // depositional beds across the join. Pores break independently.
    vec3 travertine(vec2 uv,out float pit){
      float leaf=abs(uv.x),y=uv.y;
      vec4 swell=f(vec2(leaf*.204,y*.233)+.851);
      vec4 ripple=f(vec2(leaf*.67,y*1.03)+.163);
      vec4 chip=f(uv*vec2(2.75,3.3)+.057);
      float h=y+.078*(swell.r-.5)+.017*(ripple.g-.5)+.003*(chip.g-.5);
      h+=.0022*(f(uv*vec2(7.1,5.3)).g-.5);
      vec4 bed=f(vec2(leaf*.142,h*1.74)+.45);
      vec4 lamina=f(vec2(leaf*.178,h*4.6)+.351);
      vec4 silk=f(vec2(uv.x*.392,h*9.52)+.07);
      float value=.42+1.32*(bed.r-.5)+.87*(lamina.r-.5)+.52*(silk.g-.5);
      value+=.27*(swell.g-.5)+.13*(ripple.g-.5);
      float seam=smoothstep(.52,.8,lamina.b)*(.34+.66*bed.g);
      float sand=smoothstep(.6,.86,silk.b);
      vec3 pigment=mix(vec3(.266,.147,.082),vec3(.764,.578,.445),sat(.132+value));
      pigment*=1.+.24*(chip.g-.5)+.11*(ripple.b-.5)-.32*seam+.25*sand;
      // The two random channels have different cell widths. Elongated
      // holes follow the beds and a lighter calcite rim catches the wash.
      vec2 poreUV=vec2(uv.x,h);
      vec4 seed=f(poreUV*vec2(.198,.426)+.184);
      vec4 fleck=f(poreUV*vec2(.417,.731)+.239);
      float pock=seed.a+.24*(chip.g-.5)+.31*(bed.g-.5)+.073*(silk.b-.5);
      float fine=fleck.a+.27*(lamina.g-.5);
      float feather=clamp(fwidth(pock)*.28,.028,.099);
      float voids=smoothstep(.86-feather,.86+feather,pock);
      float ridge=smoothstep(.74-feather,.74+feather,pock)-voids;
      pit=min(1.,voids+.67*smoothstep(.746,.96,fine));
      return pigment*(1.+.41*ridge-.68*pit);
    }
    // A pair of oblique mineral seams passes through the whole stone.
    // One coordinate system for the lip, cutouts, face and bowl floors.
    vec3 soapstone(vec3 point,out float grit){
      vec2 q=vec2(point.x+.341*point.z,point.y+.763*point.z);
      vec4 cloud=f(q*vec2(.42,.713)+.521);
      vec4 grain=f(q*vec2(2.41,2.5)+.026);
      vec4 fine=f(q*vec2(6.1,7.56));
      float bend=.061*(cloud.r-.5)+.024*(grain.r-.5)+.0091*(fine.g-.5);
      float a=q.y+.343*q.x-.624+bend;
      float b=q.y-.398*q.x-.534-.76*bend+.009*(grain.b-.5);
      float threads=line(a,.00091)*(.49+grain.b)+line(b,.00136)*(.37+cloud.b);
      float echo=.27*line(a-.041+.031*(grain.r-.5),.0007);
      echo+=.34*line(b+.063-.05*(grain.g-.5),.00058);
      float trail=abs(fract((q.y-.58*q.x+grain.r*.023+cloud.r*.127)*4.12)-.5);
      echo+=.23*line(trail,.0031)*smoothstep(.28,.682,grain.b);
      float body=.67+.49*cloud.r+.47*(grain.g-.5)+.41*(fine.b-.5);
      grit=fine.g-.5;
      float salt=smoothstep(.66,.907,f(.71*q).a)*.016;
      return vec3(.058,.056,.05)*body+vec3(.45,.419,.379)*(threads+echo)+salt;
    }
    ${host.SerraGrain}
    // What the honed top shows at a low angle: the travertine behind it with the mirror's glow and the two lamps, and the
    // taps and the vase standing in between. Honed stone scatters, so everything softens with its distance.
    vec3 behindTop(vec3 q,vec3 R,float basin){
      float t=q.z/max(.03,-R.z),wide=.010+.26*t;
      vec2 h=q.xy+R.xy*t;
      float g=max(0.,rect(vec2(h.x,h.y-${mirror[2]}),vec2(${(mirror[3]/2-mirror[5]).toFixed(4)},${(mirror[4]/2-mirror[5]).toFixed(4)}))-${mirror[5]});
      float b=max(0.,rect(vec2(abs(h.x)-${lightOffset.toFixed(4)},h.y-1.538),vec2(.015,.337)));
      float a=.024/(.024+.5*wide);
      float light=1.86*a*exp(-g/(.024+.5*wide))+.308*exp(-g/(.132+wide))+1.13*a*exp(-b/(.032+.5*wide))+.219*exp(-b/(.137+wide));
      float bed=.80+.62*(f(vec2(h.x*.14,h.y*1.74)+.45).r-.5)+.40*(f(vec2(h.x*.30,h.y*3.2)+.11).g-.5);
      vec3 wall=vec3(.545,.375,.262)*bed*(vec3(.60,.45,.36)+vec3(1.481,.922,.538)*light)+vec3(.52,.235,.075)*light;
      float glass=1.-smoothstep(-wide*.5,wide*.5,rect(vec2(h.x,h.y-${mirror[2]}),vec2(${(mirror[3]/2-mirror[5]).toFixed(4)},${(mirror[4]/2-mirror[5]).toFixed(4)}))-${mirror[5]});
      wall=mix(wall,vec3(.20,.27,.28),glass);
      wall=mix(wall,vec3(.46,.55,.55),smoothstep(-.5*wide,.5*wide,abs(h.x)-1.12));
      if(basin<.5){
        float s=(q.z-(${tapZ}-14.616))/max(.03,-R.z);
        if(s>0.){
          vec2 v=q.xy+R.xy*s;float w=.003+.16*s;
          float d=max(abs(v.x-(q.x<0.?${bowls[0]}:${bowls[1]})+3.31)-.019,v.y-1.0);
          wall=mix(wall,vec3(.060,.040,.028),1.-smoothstep(-w,w,d));
        }
        s=(q.z-(${vesselZ}-14.616))/max(.03,-R.z);
        if(s>0.){
          vec2 v=q.xy+R.xy*s;float w=.003+.16*s;
          float d=max(abs(v.x)-.040,v.y-.955);
          wall=mix(wall,vec3(.47,.36,.24),1.-smoothstep(-w,w,d));
        }
      }
      return wall;
    }
    vec3 timber(vec2 q,float id){
      vec4 a=f(q*vec2(.083,.47)+id);
      vec4 b=f(q*vec2(.272,3.52)+id);
      float ring=84.*(q.y+.043*a.r+.0057*b.g);
      float fade=1.-smoothstep(.12,.54,fwidth(ring));
      float stria=sin(6.283*ring+3.73*b.r);
      float rough=f(q*vec2(1.03,19.1)+id).g-.5;
      vec2 cut=boardGrain(q*vec2(1.5,1.9),id*3.1);
      return vec3(.141,.087,.054)*(.89+.40*(a.g-.5)+.30*(b.r-.5)+.16*rough+1.05*cut.x);
    }
    // Rift cut, grain up the face. Pores become cells on the end cut.
    // Adjacent rows share their board across the horizontal shadow gap.
    vec3 goldenOak(vec3 q,vec3 N,float id,out float rough,out float relief){
      float end=pow(abs(N.y),6.);
      float across=id<1.5?q.x+.31*q.z:q.z-.31*q.x;
      float seed=id*7.113;
      vec4 drift=f(vec2(across*.62,q.y*.34)+seed);
      float grain=across+.013*(drift.r-.5)+.0026*(drift.b-.5);
      vec2 v=vec2(grain,q.y);
      vec4 figure=f(v*vec2(5.62,.179)+seed);
      vec4 fleck=f(v*vec2(2.72,11.53)+seed);
      float growth=grain*262.+.59*figure.g+.24*drift.g;
      float phase=fract(growth);
      float aa=fwidth(growth);
      float late=smoothstep(.71-.19*figure.r,.956,phase)*(1.-smoothstep(.954,1.,phase));
      late=mix(late,.18,smoothstep(.1,.61,aa));
      vec2 vessel=vec2(grain,mix(q.y*.078,q.z,end));
      float pore=smoothstep(.55,.795,f(vessel*43.74+seed).g)*(1.-smoothstep(.19,.7,aa));
      float fibre=(f(v*vec2(13.,1.18)+seed).a-.5)*(1.-smoothstep(.017,.087,aa));
      float ray=smoothstep(.6,.736,fleck.g)*(1.-smoothstep(.001,.004,fwidth(q.y)));
      float tone=.19+.39*late+.49*pore-.52*fibre+.71*(figure.r-.5)+.42*(drift.g-.5)-.19*ray;
      rough=.54+.086*late+.171*pore-.073*ray+.114*end;
      relief=.061*late-.182*pore+.084*fibre;
      return mix(vec3(.86,.494,.204),vec3(.26,.094,.029),sat(tone))*(1.-.17*end);
    }
    // Angular extents of the warm ceiling slot and the light through
    // the opening. Spread the reflections with the local satin finish.
    vec3 wetRoomLight(vec3 r,float rough){
      float soft=.008+.28*rough;
      float cove=1.-smoothstep(.014,.014+soft,abs(r.y-.618));
      float wash=1.-smoothstep(.05,.05+soft,abs(r.y-.89));
      float edge=1.-smoothstep(.02,.02+soft,abs(abs(r.z)-.625));
      float opening=smoothstep(.68-soft,.76+soft,r.x)*(1.-smoothstep(.20,.23+soft,abs(r.y-.14)));
      vec3 ambient=mix(vec3(.235,.16,.105),vec3(.038,.034,.032),smoothstep(-.72,.08,r.y));
      return ambient+vec3(1.,.747,.446)*(cove*.95+wash*.29)/(1.+7.*rough)
        +vec3(.92,.778,.58)*(opening*.17+edge*.64*smoothstep(.27,.62,r.x))/(1.+3.*rough);
    }
    // Each small piece has a slightly different pitch. Bevel the glaze into
    // the grout, so a light travels across one edge at a time during the turn.
    vec3 ceramic(vec2 uv,vec3 N,vec3 eye,out vec3 sheen){
      vec2 size=vec2(.292,.252);
      vec2 grid=(uv-vec2(abs(N.x)>.64?14.734:.214,.013))/size;
      vec2 q=fract(grid)-.5;
      vec2 d=(.5-abs(q))*size;
      vec2 aa=max(fwidth(uv)*.59,vec2(.0001));
      vec2 joint=smoothstep(vec2(.001)-aa,vec2(.001)+aa,d);
      float face=joint.x*joint.y;
      vec4 kiln=textureLod(field,floor(grid)*vec2(.163,.217),0.)-.5;
      vec4 wave=f(uv*vec2(1.2,.73))-.5;
      vec2 roll=sign(q)*(1.-smoothstep(vec2(.001),.0055+aa,d));
      vec2 tilt=roll*.133+q*.047+kiln.gb*.061+wave.rg*.05;
      vec3 tangent=abs(N.z)>.64?vec3(1.,0.,0.):vec3(0.,0.,1.);
      vec3 normal=normalize(N+tangent*tilt.x+vec3(0.,tilt.y,0.));
      vec3 ray=reflect(-eye,normal);
      float fresnel=.055+.39*pow(1.-sat(dot(eye,normal)),4.);
      // Trace the bright rim of the opposite wall and the vertical light
      // beside the washstand. Only the reflection shifts with the eye.
      float run=abs(N.x)>.64?1.75:2.65;
      float h=p.y+run*ray.y/max(.1,dot(ray,N));
      float slot=exp(-abs(h-2.54)*13.)+.23*exp(-abs(h-2.54)*3.);
      vec3 lamp=vec3(2.38,1.538,14.67)-p;
      vec3 delta=ray*dot(lamp,ray)-lamp;
      float bar=bell(vec2(length(delta.xz)*10.,max(abs(delta.y)-.32,0.)*9.));
      vec3 reflected=wetRoomLight(ray,.136+.05*wave.b)*1.52;
      reflected+=vec3(4.1,3.17,2.4)*(slot+bar*1.39);
      reflected+=vec3(.74,.75,.71)*smoothstep(.59,.94,ray.x)*(1.-smoothstep(.08,.4,abs(ray.y)));
      sheen=face*fresnel*reflected;
      vec3 clay=vec3(.416,.523,.446)*(.985+.17*kiln.r+.115*wave.g+.034*wave.b);
      return mix(vec3(.301,.339,.286),clay*(1.-.071*length(roll)),face);
    }
    // Chips cut through the polished matrix at two scales. Filter out the
    // smaller aggregate as it drops below the size of a screen pixel.
    float chips(vec2 uv){
      vec4 a=fract(floor(uv).xyxy*vec4(.1031,.103,.0973,.1099));
      a+=dot(a,a.wzxy+33.33);
      vec4 seed=fract((a.xxyz+a.yzzw)*a.zywx);
      vec2 local=fract(uv)-.5+(seed.rg-.5)*.61;
      float aa=max(.001,length(fwidth(uv))*.43);
      float d=max(abs(local.x+(seed.a-.5)*local.y),length(local*vec2(.78,1.09)));
      float radius=.037+.14*seed.a;
      return (1.-smoothstep(radius-aa,radius+aa,d))*(seed.b-.57)*(1.-smoothstep(.12,.52,aa));
    }
    vec3 brass(vec3 N,vec3 R,vec3 eye,vec2 uv,float id,float dust){
      float wear=smoothstep(.001,.19,1.-max(max(abs(N.x),abs(N.z)),abs(N.y)));
      float polish=f(uv*vec2(1.4,14.6)).r-.5;
      float strokes=f(uv*vec2(1.7,57.)).b-.5;
      float brushed=strokes*(1.-smoothstep(.14,.68,740.*fwidth(uv.y)));
      float rough=.317+.095*polish+.046*dust+.14*brushed-.152*wear;
      vec3 f0=mix(vec3(.09,.055,.02),vec3(.89,.72,.36),.39+.38*wear+.12*polish);
      vec3 F=mix(f0,vec3(1.),pow(1.-sat(dot(N,eye)),5.));
      return F*wetRoomLight(R,rough)*(1.+.21*brushed+.13*dust)*(id==7.?1.42:1.);
    }
    // The light either side of the mirror is close enough to shift over
    // the barrel as it turns down. Blur it with the brushing.
    vec3 darkBronze(vec3 N,vec3 R,vec3 eye,float id){
      float cx=p.x<3.31?${bowls[0]}:${bowls[1]};
      vec3 q=p-vec3(cx,${rim},${tapZ});
      vec2 a=id>5.5?vec2(q.x,q.z-${(bowl[2]-tapZ).toFixed(4)}):
        id==3.?vec2(q.x+q.y,q.z):vec2(q.y,q.x+.87*q.z);
      float wear=smoothstep(.001,.186,1.-max(abs(N.x),max(abs(N.y),abs(N.z))));
      float stroke=f(a*vec2(46.,1.68)).b-.5;
      float hair=f(a*vec2(10.1,.71)).a-.5;
      float grain=(stroke+.5*hair)*(1.-smoothstep(.00024,.0017,fwidth(a.x)));
      float stain=f(a*3.94).g-.5;
      float rough=clamp(.336+.194*grain+.194*stain-.092*wear,.16,.55);
      vec3 f0=vec3(.179,.115,.073)*(1.+.28*grain+.22*stain);
      if(id==1.||id==5.)f0*=.24;
      if(id==4.||id>=6.)f0*=1.41;
      vec3 F=mix(f0,vec3(1.),pow(1.-sat(dot(N,eye)),5.));
      vec3 radiance=wetRoomLight(R,rough)*.72;
      radiance+=vec3(.092,.081,.064)*(.68+.51*smoothstep(-.9,.66,R.y));
      radiance+=vec3(.23,.17,.102)*exp(-abs(R.y-.47)*6.21);
      for(int i=0;i<2;i++){
        vec3 v=vec3(3.31+${lightOffset.toFixed(5)}*(2.*float(i)-1.),1.538,14.67)-p;
        float b=length(v.xz);
        float dist=length(normalize(v.xz)-normalize(R.xz+vec2(.00001)));
        float edge=max(.0,abs(R.y*b/max(.05,length(R.xz))-v.y)-.327);
        radiance+=vec3(1.,.736,.43)*bell(vec2(dist/(rough*.62),edge/(rough*b)))*(.41/rough);
      }
      float window=exp(-abs(R.x-.412)/(.49*rough))*smoothstep(-.14,.24,R.z);
      radiance+=vec3(.422,.302,.19)*window;
      if(id==5.){
        vec2 pix=vec2(q.x,q.z-${reach})/.00155;
        float grid=length(fract(pix+.5)-.5);
        float holes=(1.-smoothstep(.243,.36,grid))*(1.-smoothstep(.22,.8,length(fwidth(pix))));
        return (.31+.76*radiance)*F*(1.-.91*holes);
      }
      float ground=id<5.?smoothstep(.0,.019,q.y):.93;
      return radiance*F*(.36+.64*ground);
    }
    // Radial rows are milled into a single turned spray plate. Filter
    // at this camera's pixel footprint so the holes fade in a long shot.
    vec3 jets(vec2 q,vec3 R,float dust){
      float r=length(q),row=floor(r/.021+.5);
      float a=atan(q.y,q.x+.000001)*.159155;
      float steps=max(1.,6.*row);
      vec2 h=vec2((fract(a*steps+.5)-.5)*.022,r-.021*row);
      float px=max(.0001,length(fwidth(q)));
      float d=length(h);
      float lip=1.-smoothstep(.0031-px*.52,.0031+px*.52,d);
      float jet=1.-smoothstep(.0012-px*.52,.0012+px*.52,d);
      float fade=smoothstep(.003,.012,px);
      float spot=mix(lip*.47+jet*.66,.041,fade)*step(.5,row)*step(row,6.5);
      vec3 plate=vec3(.098,.057,.023)*(.74+1.34*r+.1*dust)+wetRoomLight(R,.38)*.13;
      return mix(plate,vec3(.009,.006,.004),min(1.,spot));
    }
    void main(){
      if(p.y>cut)discard;
      float delta=front();
      if(delta>=1.55){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 N=normalize(n),eye=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      vec3 R=reflect(-eye,N);
      float k=tag.x,id=tag.y,x=p.x-3.31,y=p.y,z=p.z-14.616;
      vec2 uv=abs(N.y)>.64?p.xz:abs(N.z)>.64?p.xy:p.zy;
      float dust=f(uv*6.57).g-.5;
      float frame=rect(vec2(x,y-${mirror[2]}),vec2(${(mirror[3]/2-mirror[5]).toFixed(4)},${(mirror[4]/2-mirror[5]).toFixed(4)}))-${mirror[5]};
      float bar=rect(vec2(abs(x)-${lightOffset.toFixed(4)},y-1.538),vec2(.015,.337));
      float lambert=.745+.19*N.y-.085*N.x-.067*N.z;
      vec3 key=vec3(.628,.478,.384)*lambert;
      key+=vec3(.633,.42,.284)*bell(vec2(x*.76,(y-1.545)*.97))/(1.+z*z*1.74);
      vec3 c=vec3(.828,.763,.674)*(1.+.095*dust);
      vec3 glow=vec3(0.);
      float ao=1.,spec=0.;
      if(k==21.){
        vec2 cloth=tag.zw;
        vec3 threads=texture2D(yarn,cloth/.0336).rgb;
        float rib=sat(.5+id*12.*sign(eye.x));
        float fold=mix(.38,1.09,rib);
        float hem=min(cloth.y-.031,2.318-cloth.y);
        float stitch=line(hem,.0011)*(.28+.14*sin(cloth.x*1088.));
        float weave=1.+.19*(threads.g-.5)+.087*(threads.b-.5)+.092*dust;
        float side=abs(dot(N,eye));
        float gap=min(p.z-${passage.start},${passage.end}-p.z);
        float through=(.143+.14*(1.-side))*(1.-smoothstep(.0,.04,-hem));
        key=vec3(.736,.646,.56)*(.72+.28*abs(N.x))*(fold+through);
        c=vec3(.923,.962,.904)*weave*(1.-stitch);
        ao*=1.-.42*exp(-abs(gap-.01)*46.);
        ao*=1.-.48*exp(-max(0.,cloth.y)*11.)-.43*exp(-max(0.,2.376-cloth.y)*17.);
        glow=vec3(.076,.069,.054)*pow(1.-side,3.)*rib;
      }else if(k==20.){
        vec2 centre=p.xy-vec2(${print.x},${print.y});
        c=lake(centre);
        key=vec3(.96,.833,.722)*(.89+.24*bell(centre*vec2(1.8,3.)));
        ao*=1.-.32*exp(-max(0.,-rect(centre,vec2(${(print.w-.031)/2},${(print.h-.031)/2})))*155.);
      }else if(k==0.&&id==1.){
        // The setback is an indirect source. Keep its plaster fascia dark.
        float run=max(0.,min(min(p.x-.214,1.962-p.x),min(p.z-14.734,17.385-p.z)));
        c=vec3(.55,.467,.389)*(1.+.093*dust);
        key=vec3(.57,.399,.297)*(.84+exp(-run*9.));
        glow=vec3(.54,.283,.104)*exp(-run*21.)*smoothstep(2.532,2.561,y);
        ao*=1.-.39*exp(-length(p.xz-vec2(1.09,15.15))*19.);
      }else if(k==0.){
        vec4 plaster=f(uv*.492+vec2(.17,.41));
        float powder=.997+.096*(plaster.r-.5)+.121*dust+.067*(plaster.g-.5);
        c=vec3(.673,.63,.58)*powder;
        if(abs(N.y)<.86){
          float u=p.z>17.38?2.125-p.x:17.385-p.z;
          // Continue the painting along the short jambs, perpendicular
          // to the mural. A constant z would stretch one texel into a stripe.
          if(abs(N.z)>.64&&p.z<17.38)u+=(2.125-p.x)*sign(p.z-16.);
          vec2 sheet=(vec2(u+2.4,y)+.003*(plaster.rg-.5))/vec2(5.4,3.6);
          c=texture2D(mural,sheet).rgb*powder;
          c=mix(c,vec3(dot(c,vec3(.25,.63,.12))),.286);
          // Carry cool skylight around the return and reserve warm spill
          // for the light next to the washstand and the linen.
          key=vec3(.845,.866,.847)*(.94-.08*N.z-.026*N.x);
          if(p.x<2.15&&p.z>16.8){
            float sun=distance(vec2(u,y),vec2(.258,2.055));
            glow+=vec3(.61,.399,.155)*exp(-max(0.,sun-.072)*11.);
          }
          if(p.x>4.4)c=vec3(.533,.731,.698)*powder;
          float end=min(abs(p.z-${passage.start}),abs(p.z-${passage.end}));
          float gather=length(vec2(end,max(0.,y-2.418)));
          ao*=1.-.35*exp(-gather*23.)*exp(-abs(p.x-${passage.x})*9.);
        }
        if(p.z>17.38)ao*=.68+.36*bell(vec2((x+.106)*1.5,(y-1.676)*1.22));
        float wallLight=bell(vec2((x+.076)*1.61,(y-1.622)*1.368));
        key+=vec3(.258,.184,.13)*wallLight;
        ao-=.47*bell(vec2((x+.102)*3.42,(y-1.211)*14.));
        ao-=.36*bell(vec2((p.x-4.016)*6.7,(y-1.272)*3.32));
        if(p.z>17.38){
          float art=rect(p.xy-vec2(${print.x},${print.y-.014}),vec2(${print.w/2},${print.h/2}));
          ao*=1.-.53*exp(-max(0.,art)*34.);
          float folded=rect(vec2(x+.102,y-1.346),vec2(.213,.073))-.009;
          float hanging=rect(vec2(p.x-4.015,y-1.251),vec2(.116,.256))-.013;
          ao*=1.-.48*exp(-max(0.,folded)*32.)-.51*exp(-max(0.,hanging)*43.);
        }
        ao-=.33*exp(-max(0.,y-.013)*15.);
        if(z<1.1)ao-=.23*exp(-z*8.);
        if(id==2.){
          float spill=exp(-max(0.,z)*5.9)*exp(-max(0.,abs(y-1.538)-.278)*7.1);
          key+=vec3(.724,.419,.191)*spill;
          float vanity=rect(vec2(z-.28,y-.535),vec2(.278,.313));
          ao*=1.-.6*exp(-max(0.,vanity)*16.)*abs(N.x);
          ao*=1.-.22*exp(-abs(abs(x)-1.15)*32.);
        }
      }else if(k==1.){
        float pit;
        c=travertine(vec2(x,y),pit)*(1.+.11*dust);
        float gap=abs(frame)-.01;
        float halo=1.86*exp(-gap/.024)+.308*exp(-gap/.132);
        float lamps=1.13*exp(-abs(bar)/.032)+.219*exp(-abs(bar)/.137);
        key+=vec3(1.481,.922,.538)*(halo+lamps);
        glow+=vec3(.72,.325,.103)*(halo+lamps)*(.81-.59*pit);
        key*=.80+.24*exp(-max(0.,frame)*2.6);
        ao-=.296*line(x,.00119)+.315*exp(-abs(y-.848)*23.);
        ao-=.31*bell(vec2((abs(x)-.493)*18.,(y-.934)*8.1));
        ao-=.27*exp(-abs(abs(x)-.992)*23.);
      }else if(k==2.){
        float grit;
        c=soapstone(vec3(x,y,z-.558),grit);
        float u=p.x-(x<0.?${bowls[0]}:${bowls[1]});
        float shade=bell(vec2(u/.061,(z-.085)/.062))+.91*bell(vec2(x/.076,(z-.305)/.052));
        shade+=.43*bell(vec2((u+.018)/.035,(z-.166)/.132))+.33*bell(vec2((x-.032)/.055,(z-.27)/.124));
        ao-=.74*shade;
        key=vec3(.731,.607,.497)*(.69+.51*N.y-.071*N.x-.04*N.z);
        key+=vec3(.361,.214,.101)*smoothstep(.52,.98,N.y);
        if(y<.846&&abs(u)<.345&&abs(z-.323)<.185){
          ao*=.76+.20*smoothstep(.737,.851,y);
          if(id==1.){
            ao*=.66+.34*smoothstep(.0,.077,min(.328-abs(u),.17-abs(z-.323)));
            ao*=1.-.79*exp(-max(0.,length(vec2(u,z-.323))-.032)*123.);
            ao*=1.-.71*bell(vec2(u,z-.297)*22.);
          }
        }
        if(y>.846){
          ao*=1.-.76*exp(-max(0.,length(vec2(u,p.z-${tapZ}))-.03)*164.);
          ao*=1.-.83*exp(-max(0.,length(vec2(x,p.z-${vesselZ}))-.028)*113.);
        }
        float fresnel=.037+.268*pow(1.-sat(dot(N,eye)),5.);
        float edge=1.-max(abs(N.x),max(abs(N.y),abs(N.z)));
        float slope=1.-smoothstep(.70,.93,abs(R.y));
        vec3 bounce=vec3(.123,.093,.071)+wetRoomLight(R,.41+.163*grit)*.61;
        bounce+=vec3(.31,.248,.176)*max(0.,-R.z)*slope;
        glow=bounce*fresnel*(1.+6.*edge+.38*grit)*max(.017,ao);
        // (the arris along the front and round the basins is eased, and catches the lamps)
        glow+=vec3(.30,.205,.125)*edge*(1.-edge)*smoothstep(.2,.8,N.y);
        if(N.y>.6){
          float inside=y<.846?1.:0.;
          vec3 M=normalize(N+vec3(.030*grit,0.,.030*(f(p.xz*3.1).g-.5)));
          float low=pow(1.-sat(dot(M,eye)),4.);
          glow+=behindTop(vec3(x,y,z),reflect(-eye,M),inside)*(.030+.50*low)*(.86+.5*grit)*mix(1.,.45,inside)*(.35+.65*ao);
        }else if(N.z<-.5&&y<.846)glow+=vec3(.105,.066,.036)*(.4+.6*smoothstep(.72,.84,y));       // the near side of a basin faces the lit wall
        if(y<.846&&abs(u)<.345&&abs(z-.323)<.185)
          glow+=vec3(.013,.011,.0072)*smoothstep(.722,.84,y);
        ao*=.71+.29*smoothstep(0.,.053,z);
        if(y<.7)ao*=.68;
      }else if(k==3.){
        if(N.y>.8&&y<.05){
          vec2 slab=vec2(.85,.71);
          vec2 q=fract((uv-vec2(3.31,14.616))/slab)-.5;
          vec2 edge=(.5-abs(q))*slab;
          float grout=max(line(edge.x,.00125),line(edge.y,.00125));
          vec2 grainWarp=.74*(f(uv*.38).rg-.5);
          float chip=chips(uv*47.+grainWarp)+.82*chips(mat2(.8,.6,-.6,.8)*uv*114.);
          vec4 grain=f(uv*1.23)-.5;
          c=vec3(.584,.592,.58)*(1.+.084*grain.r+.16*dust+chip*.78-.35*grout);
          key+=vec3(.096,.146,.189);
          float strip=min(abs(p.z-15.25),abs(p.z-16.75));
          ao*=1.-.54*bell(vec2((p.x-${passage.x})*11.,strip*10.));
          vec2 warp=grain.gb*.0037+.0006*q+sign(q)*.009*exp(-edge*330.);
          vec2 st=(p.xz-vec2(.14,14.52))/vec2(4.56,2.96);
          vec3 reflected=textureLod(floorImage,st+warp,1.45+.44*grain.g).rgb;
          float polish=(.207+.39*pow(1.-sat(dot(eye,N)),3.))*(1.-grout)*smoothstep(.58,.91,phase);
          c*=1.-polish;
          glow=polish*reflected;
          spec=.087*(1.-grout);
        }else{
          c=ceramic(uv,N,eye,glow);
          key+=vec3(.052,.114,.146);
        }
        // The aperture has no sill. Only the two remaining returns
        // occlude the tile. Use the lining edges from the plan.
        if(N.y>.8&&y<.05){
          float dx=max(0.,abs(p.x-${passage.x.toFixed(4)})-${(.5*passage.thickness+.03).toFixed(4)});
          float dz=max(0.,min(p.z-${(passage.start+passage.lining).toFixed(4)},${(passage.end-passage.lining).toFixed(4)}-p.z));
          ao*=1.-.34*exp(-length(vec2(dx,dz))*13.);
          float east=max(0.,.44-min(abs(p.z-15.24),abs(p.z-16.76)));
          ao*=1.-.31*exp(-length(vec2(p.x-4.43,east))*14.);
        }
        if(p.x>2.1){
          ao*=1.-.839*(1.-smoothstep(.387,.964,z))*smoothstep(2.1,2.36,p.x);
          float fall=abs(p.z-${toeLight.toFixed(4)});
          float run=1.-smoothstep(.707,1.048,abs(x));
          float pool=.9*exp(-fall*6.41)+1.27*exp(-fall*28.);
          glow+=vec3(.756,.339,.128)*pool*run*(.98+.18*dust);
          glow+=vec3(.29,.182,.107)*bell(vec2((x-1.02)*1.7,(z-1.6)*1.174));
        }else{
          // Keep the cast shadow on the floor. The wall has its own
          // tight occlusion at the gasket and below the brass frame.
          vec2 q=vec2(p.x-.214,p.z-16.697);
          if(N.y>.8&&y<.05){
            float footprint=length(vec2(max(q.x-.256,0.),q.y*1.26));
            ao*=1.-.38*(1.-smoothstep(.13,.465,footprint));
            ao*=1.-.47*bell(vec2((q.x-.217)*4.04,q.y*6.9));
            ao*=1.-.21*exp(-max(0.,q.x)*13.);
            ao*=1.-.28*exp(-max(0.,p.z-14.734)*19.);
            ao*=1.-.43*exp(-length(vec2(max(p.x-1.05,0.),p.z-15.669))*99.);
            key+=vec3(.11,.073,.036)*bell(vec2((p.x-.92)*1.9,(p.z-15.17)*2.32));
          }else if(p.x<.218){
            float fix=rect(vec2(q.y,y-.298),vec2(.116,.078))-.047;
            float plate=rect(vec2(q.y,y-1.034),vec2(.114,.076));
            ao*=1.-.45*exp(-max(0.,fix)*27.);
            ao*=1.-.45*exp(-max(0.,plate)*102.);
            ao*=1.-.22*exp(-max(0.,y-.013)*16.);
            float dialZ=p.z-${valveZ.toFixed(4)},wand=p.z-${wandZ.toFixed(4)};
            float dial=max(0.,length(vec2(dialZ,y-1.154))-.084);
            ao*=1.-.57*exp(-dial*57.);
            ao*=1.-.32*bell(vec2((dialZ-.004)*18.,(y-1.078)*13.));
            ao*=1.-.4*bell(vec2((wand-.036)*29.,(y-1.18)*29.));
            ao*=1.-.23*bell(vec2((wand-.014)*29.,(y-1.226)*6.));
            float hang=length(vec2((wand-.082)*.92,min(y-.56,0.)));
            ao*=1.-.16*exp(-abs(hang-.093)*35.)*(1.-smoothstep(.73,1.12,y));
          }
          float rise=abs(y-2.548);
          key+=vec3(.87,.494,.197)*(2.12*exp(-rise*29.)+.61*exp(-rise*4.7));
          glow+=vec3(.52,.244,.084)*exp(-rise*67.);
          key+=vec3(.184,.125,.076)*bell(vec2((p.z-15.17)*1.65,(y-1.9)*1.04));
          if(id==3.||id==4.){
            float inset=rect(vec2(p.x-.6575,y-1.307),vec2(.3265,.183));
            float lit=exp(-max(0.,1.49-y)*9.);
            float periodic=abs(mod(p.x-.492+.0695,.139)-.0695);
            float bottle=length(vec2(periodic*1.26,p.z-14.679));
            float centre=1.-smoothstep(.158,.192,abs(p.x-.631));
            if(id==3.||p.z<14.732){
              key+=vec3(1.18,.61,.247)*(.28+lit+.64*lit*lit);
              ao*=1.-.51*exp(-abs(inset)*29.);
              ao*=1.-.52*centre*bell(vec2(periodic*27.,(y-1.178)*10.));
              if(N.y>.8)ao*=1.-.83*centre*(1.-smoothstep(.027,.067,bottle));
            }else{
              ao*=1.-.21*exp(-abs(inset)*35.);
              key+=vec3(.3,.193,.112)*exp(-abs(inset)*9.)*lit;
            }
          }
        }
      }else if(k==4.||k==5.){
        c=timber(k==5.?vec2(y,p.z+p.x*.42):vec2(p.x,y+p.z*.174),id);
        ao*=.94+.16*N.y;
        if(k==4.&&p.z>17.2&&y<1.3){
          float edge=rect(vec2(x+.102,p.z-17.297),vec2(.207,.054))-.013;
          ao*=1.-.64*max(0.,N.y)*exp(-max(0.,edge)*79.);
        }
        if(k==5.){
          float lamplight=bell(vec2((z-.16)*2.72,(y-1.572)*1.66));
          key+=vec3(.389,.231,.109)*lamplight;
          ao*=.95-.34*exp(-y*12.)-.215*exp(-abs(y-.848)*14.)*exp(-abs(z-.276)*3.5);
        }
        if(k==5.)ao*=1.-.38*exp(-abs(p.z-16.75)*33.)*bell(vec2(0.,(y-1.06)*4.9));
        spec=.032;
      }else if(k==19.){
        c=vec3(0.);
        glow=darkBronze(N,R,eye,id);
      }else if(k==18.){
        float rough,h;
        float dz=p.z-${drawerFront.toFixed(4)};
        c=goldenOak(vec3(x,y,dz),N,id,rough,h);
        // Resolve pitch on the uncut face so the two slopes fade together.
        float face=x-eye.x*dz/max(.06,eye.z);
        float detail=1.-smoothstep(.237,.555,fwidth(face)*${(flutes/drawerWidth).toFixed(4)});
        float front=id<1.5?smoothstep(.01,.34,N.z):0.;
        float groove=mix(.31,tag.z/.00265,detail)*front;
        vec3 grainN=normalize(N+vec3(h*N.z,0.,-h*N.x));
        vec3 normal=normalize(mix(grainN,vec3(0.,0.,1.),front*(1.-detail)));
        float light=.97-.276*normal.x+.14*normal.y;
        if(id<1.5)light*=mix(1.,.60+.52*normal.z*normal.z,detail*front);
        key=vec3(.368,.316,.338)*light;
        key+=vec3(.135,.106,.068)*bell(vec2(x*1.36,(y-.778)*2.71));
        ao*=1.-mix(.511,.66,detail)*groove;
        float reveal=abs(y-${drawerCentre.toFixed(4)});
        float apron=${(rim-.157).toFixed(4)}-y;
        ao*=1.-.52*exp(-apron*42.)-.334*exp(-reveal*128.);
        ao*=1.-.33*exp(-abs(abs(x)-.99)*35.)-.22*exp(-abs(x)*127.);
        if(id<1.5){
          ao*=1.-.30*exp(-apron*8.5);                                               // the slab stands 2 cm proud and shades them
          key+=vec3(.300,.170,.072)*exp(-max(0.,.62-apron)*7.5)*(.55+.45*normal.z);   // the strip of light under the cabinet, back off the floor
          float lip=min(min(abs(x),reveal),apron);
          ao*=1.-.962*smoothstep(.06,.895,abs(N.y)+abs(N.x)*(1.-front))
            *(1.-smoothstep(.009,.022,lip))*(1.-.19*smoothstep(-.007,0.,dz));
        }
        float sheen=.024+.111*pow(1.-sat(dot(normal,eye)),4.);
        glow=wetRoomLight(reflect(-eye,normal),rough)*sheen*ao;
        // a satin line down the shoulder of each reed, from the shower's bright cove on the left
        if(id<1.5)glow+=vec3(.115,.088,.058)*front*detail*pow(sat(dot(normalize(vec3(normal.x,0.,normal.z)),normalize(vec3(-.42,0.,.9)))),26.)*ao*(.72+.28*f(vec2(x*31.,y*1.3)).r);
      }else if(k==7.&&id>=6.){
        c=vec3(0.);
        glow=brass(N,R,eye,uv,id,dust);
      }else if(k==6.||k==7.){
        vec3 alloy=k==7.?vec3(.101,.059,.029):vec3(.045,.036,.031);
        float f0=pow(1.-sat(dot(N,eye)),4.);
        float edge=exp(-abs(abs(R.x)-.811)*25.)+.52*exp(-abs(R.z-.13)*8.);
        float sheen=.41+.38*R.y+edge*2.82+.101*dust;
        c=alloy*sheen;glow+=alloy*(.166+1.51*f0+edge*.574);
        spec=.196;
      }else if(k==8.){glow=vec3(5.72,3.75,1.76);}
      else if(k==9.){
        // Use the house's 24-thread twill at 1.6 mm pitch. The woven
        // selvedge follows the cloth coordinates around each fold.
        vec2 cloth=tag.zw;
        vec3 yarns=texture2D(yarn,cloth/.0384).rgb;
        float fleck=f(cloth*8.19+vec2(id,.34)).g-.5;
        float grain=.29*(yarns.r-.57)+.157*(yarns.g-.5)+.31*fleck;
        float hem,along;
        if(id<3.5){
          hem=.2345-.0015*id-abs(cloth.x);along=cloth.y;
          float mid=y-(${foldBase}+${foldHeight}*(id+.5));
          float gap=${foldHeight*.5}-abs(mid);
          ao=.94+.2*N.y-.4*exp(-max(0.,gap)*135.);
          ao-=.27*exp(-max(0.,y-${foldBase})*82.);
          // Keep the compressed edges darker than the rolled front.
          float fold=mid+.0018*sin(32.*(p.z-17.297)+id);
          ao-=abs(N.x)*(.26*exp(-abs(fold)*132.)+.32*line(fold,.00127));
        }else{
          hem=min(${firstDrop}+cloth.y,${(secondDrop+clothArc).toFixed(6)}-cloth.y);along=cloth.x;
          float fall=smoothstep(.04,.47,abs(cloth.y));
          float depth=(p.z-17.321+.008*fall*fall);
          ao=.984+.107*N.y-.202*fall*smoothstep(-.006,.004,depth);
          ao*=1.-.24*(1.-abs(id-5.));
          ao*=1.-.2*line(abs(cloth.x)-.128,.001);
          key*=.978+.237*N.x;
        }
        float scale=id<3.5?.5:1.;
        float band=hem-.046*scale;
        float trim=line(band,.008*scale)+.84*line(band-.015*scale,.002*scale);
        float seam=line(hem-.009,.00089);
        float thread=(1.-smoothstep(.0014,.0038,fwidth(along)))*cos(1256.637*along);
        float glint=pow(1.-sat(dot(eye,N)),3.);
        c=vec3(.91,.817,.695)*(.994+grain-.154*trim-seam*(.24+.111*thread));
        glow=c*vec3(.057,.044,.026)*glint*ao;
      }else if(k==10.){
        float r=length(vec2(x,p.z-${vesselZ})),h=y-${rim};
        if(id==1.){
          float edge=smoothstep(.039,.0429,r);
          c=vec3(.062,.044,.024);
          glow=wetRoomLight(R,.059)*(.26+.31*edge);
        }else{
          vec2 q=vec2(atan(x,p.z-${vesselZ}+.00001)*.048,h);
          vec4 sand=f(q*vec2(1.82,2.14)+.13);
          float chip=smoothstep(.802,.934,sand.a+.18*(sand.g-.5));
          float grit=f(q*4.2).a-.5;
          float ring=sin(h*1940.+sand.r*1.49)*(1.-smoothstep(.00041,.00136,fwidth(h)));
          c=vec3(.669,.532,.368)*(.97+grit*.27+ring*.035+dust*.183-.67*chip);
          float outer=smoothstep(.036,.046,r);
          float inner=(1.-outer)*smoothstep(.055,.069,h);
          ao*=1.-.61*inner*(1.-smoothstep(.077,.094,h));
          ao*=.57+.4*smoothstep(0.,.035,h);
          key*=1.-.21*N.x+.18*N.y;
          float graze=1.-sat(dot(N,eye));
          glow=wetRoomLight(R,.39+chip*.31+grit*.17)*(.053+.22*pow(graze,4.))*ao;
        }
      }else if(k==11.){
        float u=tag.z,v=abs(tag.w);
        float vein=line(v,.031)*(1.-.81*u);
        float twig=abs(fract(u*6.7-v*.64)-.5);
        float branch=line(twig,.025)*(1.-v)*(1.-smoothstep(.014,.081,fwidth(u)));
        float facing=abs(dot(N,eye));
        c=mix(vec3(.216,.011,.004),vec3(.458,.059,.012),fract(id*.613+.154));
        c*=.88+.3*u+.21*tag.w+.17*dust+.35*(1.-facing);
        c+=vec3(.244,.121,.017)*(vein+.33*branch);
      }else if(k==12.)c=vec3(.09,.043,.014);
      else if(k==13.)c=id==1.?vec3(.24,.209,.178):id==2.?vec3(.117,.081,.062):vec3(.012,.008,.006);
      else if(k==14.){
        float gloss=.033+.11*pow(1.-sat(dot(N,eye)),4.);
        c=vec3(.95,.931,.902);
        float clear=smoothstep(.159,.425,y);
        key=vec3(.695,.536,.412)*(.52+.28*clear+.43*N.y+.19*N.x-.085*N.z);
        ao*=1.-.53*exp(-max(0.,p.x-.214)*19.);
        ao*=1.-.42*exp(-abs(y-.418)*145.);
        glow=wetRoomLight(R,.077)*gloss*2.85*ao;
      }else if(k==16.){
        float edge=1.-sat(dot(eye,N));
        float column=smoothstep(1.124,1.152,y)*(1.-smoothstep(1.233,1.284,y));
        c=vec3(.044,.015,.0028)*(.36+.12*id+.77*column);
        key=vec3(.835,.567,.239)*(.29+edge*2.24+.59*N.y);
        glow=wetRoomLight(R,.042)*(.048+.22*pow(edge,4.));
      }else if(k==17.){
        c=vec3(0.);
        glow=jets(p.xz-vec2(1.09,15.15),R,dust);
      }
      glow+=spec*vec3(1.,.823,.547)*(.45*pow(sat(R.y),9.)+pow(sat(dot(R,normalize(vec3(.417,.7,-.5)))),28.));
      gl_FragColor=surveySurface(c*key*max(.076,ao)+glow,delta);
    }`;
  // The reflection is a window into the opposite wall, clipped to the bronze rim.
  function reflection(root,face,surface,compact){
    const [x,z,y,w,h]=mirror;
    const rt=new T.WebGLRenderTarget(compact?448:896,compact?144:288,{type:T.HalfFloatType,samples:compact?0:2});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera();
    scene.position.copy(root.position);scene.background=new T.Color(.256,.146,.074);
    for(const mesh of root.children)scene.add(mesh.clone());
    const mat=new T.ShaderMaterial({uniforms:{...surface.uniforms,image:{value:rt.texture}},
      vertexShader,fragmentShader:base+`
      uniform sampler2D image;
      void main(){
        if(p.y>cut)discard;
        // The glass has a ground bevel 14 mm wide: it bends what it shows inward and one side of it catches the lamp.
        vec2 at=p.xy-vec2(${x},${y}),half_=vec2(${(w/2-mirror[5]).toFixed(4)},${(h/2-mirror[5]).toFixed(4)});
        vec2 a=abs(at)-half_;
        float d=length(max(a,0.))+min(max(a.x,a.y),0.)-${mirror[5]};
        vec2 out_=length(max(a,0.))>0.?normalize(max(a,0.)):(a.x>a.y?vec2(1.,0.):vec2(0.,1.));out_*=sign(at+1e-5);
        float px=max(fwidth(d),1e-5),slant=smoothstep(-.0215-px,-.0215+px,d);
        vec2 uv=vec2(.5)+vec2((${x}-p.x)/${w},(p.y-${y})/${h})-vec2(-1.,1.)*out_*slant*vec2(.055/${w},.055/${h})*1.5;
        vec3 c=texture2D(image,uv).rgb*vec3(.421,.447,.461)+vec3(.004,.004,.003);
        c*=1.+.16*slant*dot(out_,vec2(-.35,.9));
        c+=vec3(.105,.095,.080)*(1.-smoothstep(px*.5,px*1.5,abs(d+.0215)));
        gl_FragColor=surveySurface(c,front());
      }`});
    root.add(face.mesh(mat,'C5 | Reflected lake and towels'));
    const clip=new T.Frustum(),vp=new T.Matrix4(),eye=V(),last=V(-10,0,0);
    let lastPhase,lastCut;
    const bounds=new T.Box3(V(x-w/2-30,y-h/2,z-24-.002),V(x+w/2-30,y+h/2,z-24+.002));
    return (ctx,s)=>{
      if(!root.visible||surface.uniforms.phase.value<.25||!(s>480&&s<670||s>1140&&s<1370))return;
      ctx.camera.updateMatrixWorld();
      clip.setFromProjectionMatrix(vp.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse));
      if(!clip.intersectsBox(bounds))return;
      eye.copy(ctx.camera.position);eye.x+=30;eye.z+=24;
      const d=eye.z-z;
      const phase=surface.uniforms.phase.value,cut=surface.uniforms.cut.value;
      if(d<.04||(eye.distanceToSquared(last)<1e-8&&phase===lastPhase&&cut===lastCut))return;
      camera.position.set(eye.x-30,eye.y,z-d-24);camera.rotation.y=PI;camera.updateMatrixWorld();
      camera.projectionMatrix.makePerspective(eye.x-x-w/2,eye.x-x+w/2,y+h/2-eye.y,y-h/2-eye.y,d,30);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const r=ctx.renderer,t=r.getRenderTarget();
      try{
        r.setRenderTarget(rt);r.clear();r.render(scene,camera);
        last.copy(eye);lastPhase=phase;lastCut=cut;
      }
      finally{r.setRenderTarget(t);}
    };
  }
  // An off-axis window into this room, seen from below the polished floor.
  // Clip just above the threshold so the floor never reads its own image.
  function floorReflection(root,surface,compact){
    const rt=new T.WebGLRenderTarget(compact?320:640,compact?208:416,{
      type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
    });
    const scene=new T.Scene(),camera=new T.PerspectiveCamera();
    scene.position.copy(root.position);scene.background=new T.Color(.31,.243,.187);
    for(const mesh of root.children)scene.add(mesh.clone());
    camera.rotation.x=PI/2;
    const clip=new T.Frustum(),vp=new T.Matrix4(),last=V(-10,0,0);
    const bounds=new T.Box3(V(.14-30,.004,14.52-24),V(4.7-30,.017,17.48-24));
    const {floorImage,phase,cut}=surface.uniforms;
    let lastPhase,lastCut;
    return (ctx,s)=>{
      if(!root.visible||phase.value<.58||!(s>480&&s<670||s>1140&&s<1370))return;
      const eye=ctx.camera.position;
      if(eye.y<.08||(eye.distanceToSquared(last)<1e-8&&phase.value===lastPhase&&cut.value===lastCut))return;
      ctx.camera.updateMatrixWorld();
      clip.setFromProjectionMatrix(vp.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse));
      if(!clip.intersectsBox(bounds))return;
      camera.position.set(eye.x,.026-eye.y,eye.z);camera.updateMatrixWorld();
      const x=eye.x+30,z=eye.z+24;
      camera.projectionMatrix.makePerspective(.14-x,4.7-x,17.48-z,14.52-z,.018-camera.position.y,30);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const r=ctx.renderer,old=r.getRenderTarget();
      floorImage.value=null;
      try{
        r.setRenderTarget(rt);r.clear();r.render(scene,camera);
        last.copy(eye);lastPhase=phase.value;lastCut=cut.value;
      }finally{
        r.setRenderTarget(old);floorImage.value=rt.texture;
      }
    };
  }
  function create(RU,compact,stock){
    const root=new T.Group(),g=new Batch(),face=new Batch(),screen=new Batch(),wetRoom=new Batch();
    root.name='C5 | Warm travertine';root.position.set(-30,0,-24);
    shell(g);wash(g,face);cutting(g);drapes(g,compact);wet(wetRoom,screen);
    const uniforms={cut:RU.uCutY,phase:{value:0},field:stock.field,yarn:stock.yarn,
      floorImage:{value:null},mural:{value:paintBamboo(compact)}};
    const surface=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
    root.add(g.mesh(surface,'C5 | Dry side'));
    const mirrorPass=reflection(root,face,surface,compact);
    root.add(wetRoom.mesh(surface,'C5 | Shower and WC'));
    const panel=screen.mesh(new T.ShaderMaterial({uniforms,vertexShader,transparent:true,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      fragmentShader:base+`
        void main(){
          if(p.y>cut)discard;
          vec3 eye=normalize(cameraPosition+vec3(30.,0.,24.)-p);
          vec3 N=normalize(n),R=reflect(-eye,N);
          float grazing=pow(1.-clamp(dot(N,eye),0.,1.),5.);
          // The 10 mm polished end shows the thickness of the pane. Use
          // the opposite wall and its cornice for a soft angular reflection.
          float end=smoothstep(.14,.91,1.-abs(N.z));
          float band=1.-smoothstep(.009,.032,abs(R.y-.47));
          float high=1.-smoothstep(.013,.036,abs(R.x-.673));
          vec3 room=vec3(.195,.163,.131)+vec3(.418,.301,.181)*band+vec3(.078)*high;
          vec3 tint=mix(room,vec3(.029,.038,.031),end);
          float opacity=mix(.046+.39*grazing,.85,end);
          gl_FragColor=vec4(tint,opacity*(1.-smoothstep(-.45,.3,front())));
        }`}), 'C5 | Shower screen');
    panel.renderOrder=4;panel.userData.noPrepass=true;root.add(panel);
    const floorPass=floorReflection(root,surface,compact);
    return {root,reflect(ctx,s){mirrorPass(ctx,s);floorPass(ctx,s);},update(s,value){
      root.visible=s>389&&s<746||s>1100&&s<1418;
      uniforms.phase.value=value;
    }};
  }
  host.SerraSharedBath={create};
})(globalThis);
