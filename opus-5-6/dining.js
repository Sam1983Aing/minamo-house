// D2. The dining end of the same north-facing kitchen. All dimensions are metres.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {rod,turn,pebble}=host.SerraLiving.tools;
  const {cos,sin,abs,sqrt,pow,PI}=Math,tau=PI*2;
  const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);
  const plan=host.SerraDiningPlan;
  const SLAB=0,DRUM=1,WRAP=2,SEAT=3,LEG=4,BRONZE=5,
    WATER=7,CLAY=8,SHOOT=9,BLOSSOM=10,BUD=11,POLLEN=12,FRAME=13,LEAF=14,PEBBLE=15,PORCELAIN=16,WAX=17;

  // Sweeps with a welded normal across the parametric seam. Keep the local
  // coordinates on each vertex for the bark on the long stems.
  function sweep(cols,rows,point){
    const geo=new T.PlaneGeometry(1,1,cols,rows);
    const {position,normal,uv}=geo.attributes;
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const at=i*(cols+1)+j,[x,y,z,u=j/cols,v=i/rows]=point(j/cols,i);
      position.setXYZ(at,x,y,z);
      uv.setXY(at,u,v);
    }
    geo.computeVertexNormals();
    const v=new T.Vector3(),a=new T.Vector3();
    for(let i=0;i<=rows;i++){
      const k=i*(cols+1);
      v.fromBufferAttribute(normal,k).add(a.fromBufferAttribute(normal,k+cols)).normalize();
      for(const j of [k,k+cols])normal.setXYZ(j,v.x,v.y,v.z);
    }
    return geo;
  }
  // Sweep the same cross section along both tangents and semicircles.
  // The UV distance never shortcuts across an end. One fan closes each face.
  function racetrack(g,kind,seed,x,z,L,R,profile,n){
    const outline=[];
    for(const sign of [1,-1])for(let i=0;i<n+(L>0?1:0);i++){
      const a=i*PI/n,u=sign*sin(a),v=-sign*cos(a);
      const s=(sign>0?0:PI*R+2*L)+a*R;
      outline.push([sign*L,u,v,s]);
    }
    const count=outline.length;
    outline.push([...outline[0].slice(0,3),tau*R+4*L]);
    const start=g.p.length/3;
    for(let i=0;i<profile.length;i++){
      const [dr,y,angle]=profile[i],N=cos(angle),Y=sin(angle),base=g.p.length/3;
      for(const [dx,u,v,s] of outline)
        g.point(x+dx+(R+dr)*u,y,z+(R+dr)*v,N*u,Y,N*v,kind,seed,s,y);
      if(i)for(let j=0;j<count;j++){
        const b=base+j,a=b-count-1;
        g.i.push(a,b,a+1,a+1,b,b+1);
      }
    }
    const end=g.p.length/3,upper=end-count-1;
    g.point(x,profile[0][1],z,0,-1,0,kind,seed);
    g.point(x,profile.at(-1)[1],z,0,1,0,kind,seed);
    for(let j=0;j<count;j++)g.i.push(end,start+j,start+j+1,end+1,upper+j+1,upper+j);
  }

  function table(g,compact){
    const {table:[x,z,w,d],drums,top,thickness,floor,drum}=plan;
    const base=top-thickness,n=compact?26:54,half=PI/2;
    // A narrow upright face, then a broad cut back underneath the top.
    racetrack(g,SLAB,0,x,z,(w-d)*.5,d*.5,[
      [-.041,base,-half],[-.034,base,-half],[-.03,base+.001,-1.17],
      [-.003,base+.015,-1.035],[-.0006,base+.018,-.51],[0,base+.020,0],
      [0,top-.004,0],[-.00055,top-.002,.524],[-.002,top-.00055,1.047],
      [-.004,top,half],[-.009,top,half]
    ],n);
    const {radius:r,halfFlat:l,shoe}=drum;
    for(const [i,cx] of drums.entries()){
      const h=floor+shoe;
      // Brass is set just behind the veneer with a 1.5 mm shadow reveal.
      racetrack(g,BRONZE,1,cx,z,l,r,[
        [-.009,floor,-half],[-.005,floor,-half],[-.003,floor+.002,-.45],
        [-.003,floor+.003,0],[-.003,h-.002,0],[-.004,h-.001,1.01],
        [-.006,h,half],[-.01,h,half]
      ],n);
      racetrack(g,DRUM,i,cx,z,l,r,[
        [-.012,h,-half],[-.006,h,-half],[-.003,h+.0015,-.97],
        [-.001,h+.0025,-.52],[0,h+.005,0],[0,base-.011,0],
        [-.001,base-.008,.51],[-.004,base-.006,half],[-.012,base-.006,half]
      ],n);
      racetrack(g,LEG,.4,cx,z,l,r-.015,[
        [-.002,base-.006,-half],[0,base-.006,0],[0,base,0],[-.002,base,half]
      ],compact?14:28);
    }
  }

  // Build one chair in local metres. The loop goes clockwise around
  // each cross-section when viewed from above. The final column repeats
  // the first normal at the texture seam without welding its UVs.
  function cover(g,kind,rows,seam,tile,offset,cap,centreIndex=0){
    const count=rows[0].length,start=g.p.length/3;
    const arc=[0],edge=rows[seam],depth=rows.map(()=>[]);
    for(let j=0;j<count;j++){
      arc[j+1]=arc[j]+edge[j].distanceTo(edge[(j+1)%count]);
      depth[seam][j]=0;
      for(const s of [-1,1])for(let i=seam+s;rows[i];i+=s)
        depth[i][j]=depth[i-s][j]+s*rows[i-s][j].distanceTo(rows[i][j]);
    }
    const repeat=tile?tile*Math.round(arc[count]/tile)/arc[count]:1;
    const vertex=(i,j)=>start+i*(count+1)+j;
    for(const [i,row] of rows.entries()){
      for(let j=0;j<=count;j++){
        const k=j%count,q=row[k],next=row[(k+1)%count],prev=row[(k+count-1)%count];
        const across=next.clone().sub(q).normalize().add(q.clone().sub(prev).normalize());
        let N;
        if(!i||i===rows.length-1)N=V(0,i?1:-1,0);
        else{
          const path=q.clone().sub(rows[i-1][k]).normalize().add(rows[i+1][k].clone().sub(q).normalize());
          N=across.cross(path).normalize();
        }
        const d=depth[i][k];
        // A narrow vertical join at each shoulder, in unwrapped metres.
        const seamU=kind===WRAP?Math.abs(arc[j]-arc[centreIndex])-.233:d;
        g.point(q.x,q.y,q.z,N.x,N.y,N.z,kind,seamU,arc[j]*repeat+offset,d);
        if(i&&j){
          const a=vertex(i-1,j-1),b=vertex(i,j-1);
          g.i.push(a,a+1,b,b,a+1,b+1);
        }
      }
    }
    for(const top of [false,true]){
      const i=top?rows.length-1:0,at=k=>vertex(i,k);
      const face=(a,b,c)=>g.i.push(a,top?b:c,top?c:b);
      cap(i,at,face,top);
    }
  }
  // The inner and outer skins meet on a rounded cap at either end of
  // the horseshoe. Preserve an actual seat recess and the side thickness.
  function shell(g,compact){
    const {wall,arm,base}=plan.chair;
    const stations=compact?24:40,sides=compact?6:10,steps=compact?3:5;
    const path=[];
    for(let i=steps;i>0;i--)path.push(-PI*.5-arm*i/steps);
    for(let i=0;i<=stations;i++)path.push(PI*(i/stations-.5));
    for(let i=1;i<=steps;i++)path.push(PI*.5+arm*i/steps);
    const last=path.length-1;
    const profile=[
      [.36,0],[.55,.002],[.77,.011],[.922,.032],[.984,.061],
      [1,.134],[1.028,.347],[1.038,.617],[1.005,.84],[.964,.905],
      [.891,.945],[.81,.963],[.73,.966],[.705,.971],[.647,.981],
      [.491,.993],[.233,.999],[.106,1]
    ].filter((_,i)=>!compact||![1,4,6,8,10,12,15].includes(i));
    const seam=profile.findIndex(([r,f])=>f===.971);
    const rows=profile.map(([r,f])=>{
      const row=[];
      const emit=(t,side,turn=0)=>{
        const [x,z,u,v]=plan.bow(t);
        const wing=Math.max(0,abs(t)-PI*.5)/arm;
        const start=base+.012*wing*wing+.009*turn*r;
        const crest=plan.crest(t)-.031*turn*r;
        const height=start+(crest-start)*f;
        const lean=.043*f*f*(1.-.82*u*u);
        const width=wall*r*side;
        row.push(V(x+.009*u*f+width*u,height,z+lean+width*v-wall*r*turn));
      };
      for(const t of path)emit(t,1);
      for(let j=1;j<sides;j++)emit(path[last],cos(PI*j/sides),sin(PI*j/sides));
      for(let i=last;i>=0;i--)emit(path[i],-1);
      for(let j=1;j<sides;j++)emit(path[0],-cos(PI*j/sides),sin(PI*j/sides));
      return row;
    });
    // Roll the top over the centre of the pad. Tilt its final normals
    // along the fall of the arms after the two skins have been joined.
    const start=g.p.length/3;
    cover(g,WRAP,rows,seam,.1872,0,(i,at,face)=>{
      const length=rows[i].length;
      for(let j=0;j<last;j++){
        const mirror=2*last+sides-j;
        face(at(j),at(j+1),at(mirror));face(at(mirror),at(j+1),at(mirror-1));
      }
      for(const a of [last,2*last+sides])
        for(let j=1;j<sides;j++)face(at(a),at(a+j),at((a+j+1)%length));
    },last/2);
    const ring=rows.at(-1),m=ring.length;
    for(let j=0;j<=m;j++){
      const a=ring[(j+m-1)%m],b=ring[(j+1)%m];
      const dx=b.x-a.x,dz=b.z-a.z,q=(a.y-b.y)/Math.max(.000001,dx*dx+dz*dz);
      V(q*dx,1,q*dz).normalize().toArray(g.n,3*(start+(m+1)*(rows.length-1)+j));
    }
  }

  function seat(g,compact,under){
    // Remove redundant coplanar rings from the underside and seat plate.
    const count=compact?24:52,kind=under?FRAME:SEAT;
    const profile=under?[[.957,.377],[.994,.382],[1,.389],[1,.398],[.988,.404]]:
      [[.87,.404],[.939,.404],[.975,.411],[.995,.425],[1,.441],[.989,.452],
       [.968,.461],[.944,.467],[.925,.4675],[.902,.471],[.85,.475],[.626,.478],[.343,.477]].filter((_,i)=>!compact||![0,2,5,9].includes(i));
    const rows=profile.map(([r,h])=>{
      const ring=[];
      for(let j=0;j<count;j++){
        const a=tau*j/count,x=sin(a),z=cos(a),front=z<0;
        const e=front?3.51:2.65;
        const k=r*pow(pow(abs(x),e)+pow(abs(z),e),-1/e);
        ring.push(V(x*k*(under?.289:.231),h,z*k*(front?(under?.212:.256):(under?.259:.203))));
      }
      return ring;
    });
    cover(g,kind,rows,under?2:profile.findIndex(([,y])=>y===.467),under?0:.1872,0,(i,at,face,top)=>{
      const h=under?rows[i][0].y:top?plan.chair.pad:.404;
      const centre=g.p.length/3;
      g.point(0,h,0,0,top?1:-1,0,kind,top?.31:-.21);
      for(let j=0;j<count;j++)face(centre,at(j),at(j+1));
    });
  }

  // Horizontal cuts on the splayed legs keep all four glides flat
  // against the same finished tile. A short shoulder meets the underseat.
  function leg(g,u,v,compact){
    const n=compact?8:14,foot=plan.floor;
    const profile=compact?
      [[foot,.0115],[foot+.006,.0125],[foot+.007,.013],[.373,.025],[.377,.024]]:
      [[foot,.0115],[foot+.002,.0125],[foot+.006,.0125],
       [foot+.007,.013],[.022,.0136],[.353,.0244],[.373,.025],[.377,.024]];
    const x=y=>plan.legAxis(u,v,y)[0],z=y=>plan.legAxis(u,v,y)[1];
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[Y,R]=profile[i],start=g.p.length/3;
      for(const [h,w] of [profile[i-1],profile[i]])for(let j=0;j<=n;j++){
        const angle=tau*j/n,a=sin(angle),b=cos(angle);
        const normal=V(a,-((x(Y)-x(y))*a+(z(Y)-z(y))*b+R-r)/(Y-y),b).normalize();
        g.point(x(h)+w*a,h,z(h)+w*b,normal.x,normal.y,normal.z,LEG,Y<=foot+.007?0:1,j/n,h);
        if(j&&h===Y){
          const k=start+j;
          g.i.push(k-1,k,k+n,k+n,k,k+n+1);
        }
      }
    }
    for(const s of [-1,1]){
      const [h,r]=s<0?profile[0]:profile.at(-1),at=g.p.length/3;
      g.point(x(h),h,z(h),0,s,0,LEG,s<0?0:1);
      for(let j=0;j<n;j++){
        const angle=tau*j/n,a=at+j+1,b=at+(j+1)%n+1;
        g.point(x(h)+r*sin(angle),h,z(h)+r*cos(angle),0,s,0,LEG,s<0?0:1);
        g.i.push(at,s<0?b:a,s<0?a:b);
      }
    }
  }
  function chairs(g,compact){
    const pattern=new Batch();
    seat(pattern,compact,true);seat(pattern,compact,false);
    shell(pattern,compact);
    for(const u of [-1,1])for(const v of [-1,1])leg(pattern,u,v,compact);
    // Reuse the pattern and its normals. The per-chair offset shifts
    // the nap without changing the size of the looped yarn.
    for(const [i,[x,z,yaw]] of plan.seats.entries()){
      const start=g.p.length;
      for(let k=0;k<pattern.p.length;k++){
        g.p.push(pattern.p[k]);g.n.push(pattern.n[k]);
      }
      for(let k=0;k<pattern.a.length;k+=4){
        const kind=pattern.a[k],id=pattern.a[k+1],u=pattern.a[k+2],v=pattern.a[k+3];
        g.a.push(kind,id,u+(kind===LEG?0:i*.0713),v);
      }
      for(const index of pattern.i)g.i.push(index+start/3);
      turn(g,start,x,0,z,yaw);
    }
  }

  // The foot, body and interior share a meridian. The last two rings
  // turn back into the well. No replicated vertices at a centre pole.
  function vessel(g,compact){
    const {bowl:{x,z,scale},top}=plan;
    const r=.317,f=.132,h=.192,start=g.p.length;
    const rings=compact?32:60,H=PI/2;
    const section=[
      [f-.011,0,-H],[f-.003,0,-H],[f-.0007,.001,-.81],[f,.003,.041],
      [f-.001,.01,.164],[f-.006,.039,.159],[f-.008,.046,.53],
      [f-.008,.048,0],[f-.007,.05,-1.22],[.153,.054,-1.378],[.189,.063,-1.273],
      [.222,.075,-1.15],[.251,.09,-1.01],[.275,.108,-.832],
      [.294,.128,-.652],[.307,.151,-.431],[.314,.171,-.248],
      [r-.0005,h-.008,-.135],[r,h-.003,0],[r-.001,h-.0007,.94],
      [r-.003,h,H],[r-.006,h,H],[r-.008,h-.001,2.45],[r-.009,h-.003,3.06],
      [.306,.171,2.953],[.3,.154,2.715],[.289,.135,2.524],
      [.272,.117,2.325],[.19,.08,H]
    ].filter((_,i)=>!compact||![4,6,8,10,13,15,17,21,23].includes(i)).map(([u,v,a])=>[u-r,v+top,a]);
    racetrack(g,CLAY,1,x,z,0,r,section,rings);
    // One still, dark surface held slightly below the gilded lip.
    const line=top+.132;
    g.disc(WATER,x,line-.002,z,.292,.004,up,1);
    for(const [u,v,w,s] of [[-.03,.03,.041,.81],[.023,-.026,.051,.95],
        [.055,.035,.035,1.28],[-.049,-.025,.028,.48],[-.084,.023,.023,1.02]]){
      pebble(g,PEBBLE,x+u,line-.004,z+v,w,.59*w,.8*w,s,compact?0:1);
    }
    for(let i=start;i<g.p.length;i+=3){
      g.p[i]=x+(g.p[i]-x)*scale;
      g.p[i+1]=top+(g.p[i+1]-top)*scale;
      g.p[i+2]=z+(g.p[i+2]-z)*scale;
    }
  }

  function stillLife(g,compact){
    vessel(g,compact);
    const {bowl:{x,z},stems,top}=plan;
    const {offset,radius:r,height:h}=plan.votives;
    for(const side of [-1,1]){
      const u=x+side*offset;
      const profile=[[0,0],[r*.71,0],[r*.74,.006],[r*.74,.01],[r*.88,.019],
        [r*.96,.035],[r,.054],[r,h-.003],[r-.002,h],[r-.005,h],[r-.007,h-.003],
        [r-.007,.052],[r-.013,.032],[0,.031]];
      const shell=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),compact?24:44);
      g.add(shell,PORCELAIN,1,u,top,z);
      g.disc(WAX,u,top+.052,z,r-.0069,.033,up,1);
      g.disc(WAX,u,top+.074,z,.0017,.012,up,0);
    }
    const growth=random(20414),furl=random(27104);
    // A single curled blade per petal or leaf. The centre vein bends
    // along the shoot, both sides of the blade curl about that vein.
    function blade(origin,aim,face,length,width,tint,petal){
      const kind=petal?BLOSSOM:LEAF,count=petal?(compact?5:9):(compact?4:7);
      const side=V().crossVectors(face,aim).normalize(),normal=V().crossVectors(aim,side).normalize();
      const curl=petal?.17+.29*furl():-.16-.261*furl(),fold=petal?.18:.254;
      const bent=(furl()-.5)*.283;
      const first=g.p.length/3;
      const vertex=(t,w)=>{
        const c=sin(PI*t),shape=petal?sqrt(Math.max(0,c))*(.63+.768*t):c*(1.07-.271*t);
        const edge=w*width*shape*(1+.092*w*cos(5.67*t));
        const y=length*curl*t*t+abs(edge)*fold;
        const pos=origin.clone().addScaledVector(aim,t*length).addScaledVector(side,edge+bent*length*t*t).addScaledVector(normal,y);
        const m=normal.clone().addScaledVector(aim,-2*curl*t).addScaledVector(side,-w*fold).normalize();
        g.point(pos.x,pos.y,pos.z,m.x,m.y,m.z,kind,tint,t,w);
      };
      vertex(0,0);
      for(let i=1;i<count;i++){
        const a=g.p.length/3;
        const t=petal?.5-.5*cos(PI*i/count):i/count;
        for(const w of [-1,0,1])vertex(t,w);
        for(let j=a;j<a+2;j++){
          if(i===1)g.i.push(first,j,j+1);
          else g.i.push(j-3,j,j+1,j-3,j+1,j-2);
        }
      }
      const tip=g.p.length/3;
      vertex(1,0);
      g.i.push(tip-3,tip,tip-2,tip-2,tip,tip-1);
    }
    function flower(stem,r){
      const face=V(.81*growth()-.21,.17+.41*growth(),.52+growth()*.59).normalize();
      const p=stem.clone().addScaledVector(face,r*1.04);
      rod(g,SHOOT,stem,p,.00119,.00094,.64,5);
      const u=V().crossVectors(face,V(0,0,1)).normalize(),v=V().crossVectors(face,u);
      const roll=growth()*tau;
      for(let i=0;i<5;i++){
        const a=roll+i*tau/5;
        const dir=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
        blade(p,dir,face,r*(.93+.14*growth()),.478*r,.769+.228*growth(),true);
      }
      const heart=p.clone().addScaledVector(face,r*.12);
      pebble(g,POLLEN,heart.x,heart.y,heart.z,.235*r,.235*r,.235*r,1,0);
      if(!compact)for(let j=0;j<6;j++){
        const a=roll+j*tau/6;
        const tip=p.clone().addScaledVector(face,.24*r).addScaledVector(u,.28*r*cos(a)).addScaledVector(v,.28*r*sin(a));
        // Set the anthers on stalks that actually meet the heart.
        rod(g,POLLEN,heart,tip,.00037,.00031,1.3,3);
        pebble(g,POLLEN,tip.x,tip.y,tip.z,.00138,.00178,.00138,1.51,0);
      }
    }
    // A fine side twig and a closed bud break the silhouette of the higher forks.
    function sprig(p,axis,s){
      const bend=p.clone().add(V(s*.039,.022,.014));
      const end=bend.clone().addScaledVector(axis,.038);
      rod(g,SHOOT,p,bend,.00113,.00094,.94,4);
      rod(g,SHOOT,bend,end,.00099,.00063,.84,4);
      pebble(g,BUD,end.x,end.y+.003,end.z,.0059,.0081,.0059,.93,0);
      const head=V(s*(.14+.68*furl()),.83,-.39).normalize();
      blade(bend,head,V(0,.5,1),.046,.013,.789,false);
      if(furl()>.55)flower(end,.016);
    }
    for(const [j,[points,base,first]] of stems.entries()){
      const knots=points.map(([u,v,w])=>V(x+u,top+v,z+w));
      const curve=new T.CatmullRomCurve3(knots);
      const stride=compact?3:5,count=(knots.length-1)*stride;
      // Sampling by knot interval puts a section at every real fork.
      // Carry the cross section without a twist around the branch at each knot.
      const centres=Array.from({length:count+1},(_,i)=>curve.getPoint(i/count));
      const axis=V(0,0,1);
      const sides=centres.map((_,i)=>{
        const tangent=curve.getTangent(i/count);
        const side=V().crossVectors(tangent,axis).normalize();
        axis.crossVectors(side,tangent);
        return [axis.clone(),side];
      });
      g.add(sweep(compact?6:9,count,(t,i)=>{
        const f=i/count,a=tau*t;
        const r=(base*(1-f)+.00121*f)*(.99+.063*cos(f*34)+.087*sin(3*a+1.51*f));
        const [u,v]=sides[i];
        const p=centres[i].clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
        return [p.x,p.y,p.z,f,t];
      }),SHOOT,.64+.353*growth(),0,0,0);
      // All offsets use the same random stream at both detail levels.
      for(let i=first;i<knots.length;i++){
        const p=knots[i],s=Math.sign(p.x-x),sign=(i+j)%2?1:-1;
        const axis=V(s*(.16+growth()),.62+.71*growth(),sign*(.23+growth())).normalize();
        const joint=p.clone().addScaledVector(axis,.014+.023*growth());
        rod(g,SHOOT,p,joint,.00168,.00103,.8,4);
        const flowering=j>=9||((i+j)%3===0&&j!==0);
        for(const side of [-1,1]){
          const dir=V((.14+.61*furl())*s+side*.41,.176+.63*growth(),.72*side+.51*(growth()-.5)).normalize();
          const face=V(growth()-.6,1,.43+sign*.45).normalize();
          const root=p.clone().lerp(joint,flowering?.1:.88);
          if(flowering)dir.set(.61*s+.48*side,.16,-.67+.33*side).normalize();
          blade(root,dir,face,(j>=9?.71:1)*(.039+.049*growth()),.012+.01*growth(),.67+.66*growth(),false);
        }
        if(j<9&&(i+j)%3===1)sprig(joint,axis,s);
        if(flowering){
          flower(joint,(j>=9?.029:.018)+growth()*.008);
        }else{
          pebble(g,BUD,joint.x,joint.y+.004,joint.z,.0068,.011,.0068,.48+.49*growth(),0);
        }
      }
    }
  }

  function create(RU,compact,stock){
    const root=new T.Group();root.position.set(-30,0,-24);root.name='D2 · Ash and bronze';
    const oak=new Batch(),seats=new Batch(),ume=new Batch();
    table(oak,compact);chairs(seats,compact);stillLife(ume,compact);
    const uniforms={cut:RU.uCutY,field:stock.field,boughs:stock.boughs,yarn:stock.yarn,knots:stock.knots,phase:{value:0}};
    const mat=host.SerraDiningFinish(uniforms,compact,stock,oak,seats,ume);
    for(const [mesh,name] of [[oak,'Ash and brass'],[seats,'Eight ivory wraps'],[ume,'Flowering branch, bowl and porcelain votives']])
      root.add(mesh.mesh(mat,'D2 | '+name));
    const loops=host.SerraPile.grow(root.children[1],{kinds:[WRAP,SEAT],look:'wool',low:compact,reach:[5.,9.]});
    if(loops)root.add(loops);
    return {root,update(s,phase,hidden){
      uniforms.phase.value=phase;
      root.visible=!hidden;
    }};
  }
  host.SerraDining={create};
})(globalThis);
