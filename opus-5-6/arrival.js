// One threshold for both renders. Units are metres from the centre of the sill.
// No image inputs. Components are batched by movement and surface family.
(function (host) {
  'use strict';
  const T=host.THREE;
  const {hinge,jamb,edge,head,benchMid,benchWidth}=host.SerraEntryPlan;
  const {PI,sin,cos}=Math;
  const UP=new T.Vector3(0,1,0), Z=new T.Vector3(0,0,1);
  function random(seed) {
    return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  }
  // Keep local coordinates on turned leaves. Stock describes the surface,
  // its board seed or plant tint and a pair of local texture coordinates.
  // Unit icosphere welded once. The small garden forms use world-space
  // shading, so no need to split vertices at a texture seam.
  const shells=[];
  function unitStone(level){
    const pos=new T.IcosahedronGeometry(1,level).attributes.position;
    const unique=new Map(),points=[],indices=[];
    for(let i=0;i<pos.count;i++){
      const p=[pos.getX(i),pos.getY(i),pos.getZ(i)];
      const key=p.map(c=>Math.round(c*1e6)).join('/');
      if(!unique.has(key)){unique.set(key,points.length);points.push(p)}
      indices.push(unique.get(key));
    }
    return {points,indices};
  }
  class Batch {
    oval(kind,x,y,z,w,h,d,id=0){
      const offset=this.p.length/3;
      // The larger the mound, the finer its outline.
      const r=Math.max(w,h,d),level=host.SerraWalk?.size?.compact?1:r>.26?4:r>.11?2:1;
      const {points,indices}=shells[level]||(shells[level]=unitStone(level));
      for(const [u,v,t] of points){
        const a=u/w,b=v/h,c=t/d,m=1/Math.sqrt(a*a+b*b+c*c);
        this.point(x+w*u,y+h*v,z+d*t,m*a,m*b,m*c,kind,id);
      }
      for(const i of indices)this.i.push(i+offset);
    }
    constructor(){
      this.p=[];this.n=[];this.a=[];this.i=[];
    }
    point(x,y,z,nx,ny,nz,kind,id=0,u=0,v=0) {
      this.p.push(x,y,z);this.n.push(nx,ny,nz);this.a.push(kind,id,u,v);
    }
    add(geo,kind,id,x,y,z) {
      const {position:p,normal:n,uv}=geo.attributes, index=geo.index&&geo.index.array, start=this.p.length/3, P=p.array, N=n.array, U=uv.array;
      for(let i=0,j=0;i<p.count;i++,j+=3){
        this.p.push(x+P[j],y+P[j+1],z+P[j+2]);this.n.push(N[j],N[j+1],N[j+2]);this.a.push(kind,id,U[i*2],U[i*2+1]);
      }
      for(let i=0,c=index?index.length:p.count;i<c;i++)this.i.push(start+(index?index[i]:i));
    }
    // The sewn edge of a rug: a narrow tape round the pile, so the last row of loops stands behind something.
    hem(kind,x,z,w,d,low,high,id=0,wide=.013){
      const y=(low+high)/2,h=high-low,r=Math.min(h*.45,wide*.48);
      for(const s of [-1,1]){
        this.box(kind,x,y,z+s*(d/2+wide*.32),w+wide*1.6,h,wide,r,id,3);
        this.box(kind,x+s*(w/2+wide*.32),y,z,wide,h,d+wide*.6,r,id,3);
      }
    }
    // A rounded box with all the supporting edges in the last few millimetres.
    box(kind,x,y,z,w,h,d,bevel=0,id=0,steps=1){
      const n=bevel?steps*2+1:1;
      const geo=new T.BoxGeometry(2,2,2,n,n,n);
      const {position:p,normal:m}=geo.attributes;
      const r=Math.min(w*.49,h*.49,d*.49,bevel);
      const dir=new T.Vector3(), core=new T.Vector3();
      const half=[w*.5,h*.5,d*.5];
      for(let i=0;i<p.count;i++){
        for(let j=0;j<3;j++){
          const v=p.array[i*3+j];
          core.setComponent(j,Math.sign(v)*(half[j]-r));
          dir.setComponent(j,Math.sign(v)*Math.max(0,(Math.abs(v)*n-1)/Math.max(1,n-1)));
        }
        if(r){
          dir.normalize();m.setXYZ(i,dir.x,dir.y,dir.z);
          core.addScaledVector(dir,r);
        }
        p.setXYZ(i,core.x,core.y,core.z);
      }
      this.add(geo,kind,id,x,y,z);
    }
    disc(kind,x,y,z,r,l,axis=UP,id=0,r2=r){
      const g=new T.CylinderGeometry(r,r2,l,32);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,axis));
      this.add(g,kind,id,x,y,z);
    }
    buffers(name){
      const Index=this.p.length/3>=65535?Uint32Array:Uint16Array;
      return {name,p:new Float32Array(this.p),n:new Float32Array(this.n),
        a:new Float32Array(this.a),i:new Index(this.i)};
    }
    mesh(material,name) {
      return makeMesh(this.buffers(name),material);
    }
  }
  function makeMesh({name,p,n,a,i},material){
    const g=new T.BufferGeometry();
    for(const [key,array,size] of [['position',p,3],['normal',n,3],['stock',a,4]]){
      g.setAttribute(key,new T.BufferAttribute(array,size));
    }
    g.setIndex(new T.BufferAttribute(i,1));
    // (the engine's own measuring asks for every number by a function call, and this house has tens of millions)
    let ax=1e9,ay=1e9,az=1e9,bx=-1e9,by=-1e9,bz=-1e9,far=0;
    for(let j=0;j<p.length;j+=3){const x=p[j],y=p[j+1],z=p[j+2];if(x<ax)ax=x;if(x>bx)bx=x;if(y<ay)ay=y;if(y>by)by=y;if(z<az)az=z;if(z>bz)bz=z}
    const mid=new T.Vector3((ax+bx)/2,(ay+by)/2,(az+bz)/2);
    for(let j=0;j<p.length;j+=3){const x=p[j]-mid.x,y=p[j+1]-mid.y,z=p[j+2]-mid.z,d=x*x+y*y+z*z;if(d>far)far=d}
    g.boundingSphere=new T.Sphere(mid,Math.sqrt(far));
    const mesh=new T.Mesh(g,material);mesh.name=name;
    return mesh;
  }
  // Typed arrays alone can cross the worker boundary. The two contexts
  // keep their own GPU buffers and share the result of one botanical build.
  const grow=()=>host.SerraGrove.grow(Batch,random);

  function facade(){
    const b=new Batch(), rng=random(72345);
    const stop=head+.048, lintel=head+.038;
    // Open-jointed, horizontal charred sugi over a recessed dark backing.
    for(const side of [-1,1]){
      b.box(0,side*(6.2+jamb+.03)/2,2.36,.216,6.2-jamb-.03,4.72,.032);          // (starts inside the jamb: the two faces lay in one plane and flickered)
      for(let row=0;row<9;row++){
        const y=(row+.5)*.52;
        const inner=edge+(row===8?.018:-.024);
        b.box(1,side*(6.2+inner)/2,y,.255+rng()*.003,6.2-inner,.510,.064,.006,10*rng());
      }
      b.box(2,side*(jamb+edge)/2,2.115,.135,edge-jamb,4.23,.66,.008);
      b.box(0,side*(hinge+.030),stop/2,-.018,.018,stop,.186,.003);
      b.box(0,side*(hinge+.004),stop/2,.078,.087,stop,.029,.003);
      b.box(2,side*6.185,2.336,.015,.053,4.672,.565,.005);
    }
    b.box(0,0,4.53,.237,2*edge+.206,.30,.062);
    b.box(2,0,(lintel+4.47)/2,.135,2*edge,4.47-lintel,.66,.009);
    b.box(0,0,head+.023,-.016,2*jamb+.01,.046,.138,.002);
    b.box(0,0,head+.011,.078,2*jamb+.01,.068,.03,.002);
    b.box(6,0,.011,-.009,2*jamb-.004,.021,.399,.003,91);
    b.box(2,0,.016,.183,2*jamb,.013,.021,.002);
    b.box(2,0,4.563,.311,2*edge-.005,.179,.231,.004);
    // Return the cladding down the garage wall, ending it in a narrow
    // metal cap. A freestanding garden screen turns the opposite corner.
    b.box(0,-5.771,1.96,3.196,.094,3.92,5.824);
    for(let row=0;row<8;row++)
      b.box(1,-5.705,(row+.5)*.49,3.196,.064,.481,5.819,.006,21+rng()*7);
    b.box(2,-5.736,3.967,3.196,.172,.109,5.861,.007);
    for(let k=0;k<18;k++)
      b.box(3,5.854,1.16,.341+k*.125,.16,2.32,.072,.005,k);
    b.box(2,5.854,2.341,1.405,.191,.052,2.246,.005);
    b.box(2,5.854,.083,1.405,.184,.122,2.246,.005);
    // A low end to the planter behind the pine, clear of the return walk.
    b.box(2,5.838,.383,4.066,.218,.766,3.07,.009);
    b.box(6,5.838,.809,4.066,.263,.084,3.112,.007,7);
    // The canopy has a folded edge, a negative reveal and flush cedar lining.
    b.box(2,0,4.887,1.039,12.88,.512,2.414,.012);
    b.box(2,0,5.148,1.048,12.918,.048,2.47,.005);
    b.box(0,0,4.625,1.045,12.81,.031,2.38);
    b.box(3,0,4.588,1.166,12.78,.054,2.026,.005);
    for(let j=-2;j<=2;j++){
      const x=j*2.04;
      b.disc(0,x,4.557,1.22,.076,.012);
      b.disc(4,x,4.550,1.22,.058,.006);
      b.disc(5,x,4.546,1.22,.036,.004);
    }
    // Single stone seat cantilevered over a shadow plinth.
    b.box(0,benchMid,.109,.641,benchWidth-.47,.218,.397,.008);
    b.box(6,benchMid,.383,.653,benchWidth,.391,.693,.009,8,2);
    return b;
  }

  function leaf(side){
    const b=new Batch();
    // Hinge at the interior arris so that both jambs clear the back corners.
    const height=head-.0245, mid=head-height/2;
    b.box(7,-side*hinge*.5,mid,.067,hinge-.014,height,.134,.009,side,4);
    b.box(0,-side*(hinge-.007),mid,.049,.014,height,.102,.002);
    // Ease the meeting stiles along their swing radius. At rest the soft
    // seals touch at the hinge plane. Even at the tightest point of the
    // swing the lacquer stays over 5 mm back on each side of the centreline.
    for(let j=0;j<b.p.length;j+=3){
      if(-side*b.p[j]<hinge-.028)continue;
      const z=b.p[j+2];
      const relief=b.a[4*(j/3)]===7 ? .0015*(z/.134)**2
        : hinge-Math.sqrt(hinge**2-z*z);
      b.p[j]+=side*relief;
    }
    const radius=.312,tube=.026,gap=.121;
    const cx=-side*hinge,cy=1.638;
    for(const face of [-1,1]){
      const cz=.067+face*.189;
      const arc=new T.TorusGeometry(radius,tube,24,112,PI-2*gap);
      arc.rotateZ((side>0?-1:1)*PI*.5+gap);
      b.add(arc,4,side,cx,cy,cz);
      for(const sign of [-1,1]){
        // Close the sawn ends with a dark endgrain of burnished bronze.
        const cap=new T.CircleGeometry(tube,32);
        cap.rotateY(side>0?-PI*.5:PI*.5);
        cap.rotateZ(sign*side*gap);
        b.add(cap,4,side,cx+side*radius*sin(gap),cy+sign*radius*cos(gap),cz);
        const x=cx+side*radius*sin(.41),y=cy+sign*radius*cos(.41);
        b.disc(4,x,y,.067+face*.129,.018,.113,Z,side);
        // Stepped escutcheons terminate the standoffs at the lacquer.
        b.disc(4,x,y,.067+face*.073,.038,.012,Z,side,.036);
        b.disc(4,x,y,.067+face*.082,.028,.009,Z,side,.024);
        b.disc(4,x,y,.067+face*.147,.022,.01,Z,side,.021);
      }
    }
    for(const y of [.29,1.45,2.69,3.828]){
      b.disc(4,0,y,0,.014,.169);
    }
    return b;
  }

  function court(){
    const b=new Batch();
    b.box(8,0,-.047,7.887,11.66,.104,15.394);
    b.box(9,0,-.021,1.048,3.18,.09,1.743,.007,23);
    for(let i=0;i<14;i++){
      b.box(9,.064*sin(i*1.38),-.016,2.466+1.036*i,2.792+.089*cos(i*.87),.091,.972,.006,17+i);
    }
    for(const [x,z] of [[-1.89,2.8],[1.98,7.34],[-1.73,11.14],[1.88,14.85]]){
      b.box(2,x,.004,z,.14,.032,.14,.005);
      b.disc(4,x,.022,z,.064,.009); b.disc(5,x,.028,z,.034,.005);
    }
    return b;
  }

  function plant(beds,material){
    const group=new T.Group();
    group.name='East pine, west birches and moss islands';
    for(const data of beds)group.add(makeMesh(data,material));
    return group;
  }

  function create(renderer,drawing=false,beds,plate){
    const root=new T.Group();root.name='Sill | oxblood and sugi';root.position.set(-15,0,2);
    const surface=host.SerraSurfaces(drawing,random,plate);
    const walls=facade().mesh(surface.wall,'Sugi, soffit and hewn bench');
    const ground=court().mesh(surface.court,'Gravel court');
    const leaves=[-1,1].map(side=>{
      const m=leaf(side).mesh(surface.door,side<0?'West door':'East door');
      m.position.set(side*hinge,0,-.081);return m;
    });
    root.add(walls,ground,...leaves);
    const leafMat=surface.botanics(host.SerraGrove.foliage);
    const planting=plate?.grove||plant(beds||grow(),leafMat);
    planting.position.set(0,0,0);
    root.add(planting);
    for(const m of planting.children)m.material=leafMat;
    const maps=host.SerraCourtLight(renderer,planting,walls,surface);
    // The walk grows a pile over the moss. The drawing keeps the bare mounds.
    const mounds=!drawing&&host.SerraPile&&planting.children.find(m=>m.name==='Garden stones and moss');
    const pile=mounds&&host.SerraPile.grow(mounds,{kinds:[14],varying:'mark',low:!!host.SerraWalk?.size?.compact});
    if(pile)root.add(pile);
    function setOpen(t){
      leaves[0].rotation.y=t*PI*.5;
      leaves[1].rotation.y=-t*PI*.5;
      surface.uniforms.turn.value=t;
    }
    function update(s,cut=6){
      const u=surface.uniforms;
      u.cut.value=cut;u.travel.value=s;
      // The court and front detail meet the drawing in the same ink.
      // Foliage stays present even at the completely flat end of the cut.
      walls.visible=leaves[0].visible=leaves[1].visible=s>30;
      ground.visible=s>82;
      // The survey starts at 169. Until then the two shaders produce
      // identical ink from the very same attributes and camera.
      for(const m of planting.children)m.material=plate && s<163?plate.ink:leafMat;
    }
    // Bounding spheres on the long beds include a lot of empty space
    // behind the eye as it moves into the house. Test their boxes too.
    const vp=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Box3();
    const fixed=[walls,ground,...planting.children];
    if(!drawing)for(const m of fixed)m.geometry.computeBoundingBox();
    let active=false;
    function cull(camera,on){
      if(!on&&!active)return;
      active=on;
      if(on)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(const m of fixed){
        m.visible=!on||frustum.intersectsBox(bounds.copy(m.geometry.boundingBox).translate(root.position));
      }
    }
    return {root,walls,leaves,maps,setOpen,update,surface,cull};
  }
  host.SerraEntry={create,grow,plant,Batch,random};
})(globalThis);
