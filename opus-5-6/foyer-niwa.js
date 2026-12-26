// Minamo | the shallow courtyard between the slate return and the portal.
// All positions are in plan metres. The court and maple still share the
// foyer material and its three fixed projections of the actual planting.
(function(host){
  'use strict';
  const T=host.THREE, {random}=host.SerraEntry;
  const {sin,cos,sqrt,PI}=Math, TAU=2*PI;
  const STONE=9, BARK=10, LEAF=11, FROND=11.45, MOSS=12, CHIP=13;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const rootX=11.062,rootZ=19.032;

  // The control points do not generally land on the polygonal trunk.
  // Project a fork onto its own parent after bending. Carry the difference
  // up the child with zero displacement at its last ring so the buds stay
  // joined. Process the leader first, then its children in growth order.
  function joinForks({p,a},forks){
    const base=V(0,0,0),foot=V(0,0,0),delta=V(0,0,0);
    const line=new T.Line3();
    function centre(limb,row,out){
      const start=3*(limb.first+row*(limb.sides+1));
      out.set(0,0,0);
      // Skip the duplicated vertex on the tube seam.
      for(let i=start;i<start+3*limb.sides;i+=3){
        out.x+=p[i];out.y+=p[i+1];out.z+=p[i+2];
      }
      return out.multiplyScalar(1/limb.sides);
    }
    for(const limb of forks){
      const {first,sides,steps,parent,radius}=limb;
      if(!parent)continue;
      centre(limb,0,base);
      centre(parent,0,line.start);
      let best=Infinity;
      for(let r=1;r<=parent.steps;r++){
        centre(parent,r,line.end);
        line.closestPointToPoint(base,true,foot);
        const d=foot.distanceToSquared(base);
        if(d<best){best=d;delta.subVectors(foot,base);}
        line.start.copy(line.end);
      }
      for(let row=0;row<=steps;row++){
        const w=(1-row/steps)**2;
        for(let s=0;s<=sides;s++){
          const k=first+row*(sides+1)+s;
          p[3*k]+=w*delta.x;p[3*k+1]+=w*delta.y;p[3*k+2]+=w*delta.z;
          // Seeds occupy [1,9). Reserve a second range for fine growth.
          if(radius<.012)a[4*k+1]+=16;
        }
      }
    }
  }

  function maple(tree,compact){
    // Train the existing Acer along the open side of the court. The
    // bend is gentler near the leader so the buttress roots keep their
    // girth. Transform normals by the inverse transpose of this shear.
    const forks=host.SerraFoyer.maple(tree,compact,7518,true);
    const {p,n,a}=tree;
    const bud=V(0,0,0),petiole=V(0,0,0);
    let ring=0;
    for(let i=0,j=0;i<p.length;i+=3,j+=4){
      const x=p[i]-10.807, y=p[i+1], z=p[i+2]-18.342;
      const narrow=Math.min(1,Math.max(0,1.5*y-1.5));
      const sx=x<0?.78-.325*narrow:.91-.13*narrow, sz=.91-.36*narrow;
      const shear=.18+.20*narrow;
      const rise=.125*Math.max(0,1-y/1.35);
      const fall=.04*Math.max(0,y-2.15);
      // The wall-facing roots turn down the steep flank of the moss.
      // (and all of them dive into it: a root that stops on top of the moss is a cone lying there)
      const drop=y<.55?(.54*Math.max(0,-x-.016)+.15)*a[j+2]**2:0;
      p[i]=rootX+x*sx;
      p[i+1]=y+rise-fall-drop;
      p[i+2]=rootZ+z*sz-x*shear;
      const nz=n[i+2]/sz, nx=(n[i]+shear*nz)/sx;
      const dq=narrow>0&&narrow<1?1.5:0;
      const ny=(n[i+1]+dq*(nx*x*(x<0?.325:.13)+nz*(.36*z+.20*x)))/
        (y<1.35?1-.125/1.35:y>2.15?.96:1);
      const r=1/sqrt(nx*nx+ny*ny+nz*nz);
      n[i]=nx*r; n[i+1]=ny*r; n[i+2]=nz*r;
      // Longitudinal bark ridges follow each limb's tube coordinates.
      if(a[j]===BARK){
        const t=a[j+3]*TAU, v=a[j+2];
        const bulge=(1.25+.65*sin(t*5+v*7)+.56*cos(11*t-v*14))*
          (.004*Math.max(0,1-y/1.78));
        p[i]+=n[i]*bulge; p[i+1]+=n[i+1]*bulge; p[i+2]+=n[i+2]*bulge;
        if(v===1&&a[j+3]<1){
          if(a[j+3]===0){ring=0;bud.set(0,0,0);}
          bud.x+=p[i];bud.y+=p[i+1];bud.z+=p[i+2];ring++;
        }
      }else if(a[j]===LEAF){
        // The palmate fan starts behind the blade. Join that vertex to the
        // centre of the last twig ring. Leave air between the smaller
        // interior lobes. The exposed leaf tips have a broader spread.
        if(a[j+2]===0&&a[j+3]<-.10){
          petiole.fromArray(p,i);
          p[i]=bud.x/ring;p[i+1]=bud.y/ring;p[i+2]=bud.z/ring;
          a[j+2]=1;
        }else{
          const spread=.09*Math.min(1,Math.max(0,(x-.72)*1.64));
          p[i]+=(.028+spread)*(p[i]-petiole.x);
          p[i+1]+=.052*(p[i+1]-petiole.y);
          p[i+2]+=(.186+spread)*(p[i+2]-petiole.z);
          if(a[j+2]>.9)a[j+2]=1;
        }
      }
    }
    joinForks(tree,forks);
    // Fine forks beneath the spreading lower arms. Seat each fork on
    // the bark after the bend so it joins the limb at either quality.
    const rng=random(1626);
    const original=p.length;
    function graft(x,y,z){
      let nearest=Infinity,k=0;
      for(let i=0,j=0;i<original;i+=3,j+=4){
        if(a[j]!==BARK)continue;
        const d=(p[i]-x)**2+(p[i+1]-y)**2+(p[i+2]-z)**2;
        if(d<nearest){nearest=d;k=i;}
      }
      return V(p[k]-.003*n[k],p[k+1]-.003*n[k+1],p[k+2]-.003*n[k+2]);
    }
    function stem(a,b,c,r){
      const curve=new T.QuadraticBezierCurve3(a,b,c);
      const g=new T.TubeGeometry(curve,5,r,5,false);
      const {position:p,normal:n,uv}=g.attributes;
      for(let i=0;i<p.count;i++){
        const w=uv.getX(i)*r*.76;
        p.setXYZ(i,p.getX(i)-w*n.getX(i),p.getY(i)-w*n.getY(i),p.getZ(i)-w*n.getZ(i));
      }
      tree.add(g,BARK,18+rng(),0,0,0);
      return curve;
    }
    const branches=[
      [[11.50,1.49,18.81],[11.47,1.70,18.91],[11.58,1.92,18.89]],
      [[11.71,1.58,18.71],[11.77,1.76,18.65],[11.70,1.95,18.56]],
      [[11.50,1.84,18.80],[11.63,1.98,18.78],[11.61,2.19,18.65]],
      [[11.16,1.47,19.00],[11.12,1.76,19.21],[11.40,1.87,19.16]]
    ];
    for(const [base,mid,end] of branches){
      const arm=stem(graft(...base),V(...mid),V(...end),.0105);
      for(let j=0;j<4;j++){
        const a=arm.getPoint(.25+j*.18);
        const d=(j%2?1:-1)*(.07+.07*rng());
        const tip=a.clone().add(V(d,.104+rng()*.106,.102*rng()-.058));
        const mid=a.clone().lerp(tip,.5);mid.y+=.04*rng()-.027;
        stem(a,mid,tip,.0036);
      }
    }
    // The tree stands. Now its bark can be measured in metres along each limb.
    for(const {first,sides,steps,reach} of forks)
      for(let k=first;k<first+(steps+1)*(sides+1);k++)a[4*k+2]*=reach;
    for(let k=original/3;k<p.length/3;k++)if(a[4*k]===BARK)a[4*k+2]*=.4;
  }

  // Welded stones and cushions. This retains the irregular planes of
  // quarried stone but avoids storing six copies of each moss vertex.
  function garden(g,compact){
    const tuft=random(7621),shell=new Map();
    function unit(detail){
      if(shell.has(detail))return shell.get(detail);
      const p=new T.IcosahedronGeometry(1,detail).attributes.position;
      const points=[],indices=[],keys=new Map();
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const key=Math.round(x*4096)+Math.round(y*4096)*16384+Math.round(z*4096)*268435456;
        if(!keys.has(key)){keys.set(key,points.length);points.push([x,y,z]);}
        indices.push(keys.get(key));
      }
      const result={points,indices};shell.set(detail,result);return result;
    }
    function outcrop(kind,x,y,z,rx,ry,rz,angle,id,detail){
      const {points,indices}=unit(detail), c=cos(angle),s=sin(angle);
      const stone=kind===STONE,start=g.p.length/3;
      const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(points.length*3),3);
      for(let i=0;i<points.length;i++){
        const [u,v,w]=points[i];
        const rho=1+.088*sin(4*u+7*id)*cos(3*w+5*v)+.068*cos(5*w+3*u+8*id)
          +.046*cos(9*v+12*u+5*w)+.022*cos(19*v+7*u-12*w);
        let a=(u-v*.104)*rho,b=w*rho;
        // Ease the chipped shoulders at a small radius. Each piece
        // retains a sloping fracture plane instead of a round crown.
        let top=v*rho;
        if(stone){
          const shoulder=(h,plane)=>Math.min(h,plane)-Math.max(0,.205-Math.abs(h-plane))**2/.82;
          top=shoulder(shoulder(shoulder(top,.77+.18*b-.24*a),.82-.33*b+.19*a),.953-.53*a+.1*b);
          const layer=.031*sin(15*v+4*u-6*w+id*17)*cos(w*7+2*u);
          a+=u*layer;b+=w*layer;
        }
        if(!stone){
          // The carpet drapes over long folds. Keep one continuous summit
          // for the roots, and let the lower edges follow the hollows.
          const fold=cos(10*u-5*w+1.47*sin(4*w+5*id));
          const ripple=sin(15*w+1.76*sin(7*u)+id*14);
          const drift=.52*(rho-1)+.037*fold+.027*ripple;
          a=u*(1+drift)-Math.max(0,v)*Math.max(0,.382-ry)*.93;
          b=w*(1+drift)+u*.042;
          top=v*(1+drift*(1-.77*v*v))+.031*fold+.022*ripple;
        }
        pos.setXYZ(i,rx*c*a+rz*s*b,ry*top,-rx*s*a+rz*c*b);
      }
      geo.setAttribute('position',pos);geo.setIndex(indices);geo.computeVertexNormals();
      const N=geo.attributes.normal;
      for(let i=0;i<points.length;i++){
        const X=x+pos.getX(i),Y=Math.max(.019,y+pos.getY(i)),Z=z+pos.getZ(i);
        g.point(X,Y,Z,N.getX(i),N.getY(i),N.getZ(i),kind,id,0,(Y-y)/ry);
      }
      for(const i of indices)g.i.push(start+i);
    }
    // Two granite shoulders below the roots and a smaller stone by the
    // far wall. The ground continues behind them into the fern pocket.
    const stones=[
      [11.264,.123,19.506,.301,.224,.165,.21,.49],
      [11.263,.205,19.349,.238,.238,.191,-.25,.68],
      [11.131,.135,17.578,.263,.221,.221,-.44,.86],
      [10.884,.073,17.784,.13,.119,.145,.34,.22],
      [11.431,.061,18.876,.121,.1,.099,.95,.43],
      // A lower seam of water-worn granite surfaces through the moss.
      [11.405,.099,18.292,.18,.184,.259,.18,.31],
      [11.486,.065,18.071,.100,.094,.132,-.31,.56],
      [11.364,.071,17.769,.127,.123,.138,.35,.47],
      [10.883,.083,19.538,.153,.128,.135,-.37,.608],
      [11.51,.056,19.582,.091,.072,.077,-.17,.34]
    ];
    for(const stone of stones){
      const major=stone[4]>.16;
      outcrop(STONE,...stone,major?(compact?8:13):(compact?4:7));
    }
    // Fragments gathered at the feet of the larger stones, below
    // the main sightline. Do not disturb the tree or fern seeds.
    const shingle=random(358);
    for(const [x,z,angle] of [[10.91,19.658,.14],[11.435,19.645,-.34],[11.527,18.493,.88],[11.38,17.533,-1.2],[11.459,17.974,.67]]){
      for(let i=0;i<4;i++){
        const r=.047-i*.008,offset=(i-1.5)*.057;
        outcrop(STONE,x+offset*cos(angle),.046,z+offset*sin(angle)+.026*(shingle()-.5),
          r,r*(.43+.5*shingle()),r*.71,angle+shingle(),.19+.56*shingle(),compact?1:2);
      }
    }
    // One broad pad over the root flare. Smaller lobes follow the stone
    // toward the doorway. Bury each flank so it meets the gravel.
    const pads=[
      [11.104,.054,18.995,.366,.382,.566,.01,.63,18],
      [11.262,.047,19.020,.287,.292,.356,-.22,.48,12],
      [11.312,.032,18.746,.196,.204,.309,.17,.72,10],
      [11.272,.054,19.243,.244,.277,.213,-.16,.42,8],
      [11.085,.033,18.428,.247,.194,.394,.32,.36,12],
      [11.198,.042,18.117,.139,.149,.293,-.38,.87,9],
      [10.956,.044,18.056,.201,.186,.433,.012,.54,12],
      [11.084,.035,17.813,.182,.154,.218,.74,.77,9]
    ];
    for(const [x,y,z,rx,ry,rz,t,id,detail] of pads)
      outcrop(MOSS,x,y,z,rx,ry,rz,t,id,compact?Math.floor(detail*.54):detail);
    fern(g,10.926,.185,19.328,.47,314,compact,.19);
    fern(g,11.077,.139,18.318,.506,782,compact);
    fern(g,10.927,.103,17.911,.245,52,compact);
  }

  // The ferns are the garden's own: thirty pairs of toothed leaflets on a frond that arches and hangs. Negative moss IDs tell
  // them from the moss. (Fourteen thick blades with black gaps between them stood here, the leaves of a plastic palm.)
  const {Batch}=host.SerraEntry;
  function fern(g,x,y,z,size,seed,compact,back=size){
    const own=new Batch();
    for(let k=0;k<(compact?1:2);k++)host.SerraGarden.fern(own,0,0,0,size*(k?.62:.90),seed+k*1.7,compact);
    const start=g.p.length/3,{p,n,a,i}=own,wall=x-10.722;
    for(let k=0;k<p.length/3;k++){
      let X=p[k*3],Z=p[k*3+2];
      // towards the slate and towards the roots a frond has less room and folds up
      if(X<0)X=-wall*Math.tanh(-X/wall);
      if(Z<0)Z=-back*Math.tanh(-Z/back);
      g.point(x+X,y+p[k*3+1],z+Z,n[k*3],n[k*3+1],n[k*3+2],FROND,-.67-.33*a[k*4+1],1-Math.abs(a[k*4+2]),a[k*4+3]);
    }
    for(const k of i)g.i.push(start+k);
  }

  function gravel(g,compact){
    // A jittered grain per patch, with the rest supplied by the fine
    // fraction on the bed. Only the exposed caps need triangles.
    const rng=random(51757),step=compact?.044:.035,sides=compact?5:6;
    for(let z=17.304;z<19.719;z+=step)for(let x=10.726;x<11.623;x+=step){
      const X=x+.63*step*(rng()-.5), Z=z+.63*step*(rng()-.5);
      if(((X-11.118)/.343)**2+((Z-18.985)/.503)**2<1)continue;
      const angle=TAU*rng(),cs=cos(angle),sn=sin(angle),id=rng();
      const w=Math.min(.008+.015*rng(),X-10.702,11.648-X,Z-17.282,19.744-Z);
      const depth=.61+.35*rng(),height=w*(.32+.36*rng());
      const a=g.p.length/3;
      g.point(X,.044+height,Z,0,1,0,CHIP,id,1);
      // Two rings soften the silhouette and seat every chip in the fines.
      for(let i=0;i<sides;i++){
        const t=i*TAU/sides,r=w*(.78+.22*rng()),u=cos(t),v=sin(t);
        const dx=r*(cs*u-sn*v*depth),dz=r*(sn*u+cs*v*depth);
        const nx=cs*u-sn*v,nz=sn*u+cs*v;
        g.point(X+.65*dx,.044+.73*height,Z+.65*dz,.6*nx,.8,.6*nz,CHIP,id,.79);
        g.point(X+dx,.043,Z+dz,.96*nx,.28,.96*nz,CHIP,id,.12);
        const j=a+1+2*i,k=a+1+2*((i+1)%sides);
        g.i.push(a,k,j,j,k,k+1,j,k+1,j+1);
      }
    }
  }
  function build(court,tree,compact){
    maple(tree,compact);garden(court,compact);gravel(court,compact);
  }

  const shader=`
    ${host.SerraRock.glsl}
    // Split slate. The face is a stack of thin beds broken off at slightly different depths, so it is built as a
    // real height in metres and lit as one. A light strip above rakes down it: lips catch, the undersides stay dark.
    float cleftHeight(vec2 uv,float slab){
      vec2 q=uv+vec2(slab*4.71,slab*1.13);
      vec4 warp=f(q*vec2(.21,.34));
      q.y+=.10*q.x+.20*(warp.r-.5)+.05*(warp.g-.5);
      vec4 a=f(q*vec2(.30,.97)),b=f(q*vec2(.71,2.35)+.05*a.rb),c=f(q*vec2(2.1,5.9)+.04*b.rg);
      // Beds: a soft staircase, each tread weathered back at its lip.
      float beds=(a.r*.62+b.r*.38)*13.;
      float tread=floor(beds)+smoothstep(.10,.34,fract(beds));
      float chips=(b.b*.62+c.r*.38)*9.;
      float chip=floor(chips)+smoothstep(.06,.42,fract(chips));
      return .0068*tread+.0030*chip+.0052*(c.g-.5)+.0013*(f(uv*vec2(7.1,11.3)).a-.5);
    }
    vec3 cleft(vec3 N,float id){
      // Unfold the end, its 412 mm recess and the side wall in plan metres, so the bedding runs on round the corner.
      bool wrap=id<0.;
      float run=p.z;
      if(wrap){
        float turn=p.x<9.2?.412:clamp(19.394-p.z,0.,.412);
        run+=10.7-p.x+2.*turn;
      }
      vec2 uv=vec2(run,p.y);
      float slab=hash(floor(p.y/.74)+3.);
      vec3 T=abs(N.x)>abs(N.z)?vec3(0.,0.,1.):vec3(-1.,0.,0.);
      float px=max(length(fwidth(uv)),.0012),e=max(.0030,px*1.1);
      float h=cleftHeight(uv,slab),hx=cleftHeight(uv+vec2(e,0.),slab),hy=cleftHeight(uv+vec2(0.,e),slab);
      vec2 slope=vec2(hx-h,hy-h)/e;
      slope*=min(1.,1.6/max(length(slope),.001));
      vec3 M=normalize(N-T*slope.x-vec3(0.,1.,0.)*slope.y);
      vec4 tone=f(uv*vec2(.47,.92)+slab),grit=f(uv*vec2(5.3,6.1)),dust=f(uv*vec2(1.9,2.7)+.4);
      vec3 stone=mix(vec3(.040,.036,.034),vec3(.105,.092,.080),clamp(.1+.9*tone.r+.45*(dust.g-.5),0.,1.));
      // Iron comes through along some of the beds.
      stone=mix(stone,vec3(.150,.078,.036),.55*smoothstep(.56,.74,tone.g+.3*(dust.b-.4)));
      stone*=.86+.34*(grit.a-.5)+.5*(grit.g-.5);
      float grout=abs(fract(p.y/.74+.5)-.5)*.74;
      float joint=1.-smoothstep(.0016,.0040+px,grout);
      // Strip: 9 cm off the face, just under the ceiling. Light from a line falls off with distance.
      float top=max(0.,4.335-p.y),graze=wrap?exp(-2.6*max(0.,10.7-p.x)):1.;
      vec3 toStrip=normalize(N*.10+vec3(0.,top+.06,0.));
      float strip=max(0.,dot(M,toStrip))/(top+.10)*(.09+.91*graze);
      // Two small uplights at the foot, and what the bright room sends back.
      vec3 toFoot=normalize(vec3(0.,.12-p.y,0.)+N*.34+T*(18.49-run)*.55);
      float foot=max(0.,dot(M,toFoot))*spot((uv-vec2(18.49,.25))*vec2(.92,1.05))*graze;
      float room=(.62+.38*dot(M,N))*(.72+.5*M.y*.5)*(.70+.30*smoothstep(-.6,.9,M.z));
      vec3 lit=vec3(1.,.60,.27)*strip*2.05+vec3(1.,.66,.36)*foot*.9+vec3(.60,.50,.40)*room*.80;
      // A wet-looking gleam where a smooth lip faces the strip.
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      float gleam=pow(sat(dot(M,normalize(toStrip+V))),26.)*strip*(.35+grit.g);
      vec3 color=stone*lit+vec3(1.,.70,.40)*gleam*.16;
      vec2 projection=(p.zy-vec2(17.,0.))*(1.7/6.4);
      float canopy=graze*textureLod(gardenDepth,projection,2.21).b;
      return color*(1.-.72*joint)*contact(p.y,4.)*(1.-.58*S(canopy*4.));
    }

    // Let the gravel, fern bases and stone crevices read the neighbouring
    // soil heights. The existing top view covers 6.25 mm per texel.
    float groundLight(vec2 uv){
      float small=.5*textureLod(gardenDepth,uv,2.25).a;
      float broad=.5*textureLod(gardenDepth,uv,4.22).a;
      return (1.-.58*smoothstep(.002,.056,small-p.y))
            *(1.-.66*smoothstep(.001,.074,broad-p.y));
    }
    vec3 botany(float k,vec3 N,float id,vec3 V){
      vec2 uv=(p.xz-vec2(10.,17.))*(2./6.4);
      float overhead=textureLod(gardenDepth,uv,1.21).g;
      float sky=1.-smoothstep(.024,.21,overhead-p.y/3.4);
      vec2 sunUV=(p.xz+vec2(1.36,.92)*p.y-vec2(10.,16.))/6.4;
      float sun=1.-pinShadow(sunUV,p.y/3.4);
      float lit=sat(dot(N,normalize(vec3(.47,.864,-.29))));
      float rim=pow(1.-sat(abs(dot(V,N))),3.);
      float edge=sat(dot(N,normalize(vec3(-.84,.94,-.69))));
      vec2 coord=p.xz+vec2(.526,.875)*p.y;
      if(k<9.5){
        vec3 M=N;
        vec3 stone=rockSkin(p,M,id,vec3(.036,.034,.033),vec3(.205,.184,.160),.55);
        float key=sat(dot(M,normalize(vec3(.47,.864,-.29)))),side=sat(dot(M,normalize(vec3(-.84,.94,-.69))));
        stone*=vec3(1.,.93,.83)*(.40+.98*key*(.45+.55*sky)+1.15*side*sun);
        return stone*contact(p.y-.038,14.)*groundLight(uv);
      }
      if(k<10.5){
        vec3 M=N;
        float shoot=step(16.,id);
        // The trunk's own thickness, foot to first fork. Read off the picture it changed from facet to facet, and just where
        // two sizes of ridges meet the bark fell into square blocks.
        rkGirth=abs(id-2.19750)<.002?(.0725+.0600*exp(-info.z/.15))*mix(1.,.55,smoothstep(.60,1.10,info.z)):0.;
        vec3 wood=barkSkin(p,info.z,info.w,M,id-16.*shoot,vec3(.056,.034,.020),vec3(.318,.186,.096));
        float key=sat(dot(M,normalize(vec3(.47,.864,-.29)))),side=sat(dot(M,normalize(vec3(-.84,.94,-.69))));
        float room=sat(dot(M,normalize(vec3(.94,.27,-.48))));
        wood*=vec3(1.,.90,.76)*(.40+.52*key*(.5+.5*sky)+.86*room+1.1*side*sun)+vec3(.62,.36,.17)*sat(-M.y)*.55;
        wood*=mix(1.,.62,shoot);
        float foot=p.y<.54?groundLight(uv):1.;
        return wood*contact(p.y-.398,11.)*foot;
      }
      if(k<11.3){
        float pigment=sat(id*.97+.064*(p.y-1.9));
        float key=smoothstep(.43,.73,f(coord*.93).r);
        float light=(.31+.36*sky+.29*sun+.24*lit)*(.6+.81*key);
        float transmitted=abs(N.y)*(.6+.4*sat(dot(V,-N)));
        float nerve=.68+.28*info.z+.32*info.w;
        float rib=ridge(1.-info.z,.046)*sat(1.-1.7*fwidth(info.z));
        vec3 red=mix(vec3(.065,.005,.003),vec3(.431,.022,.009),pigment);
        red+=vec3(.416,.105,.019)*pow(pigment,5.);
        red*=light*(.59+.52*transmitted)*nerve;
        // Amber backlight at the lobe tips facing the high slot.
        float glow=spot((p.xy-vec2(11.14,2.245))*vec2(3.8,5.8));
        float gold=glow*(.22+.61*key)*(.33+.76*pigment)+.33*sun*key*(rim+.33*edge);
        float low=spot((p.xy-vec2(11.38,1.99))*vec2(1.48,6.14));
        gold+=low*pigment*pigment*(.21+.25*key);
        red+=vec3(1.71,.318,.054)*gold*nerve;
        // The exposed upper tier and the low overhanging spray catch
        // the warm slot. Partial transmission leaves the veins readable.
        float high=smoothstep(2.17,2.78,p.y);
        float tip=smoothstep(11.69,12.19,p.x)*(1.-smoothstep(1.96,2.32,p.y));
        float exposure=.07+.52*high+.76*tip;
        float silk=exposure*(.24+.95*key)*(.34+.31*sky+.35*sun);
        red+=vec3(1.33,.096,.038)*silk*pigment*nerve*nerve;
        red+=vec3(.172,.061,.014)*rib*(light+gold);
        // Reflected sunlight must not trigger the bloom of a luminous lamp.
        return red/(1.+.83*max(0.,red.r-.91));
      }
      if(k<12.5){
        if(id<0.){
          // A forest fern in the shade of a room: deep green, a little lighter along the rib and towards the young tips.
          float own=sat((-id-.67)*3.),level=smoothstep(.22,.62,p.y);
          vec3 frond=mix(vec3(.026,.060,.012),vec3(.088,.150,.028),sat(.25+.45*own+.35*info.w));
          frond*=.80+.34*smoothstep(.55,1.,info.z);
          vec3 day=vec3(1.,.93,.80);
          vec3 lit3=leafSkin(frond,N,V,normalize(vec3(.47,.864,-.29)),p,.30+.45*sky+.5*sun,.55*(1.-level),own,day*.46,day*1.22);
          return lit3*mix(groundLight(uv),1.,.35*level);
        }
        // The bed of the cushion. The shoots on it are grown by the moss pile.
        vec4 m=f(coord*1.9),fine=f((p.xz+vec2(.5,-.3)*p.y)*4.7);
        vec3 moss=mix(vec3(.022,.041,.011),vec3(.076,.110,.026),sat(.18+.5*id+.7*(m.r-.4)+.5*(fine.g-.45)));
        float day=sat(dot(N,normalize(vec3(.47,.864,-.29))));
        moss*=vec3(1.,.95,.80)*(.34+1.15*day*(.35+.65*sky)+1.35*sun*edge);
        moss*=.72+.55*smoothstep(-.25,.7,N.y);
        return moss*(.80+.42*fine.a)*contact(p.y-.041,18.)*groundLight(uv);
      }
      vec4 grain=f(coord*2.86);
      float tint=id<0.?grain.g*.64:id;
      vec3 gravel=mix(vec3(.153,.107,.077),vec3(.478,.388,.273),tint);
      gravel*=id<0.?.34+.53*grain.a:.41+.63*info.z+.17*grain.g;
      gravel*=.43+.68*lit+.28*edge;
      return gravel*(.47+.43*sky+.69*sun)*groundLight(uv);
    }
  `;
  host.SerraFoyerNiwa={build,shader,joinForks};
})(globalThis);
