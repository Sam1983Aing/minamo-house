// Minamo | the shallow courtyard between the slate return and the portal.
// All positions are in plan metres. The court and maple still share the
// foyer material and its three fixed projections of the actual planting.
(function(host){
  'use strict';
  const T=host.THREE, {random}=host.SerraEntry;
  const {sin,cos,sqrt,PI}=Math, TAU=2*PI;
  const STONE=9, BARK=10, LEAF=11, MOSS=12, CHIP=13;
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
      const drop=y<.55?.54*Math.max(0,-x-.016)*a[j+2]**2:0;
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
      if(stone)return;
      // Tiny shoots take their foot from the cushion, even on its sides.
      for(let i=0;i<points.length;i++){
        const a=(start+i)*3,x=g.p[a],y=g.p[a+1],z=g.p[a+2];
        if(y<.057||N.getY(i)<-.34||tuft()<(compact?.56:.24))continue;
        const t=TAU*tuft(),w=.0015+.002*tuft(),h=.003+.009*tuft();
        const ix=g.p.length/3,nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i);
        for(const d of [-w,w])g.point(x+d*cos(t),y-.002,z+d*sin(t),nx,ny,nz,MOSS,id);
        g.point(x+h*nx,y+h*(ny+.32),z+h*nz,nx,ny,nz,MOSS,id,1);
        g.i.push(ix,ix+1,ix+2);
      }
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

  // Negative moss IDs distinguish the folded pinnae and their rachis.
  function fern(g,x,y,z,size,seed,compact,back=size){
    const rng=random(seed),n=compact?8:12;
    for(let j=0;j<n;j++){
      const t=2.39996*j+seed,cs=cos(t),sn=sin(t),span=sqrt((j+.52)/n);
      // Only the near fern shares a pocket with the buttress roots.
      const reach=Math.min(size*(.13+.64*span),(x-10.773)/Math.max(.01,-cs),
        back/Math.max(.01,-sn));
      const rise=size*(1.09-.54*span+.37*rng());
      const id=-.67-.33*rng(),segments=compact?9:14;
      function point(q){
        const r=reach*q*(.38+.62*q);
        return V(x+cs*r,y+rise*q*(1.45-(.42+.27*span)*q),z+sn*r);
      }
      const side=V(-sn,0,cs),along=V(cs,0,sn);
      const origin=g.p.length/3,spine=[];
      for(let i=0;i<=segments;i++){
        const q=i/segments,base=point(q),w=.0032*(1-q*.81);
        spine.push(base);
        for(const s of [-w,w])g.point(base.x-s*sn,base.y,base.z+s*cs,0,1,0,MOSS,id,0,q);
        const a=origin+2*i;
        if(i)g.i.push(a-2,a-1,a,a,a-1,a+1);
      }
      for(let i=2;i<=segments;i++){
        const q=(i-.5)/segments;
        const length=size*(.026+.153*Math.pow(sin(PI*q),.76));
        const tangent=spine[i].clone().sub(spine[i-1]).normalize();
        const normal=side.clone().cross(tangent).normalize();
        for(const sign of [-1,1]){
          // Interpolate the actual stem segment, including on compact
          // meshes. The raised central rib tapers into a swept point.
          const A=spine[i-1].clone().lerp(spine[i],.25+.08*sign);
          const B=spine[i-1].clone().lerp(spine[i],.87+.08*sign);
          const tip=A.clone().addScaledVector(side,sign*length).addScaledVector(along,length*.32);
          tip.addScaledVector(tangent,length*(.29+.6*q));
          tip.y+=length*(.035+.33*rng());
          tip.x=Math.max(10.716,tip.x);
          const mid=A.clone().lerp(tip,.48);
          const width=length*(compact?.19:.148);
          const low=mid.clone().addScaledVector(tangent,-width);
          const high=mid.clone().addScaledVector(tangent,width);
          const rib=mid.clone().addScaledVector(normal,width*.57);
          const bias=side.clone().multiplyScalar(-sign*.29);
          const front=normal.clone().addScaledVector(tangent,-.62).add(bias).normalize();
          const back=normal.clone().addScaledVector(tangent,.62).add(bias).normalize();
          const a=g.p.length/3;
          const add=(v,n,r)=>g.point(v.x,v.y,v.z,n.x,n.y,n.z,MOSS,id,r,q);
          add(A,front,0);add(B,back,0);add(low,front,.1);
          add(rib,normal,1);add(high,back,.1);add(tip,normal,.46);
          if(sign>0)g.i.push(a,a+2,a+3, a,a+3,a+1, a+1,a+3,a+4, a+2,a+5,a+3, a+3,a+5,a+4);
          else g.i.push(a,a+3,a+2, a,a+1,a+3, a+1,a+4,a+3, a+2,a+3,a+5, a+3,a+4,a+5);
        }
      }
    }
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
    vec3 cleft(vec3 N,float id){
      // Layering follows the bedding plane. Weathering chips its lips at
      // several scales. Project onto the return as well as the large face.
      // Unfold the end, its 412 mm recess and the side wall in plan
      // metres. Keep the bedding continuous around the outside corner.
      bool wrap=id<0.;
      float run=p.z;
      if(wrap){
        float turn=p.x<9.2?.412:clamp(19.394-p.z,0.,.412);
        run+=10.7-p.x+2.*turn;
        id=floor(p.y/.74)+.126;
      }
      vec2 uv=vec2(run,p.y);
      vec2 q=uv+vec2(id*.197,id*.113);
      vec4 fault=f(q*vec2(.32,.49));
      q.y+=.076*q.x+.198*(fault.r-.5)+.046*(fault.g-.5);
      vec4 strata=f(q*vec2(.383,1.06));
      vec4 flake=f(q*vec2(.86,2.08)+.052*strata.rb);
      vec4 grit=f(uv*vec2(2.34,3.37));
      float face=.56*strata.r+.23*strata.b+.21*flake.r;
      float ledge=face+.084*flake.b+.056*grit.g;
      // Resolve the vertical slope in metres. Recesses stay dark while
      // the upturned lips catch the long strip just above the slate.
      vec2 up=q+vec2(0.,.012);
      vec4 stepUp=f(up*vec2(.383,1.06));
      vec4 small=f(up*vec2(.86,2.08)+.052*stepUp.rb);
      float above=.56*stepUp.r+.23*stepUp.b+.21*small.r+.084*small.b+.028;
      float slope=(ledge-above)*83.;
      float ridgeLight=smoothstep(.85,5.6,slope);
      float split=ridge(ledge-.514,.006)*smoothstep(.31,.68,flake.r);
      float grout=abs(fract(p.y/.74+.5)-.5)*.74;
      float relief=clamp(.82+.051*slope+.77*(face-.5)+.39*(grit.g-.5),.27,1.18);
      relief*=1.-.61*split;
      relief*=1.-.73*ridge(grout,.006);
      float top=max(0.,4.335-p.y);
      float light=.59*exp(-top*4.3)+.031*exp(-top*.7);
      float shoe=spot((p.zy-vec2(18.49,.25))*vec2(.92,1.58));
      // The end of the stone sees the light strip. The side wall
      // receives softer reflected light and no projected tree shadow.
      float graze=wrap?exp(-2.6*max(0.,10.7-p.x)):1.;
      light*=.09+.91*graze;
      shoe*=graze;
      vec3 color=vec3(.026,.021,.016)*(.83+.31*hash(id+2.));
      color+=vec3(1.27,.535,.127)*(light+.037*shoe);
      color=color*relief+vec3(1.,.474,.126)*ridgeLight*
        (.039+.027*graze+.036*shoe+1.95*light)*(.42+.98*flake.g);
      color*=.94+.16*max(0.,N.x)+.17*(grit.a-.5);
      vec2 projection=(p.zy-vec2(17.,0.))*(1.7/6.4);
      float canopy=graze*textureLod(gardenDepth,projection,2.21).b;
      color+=vec3(.017,.015,.013)*(1.-graze)*relief*spot((p.zy-vec2(20.44,2.47))*vec2(.49,.43));
      return color*contact(p.y,4.)*(1.-.66*S(canopy*4.));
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
        // Interlocking pale quartzy seams and graphite inclusions on
        // the granite. The finer field also breaks up the highlights.
        vec2 rock=vec2(p.x-.55*p.z,p.y+.37*p.z);
        vec4 m=f(rock*1.31);
        vec4 grain=f((p.zy+vec2(-.43,.29)*p.x)*2.91+m.rb*.077);
        float band=2.74*p.y+.74*p.x-.51*p.z+.55*m.r+.17*grain.b;
        float vein=ridge(fract(band)-.5,.017);
        float speck=smoothstep(.57,.83,grain.b);
        vec3 stone=mix(vec3(.032,.029,.027),vec3(.131,.109,.084),id);
        stone*=max(.14,.24+1.25*m.b+1.72*(grain.g-.43)+.81*(grain.a-.5));
        float crystal=smoothstep(.59,.86,f(rock*12.3+grain.rg*.041).a);
        stone+=vec3(.141,.114,.077)*(vein*.41+speck*.83+crystal*.37);
        float diffuse=.31+.77*lit+.47*lit*sky+.89*edge*sun;
        stone*=diffuse;
        stone+=vec3(.75,.47,.211)*pow(edge,5.)*(.12+.88*sun)*(.13+grain.b);
        // Pale lichen catches at the stone's upper, north-facing chips.
        float flecks=smoothstep(.61,.84,grain.r+.41*(m.b-.41)+.58*(grain.g-.52));
        stone+=vec3(.112,.098,.047)*flecks*sat(N.y+.28)*(.38+grain.g);
        return stone*contact(p.y-.038,14.)*groundLight(uv);
      }
      if(k<10.5){
        // The cambium follows each branch, including the tilted roots.
        // Periodic angular coordinates hide the seam of the tube.
        vec4 knot=f(coord*1.06);
        float shoot=step(16.,id);
        vec2 q=vec2(info.w,info.z*1.85)+(id-16.*shoot)*.79+vec2(.17,.081)*knot.rb;
        vec4 bark=f(q);
        vec4 fibre=f(q*vec2(3.,1.3)+vec2(.122*bark.r,.02*bark.b));
        float lines=.53+.78*bark.r+.74*(fibre.g-.5)+.62*(knot.b-.5);
        float groove=ridge(fibre.b*.41+bark.r*.59-.352,.014);
        float graze=sat(dot(N,normalize(vec3(.94,.27,-.48))));
        float warm=pow(graze,4.)+.52*pow(edge,3.);
        float below=sat(dot(N,normalize(vec3(.67,-.78,-.31))));
        vec3 wood=vec3(.133,.054,.019)*(.51+1.06*lit+.59*sun*edge);
        wood+=vec3(.53,.24,.066)*warm*(.52+.48*sun);
        wood+=vec3(.76,.362,.123)*rim*(.45*sun+.58*graze+.49*below);
        wood+=vec3(.207,.087,.025)*below*below;
        // Fine twigs absorb more of the glancing light than the leader.
        float fleck=smoothstep(.33,.68,knot.r);
        wood*=mix(.75+.45*fleck,.31+.19*fleck,shoot);
        float pool=spot((p.xy-vec2(11.11,2.24))*vec2(2.98,4.3));
        wood+=vec3(.54,.252,.058)*pool*(.11+.84*edge+.43*graze);
        float bounce=spot((p.xy-vec2(11.23,1.38))*vec2(1.96,2.41));
        wood+=vec3(.46,.208,.077)*bounce*(.22+lit+.4*rim)*(.33+.8*fleck);
        float foot=p.y<.54?groundLight(uv):1.;
        return wood*max(.22,lines)*(1.-.44*groove)*contact(p.y-.398,11.)*foot;
      }
      if(k<11.5){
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
          float green=sat(info.w-.63*id-.56);
          vec3 frond=mix(vec3(.004,.009,.001),vec3(.185,.164,.002),green*green);
          float level=smoothstep(.32,.6,p.y+.31*(id+.83));
          frond*=(.16+.58*lit+.16*sky+1.4*sun)*(.15+1.13*level);
          float fresh=green*green*(.33+.67*sun);
          frond+=vec3(.387,.29,.005)*info.z*fresh*(.43+.93*level);
          float facing=gl_FrontFacing?1.:.82;
          return frond*(.47+1.43*info.z)*facing*groundLight(uv);
        }
        vec4 m=f(coord*2.28);
        vec4 thread=f((p.zy-vec2(.67,.54)*p.x)*3.69);
        float grain=max(.23,.8+.85*(m.g-.47)+.86*(thread.a-.43)+.87*info.z);
        float tint=sat(.07+.49*id+.53*(m.b-.26)+.19*info.w+.38*(thread.b-.45));
        vec3 moss=mix(vec3(.009,.016,.003),vec3(.103,.126,.022),tint);
        moss*=.11+.27*lit+.68*sky*lit+1.64*sun*edge;
        moss+=vec3(.46,.339,.063)*sun*(.83*edge*edge+.68*rim)*thread.g;
        moss+=vec3(.31,.256,.048)*pow(sat(N.y+.038),5.)*m.b;
        float spray=spot((p.xz-vec2(11.131,19.174))*vec2(3.59,4.46));
        moss+=vec3(.47,.374,.092)*spray*lit*lit*(.048+.96*thread.b);
        moss*=.67+.45*smoothstep(.34,.66,m.r);
        return moss*grain*contact(p.y-.041,18.)*groundLight(uv);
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
