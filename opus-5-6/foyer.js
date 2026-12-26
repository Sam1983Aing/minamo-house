// Casa Serra | entry court. Dimensions are in plan metres. This file and
// the walk share the same renderer, cut plane and room reveal. No image IO.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {sin,cos,PI,pow,sqrt,abs}=Math;
  const V=(x,y,z)=>new T.Vector3(x,y,z), UP=V(0,1,0), EAST=V(1,0,0);
  const LIME=0, SOFFIT=1, CEDAR=2, SEAT=3, SLATE=4, IRON=5,
    WARM=6, LINEN=7, MARBLE=8, STONE=9, BARK=10, LEAF=11, MOSS=12, CHIP=13, GILT=14;
  const ceiling=4.36;
  // One grid in plan metres drives both the housings and the wash on the walls.
  const lamps={axis:15,span:3.1,first:17.86,pitch:1.9,rows:4};
  // Sixteen courses between lamp rows. Even the furthest cups sit on
  // a board centre. The same outline cuts the cedar and turns the bezel.
  const courseWidth=lamps.pitch/16;
  function canopy(wood,lights){
    const x0=9.14,x1=20.8,z0=17.12,z1=25.802,height=.075;
    const underside=new T.Shape([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>new T.Vector2(x,z)));
    const sides=24;
    const circle=Array.from({length:sides},(_,i)=>new T.Vector2(cos(i*2*PI/sides),sin(i*2*PI/sides)));
    // Radius, rise and radial normal of the rolled bronze lip, dark
    // return and spun reflector. The opal lens sits back inside the cup.
    const profile=[
      [.074,0,.96],[.073,-.004,.78],[.070,-.006,0],
      [.056,-.006,-.12],[.053,-.004,-.94],[.052,.001,-.81],
      [.036,.006,-.23],[.033,.005,0]
    ];
    const [lensRadius,lensRise]=profile[profile.length-1];
    for(let column=-1;column<=1;column++)for(let row=0;row<lamps.rows;row++){
      const x=lamps.axis+column*lamps.span,z=lamps.first+row*lamps.pitch;
      underside.holes.push(new T.Path(circle.map(v=>new T.Vector2(x+v.x*profile[0][0],z+v.y*profile[0][0]))));
      for(const [j,[r,y,nr]] of profile.entries()){
        const base=lights.p.length/3;
        for(const [i,v] of circle.entries()){
          lights.point(x+r*v.x,ceiling+y,z+r*v.y,nr*v.x,-sqrt(1-nr*nr),nr*v.y,GILT,j);
          if(j){
            const a=base+i,b=base+(i+1)%sides;
            lights.i.push(a-sides,b-sides,a,b-sides,b,a);
          }
        }
      }
      const center=lights.p.length/3;
      lights.point(x,ceiling+.002,z,0,-1,0,WARM,1);
      for(const [i,v] of circle.entries()){
        lights.point(x+lensRadius*v.x,ceiling+lensRise,z+lensRadius*v.y,.18*v.x,-sqrt(1-.18*.18),.18*v.y,WARM,1);
        lights.i.push(center,center+1+i,center+1+(i+1)%sides);
      }
    }
    // Keep the original roof and four fascias. Replace only the underside.
    const shell=new T.BoxGeometry(x1-x0,height,z1-z0);
    shell.setIndex(shell.groups.filter(g=>g.materialIndex!==3).flatMap(g=>
      Array.from(shell.index.array.subarray(g.start,g.start+g.count))));
    wood.add(shell,SOFFIT,0,(x0+x1)*.5,ceiling+height*.5,(z0+z1)*.5);
    wood.add(new T.ShapeGeometry(underside).rotateX(PI/2),SOFFIT,0,0,ceiling,0);
  }
  function buildShell(b,stone,wood,lights,tiles){
    const slab=(g,k,x,z,X,Z,y,Y,r=0,id=0)=>g.box(k,(x+X)/2,(y+Y)/2,(z+Z)/2,X-x,Y-y,Z-z,r,id);
    // The floor runs continuously from the sill. Joints, mineral variation
    // and the daylight from the garden are evaluated in metres in the shader.
    slab(tiles,MARBLE,9,17,20.82,25.89,-.04,.009);
    // A single limewashed portal, its inner edge finished to the living room.
    const plaster=(x,z,X,Z,y=0,Y=ceiling)=>slab(b,LIME,x,z,X,Z,y,Y,.003);
    const {westJamb,eastJamb,lintel,westWall,eastWall,face,niche,end,powder}=host.SerraEntryPlan.foyer;
    // The lintel is coplanar with both jambs. No internal bevels here,
    // their normals would draw a horizontal joint across the plaster.
    slab(b,LIME,9.12,17.13,westJamb,17.26,0,lintel);
    slab(b,LIME,eastJamb,17.13,20.84,17.26,0,lintel);
    slab(b,LIME,9.12,17.13,20.84,17.26,lintel,ceiling);
    slab(b,LIME,11.984,16.858,westJamb,17.13,0,lintel);
    slab(b,LIME,eastJamb,16.858,18.016,17.13,0,lintel);
    slab(b,LIME,11.984,16.858,18.016,17.13,lintel,3.605);
    // Two 1.328 m returns, measured from the finished jambs (12.028 / 17.972).
    // Wrap the maple's stone around the end and across the cupboard.
    // Negative IDs let the contiguous wall and lintel share the courses
    // of the six separate slabs without adding geometry at every joint.
    const clad=(x,z,X,Z,y=0,Y=ceiling,r=0)=>slab(stone,SLATE,x,z,X,Z,y,Y,r,-1);
    plaster(9.125,17.14,10.62,18.95);
    slab(b,IRON,10.615,17.16,10.66,19.38,0,ceiling);
    for(let j=0;j<6;j++)
      slab(stone,SLATE,10.65,17.21,westWall,19.381,j*.74+.002,j*.74+.738,.003,j+.126);
    slab(b,IRON,9.147,18.95,10.53,18.958,0,ceiling);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)
      clad(9.15+.674*i,18.956,9.819+.674*i,18.982,j?2.98:.062,j?ceiling:2.976,.002);
    clad(10.493,18.94,10.655,19.381);
    clad(10.493,19.381,westWall,19.394,0,ceiling,.001);
    clad(9.127,18.94,9.182,25.756,2.971);
    clad(9.127,20.2,9.182,24.5,0,2.971);
    clad(9.127,25.7,9.182,25.756,0,2.971);
    // Wrap each timber lining around the face of the stone. Bridge the
    // 18 mm to the cupboard without reducing the original clear width.
    for(const [z,Z] of [[18.979,19.024],[20.175,20.215]])
      slab(wood,CEDAR,8.858,z,9.195,Z,0,2.954,.0015,19);
    slab(wood,CEDAR,8.858,18.979,9.195,20.215,2.954,2.986,.0015,19);
    // Concealed garage and powder doors. Shallow reveals and black levers.
    function flush(x,z,Z,side=1){
      const X=x+side*.02;
      b.box(IRON,x,1.49,(z+Z)/2,.046,2.98,Z-z);
      stone.box(SLATE,X+side*.01,1.497,(z+Z)/2,.048,2.95,Z-z-.014,.002,-1);
      const hx=X+side*.034,hz=z+.113;
      b.disc(IRON,hx,1.078,hz,.034,.023,EAST);
      b.disc(IRON,hx+.028*side,1.078,hz,.012,.064,EAST);
      b.box(IRON,hx+.064*side,1.078,hz+.054,.026,.027,.145,.004);
    }
    flush(9.115,24.5,25.7);
    // One continuous datum above the woven panel, cupboard and concealed door.
    const back=powder+.105;
    plaster(19.675,17.13,20.825,end);
    plaster(eastWall,17.226,19.675,niche);
    plaster(face,niche,19.675,end,3.455);
    plaster(face,end,back,24.17,3.455);
    plaster(face+.055,end,back,22.79,0,3.455);
    plaster(face+.055,23.79,back,24.127,0,3.455);
    plaster(back,end,20.81,20.57);
    plaster(back,24.055,20.81,24.265);
    plaster(face,24.17,back,24.265);
    plaster(20.765,20.38,20.84,25.81);
    // Inside of the entry. The exterior door and its handle keep the same pivot.
    const {west,east}=host.SerraEntryPlan;
    plaster(9.12,25.756,west-.003,25.82);
    plaster(east+.003,25.756,20.82,25.82);
    plaster(west-.04,25.756,east+.05,25.82,4.202);
    // A warm timber ceiling, planks perpendicular to the entrance axis.
    canopy(wood,lights);
    // A warm grazer for the stone, and a centreline aligned with the door.
    slab(b,IRON,10.695,17.25,10.823,19.383,4.32,4.36,.002);
    slab(lights,WARM,10.71,17.25,10.777,19.381,4.307,4.323,.002);
    // One 20 mm black rim around the gravel. Butt the ends against
    // the two long sides, including the exposed corner past the return.
    const x0=10.68,x1=11.67,z0=17.26,z1=19.766,rim=.02;
    slab(b,IRON,x0,z0,x1,z1,.007,.036,.002);
    for(const x of [x0,x1-rim]) slab(b,IRON,x,z0,x+rim,z1,.008,.068,.0015);
    for(const z of [z0,z1-rim]) slab(b,IRON,x0+rim,z,x1-rim,z+rim,.008,.068,.0015);
    slab(stone,CHIP,x0+rim,z0+rim,x1-rim,z1-rim,.014,.044,.001,-1);
  }

  // Branch construction is also shared with the salon and bedroom trees.
  // scale is how much the garden stretches the tree afterwards. The leaves are cut that much smaller, so a tree of six metres
  // carries leaves of seven centimetres like any other. (They grew with the tree, up to forty centimetres across.)
  function maple(b,compact,seed=7518,trained=false,scale=0){
    const forks=trained?[]:null;
    // A tree beyond glazing needs its branching outline, but full veins
    // would be subpixel. The room and courtyard trees keep their old mesh.
    const distant=compact==='distant';
    // 'court': a tree you walk past. Whole leaves and a round trunk, with the sparser crown of the distant one.
    const court=compact==='court',thin=distant||court;
    const real=scale>0&&!trained,own=random(seed+77);
    const rng=random(seed),rr=(a,b)=>a+(b-a)*rng();
    const vec=([x,y,z])=>V(x,y,z);
    const jitter=(a,b,c)=>V(rr(-a,a),rr(-b,b),rr(-c,c));
    const mix=(a,b,t)=>a.clone().lerp(b,t);
    const lengths=[.61,.81,.94,1,.95,.8,.59];
    function palmate(base,t,roll,r,id){
      const side=V(cos(t),0,-sin(t));
      const along=V(sin(t)*cos(roll),sin(roll),cos(t)*cos(roll));
      const n=new T.Vector3().crossVectors(along,side);
      // At rest the lower parts of the lobes fold down. Alternating
      // venation is part of the actual mesh, visible on the orbit.
      const j=b.p.length/3;
      function point(u,v,h,fold,s){
        const p=base.clone().addScaledVector(side,u*r).addScaledVector(along,v*r).addScaledVector(n,h*r);
        const N=n.clone().addScaledVector(side,fold).addScaledVector(along,.32*v).normalize();
        b.point(p.x,p.y,p.z,N.x,N.y,N.z,LEAF,id,s,v);
      }
      if(distant){
        point(0,-.153,0,0,0);
        for(let i=0;i<=10;i++){
          const a=(i-5)*.351,v=(i%2?1.321:.571)*(1-i*(i-10)*.009);
          point(v*sin(a),v*cos(a),-.124*v,(i-5)*.07,i%2);
          if(i)b.i.push(j,j+i,j+i+1);
        }
        return;
      }
      if(trained){
        // A Japanese maple leaf: seven lobes cut two thirds of the way in, each a long curved blade folded along its rib, the
        // point drawn out and hanging. (Four straight cuts a lobe stood here, and close by a leaf was a folded paper star.)
        const F=compact?[.44,.70]:[.36,.52,.68,.83],Q=F.length;
        point(0,-.12,0,0,0);
        const first=b.p.length/3;
        for(let i=0;i<=7;i++){
          const a=(i-3.5)*.492,l=Math.max(.05,.33-.080*abs(i-3.5));
          point(sin(a)*l,cos(a)*l,.020,0,.15);
          if(i===7)break;
          const m=a+.246,L=lengths[i]*rr(.95,1.04),s=sin(m),c=cos(m),sag=-rr(.085,.25)*L,at=b.p.length/3;
          for(let q=0;q<Q;q++){
            const f=F[q],w=.132*L*pow(sin(PI*pow(f,.92)),.80)*(q%2?1.10:.96),h=sag*f*f*(.35+.65*f);
            point(s*f*L-c*w,c*f*L+s*w,h-.034,-.36,0);
            point(s*f*L,c*f*L,h+.016*(1-f),0,1);
            point(s*f*L+c*w,c*f*L-s*w,h-.038,.36,0);
          }
          point(s*L,c*L,sag,.02,.96);
          const next=at+3*Q+1;
          b.i.push(j,at-1,at+1,j,at+1,next,at-1,at,at+1,at+1,at+2,next);
          for(let q=1;q<Q;q++){const u=at+3*q;b.i.push(u-3,u,u+1,u-3,u+1,u-2,u-2,u+1,u+2,u-2,u+2,u-1);}
          const u=at+3*Q;b.i.push(u-3,u,u-2,u-2,u,u-1);
        }
        return;
      }
      point(0,-.12,0,0,0);
      for(let i=0;i<=7;i++){
        const a=(i-3.5)*.492,l=Math.max(.055,.41-.104*abs(i-3.5));
        point(sin(a)*l,cos(a)*l,.025,-.17*sin(a),0);
        if(i===7)break;
        const m=a+.246,L=lengths[i]*rr(.95,1.04),s=sin(m),c=cos(m);
        const sag=-rr(.085,.25)*L;
        // Broader blades on the trained specimen. Keep each shoulder
        // inside the half-angle of its own lobe, even at the short ends.
        const reach=trained?.619:.56,half=trained?.126*L:.082;
        point(s*reach*L-c*half,c*reach*L+s*half,-.045,-.27,0);
        point(s*L,c*L,sag,.07,.96);
        point(s*reach*L+c*half,c*reach*L-s*half,-.055,.27,0);
        const off=j+1+4*i;
        for(let k=0;k<4;k++)b.i.push(j,off+k,off+k+1);
      }
    }
    // run: how far a limb travels inside the wood it grows from
    function twig(path,a,bottom,n=8,parent,run=0){
      const spline=new T.CatmullRomCurve3(path);
      const steps=trained&&!compact&&path.length>2&&n>6?path.length*(n>12?9:6):distant?(real&&path.length>3?path.length*3:path.length-1):real?(path.length>5?path.length*(court?12:8):path.length>3?(court?34:20):court&&n>5?12:5):path.length<4?4:(path.length*3);
      if(distant)n=Math.max(3,Math.ceil(n*(real?.75:.58)));
      else if(real&&n>8)n=n>12?(court?30:22):court?20:13;
      else if(court&&n>5)n=11;
      const whole=trained&&!compact;
      if(whole&&n>6)n=n>12?30:n>8?16:12;
      const tube=new T.TubeGeometry(spline,steps,1,n,false);
      const p=tube.attributes.position,N=tube.attributes.normal,reach_=real||trained?spline.getLength():1;
      const seed=rr(1,9);
      for(let i=0;i<=steps;i++){
        const u=i/steps,q=spline.getPointAt(u);
        let w=bottom+(a-bottom)*pow(1-u,1.22);
        // The collar: a limb swells where it leaves the trunk, and the trunk where it leaves the ground.
        if((real||whole)&&n>6)w*=1+(run?.08:parent?.34:.55)*Math.exp(-u*reach_/(a*(parent?1.5:2.6)))+.05*sin(u*reach_*(parent?21:9)+seed);
        // Every limb begins as a point inside the one that carries it, so no open end of a pipe can stand out of the bark.
        if((real||whole)&&parent)w*=run?.22+.78*T.MathUtils.smoothstep(u*reach_,0,run*1.9):.15+.85*sin(Math.min(1,u*reach_/(a*1.1))*PI/2);
        // (a shoot runs out into its bud, it is not sawn off)
        if(whole&&parent)w*=1-.80*pow(Math.max(0,(u-.84)/.16),1.6);
        for(let j=0;j<=n;j++){
          const k=i*(n+1)+j,t=j*PI*2/n;
          const r=w*(1+.078*cos(3*t+seed+u)+.035*sin(7*t-2*u));
          p.setXYZ(k,q.x+N.getX(k)*r,q.y+N.getY(k)*r,q.z+N.getZ(k)*r);
        }
      }
      // Metres along the limb, one turn around it. The bark follows both.
      const uv=tube.attributes.uv,reach=spline.getLength();
      // An indoor tree is still to be bent and joined, which counts on ends at 0 and 1. It scales its own later.
      if(!forks)for(let k=0;k<uv.count;k++)uv.setX(k,uv.getX(k)*reach);
      b.add(tube,BARK,seed,0,0,0);
      // Only the trained indoor tree needs the parent and ring positions
      // after the garden shear. No extra buffers in the outdoor instances.
      if(forks){
        const limb={first:b.p.length/3-p.count,sides:n,steps,parent,radius:a,reach};
        forks.push(limb);
        return limb;
      }
    }
    const root=V(10.807,.268,18.342);
    const leader=[root,V(10.776,.51,18.35),V(10.796,.732,18.39),V(10.984,1.052,18.404),
      V(11.062,1.218,18.355),V(10.94,1.474,18.331),V(10.881,1.745,18.263),
      V(10.94,1.923,18.242),V(10.884,2.171,18.285),V(10.951,2.425,18.307),V(10.843,2.758,18.295)];
    const trunk=twig(leader,.091,.009,15);
    for(let i=0;i<6;i++){
      const t=i*1.047;
      twig([leader[1],V(10.81+.087*cos(t),.369,18.34+.088*sin(t)),
        V(10.81+.29*cos(t),.263,18.34+.29*sin(t))],.046,.009,8,trunk);
    }
    // Lowest two limbs lean over the stone, the crown reaches into the light.
    const arms=[
      [3,[10.78,1.21,18.57],[10.62,1.48,18.68],[10.45,1.62,18.83],.33],
      [4,[11.29,1.476,18.27],[11.515,1.579,18.247],[11.92,1.751,18.15],.48],
      [4,[11.123,1.493,18.528],[11.252,1.6,18.73],[11.323,1.734,18.95],.33],
      [5,[10.65,1.686,18.317],[10.58,1.842,18.151],[10.491,1.938,17.854],.32],
      [6,[11.188,1.842,18.192],[11.395,2.036,18.081],[11.699,2.113,17.901],.4],
      [6,[10.635,1.876,18.412],[10.565,2.034,18.607],[10.46,2.073,18.888],.365],
      [7,[11.208,2.137,18.481],[11.5,2.18,18.566],[11.757,2.342,18.622],.49],
      [7,[10.817,2.065,18.056],[10.703,2.131,17.843],[10.654,2.287,17.642],.314],
      [8,[10.731,2.3,18.386],[10.573,2.475,18.457],[10.452,2.496,18.485],.346],
      [8,[11.017,2.294,18.602],[11.117,2.462,18.696],[11.061,2.48,18.88],.273],
      [9,[11.162,2.523,18.219],[11.306,2.65,18.063],[11.622,2.665,17.881],.372],
      [9,[10.814,2.577,18.318],[10.774,2.669,18.38],[10.766,2.783,18.422],.37]
    ];
    // The nearest point of a bending limb. A shoot was set on the straight line between two joints, so where the limb
    // bowed away its pointed foot hung in the air beside the bark.
    const along=path=>{const line=new T.CatmullRomCurve3(path).getPoints(48);return q=>{let best=line[0],d=9;for(const p of line){const e=p.distanceToSquared(q);if(e<d){d=e;best=p}}return best.clone();};};
    function spray(tip,pivot,width,tint,parent,seat){
      for(let i=0;i<(thin?5:7);i++){
        const a=2.39996*i+tint*12;
        const reach=width*sqrt((i+.65)/(thin?5:7));
        const end=tip.clone().add(V(cos(a)*reach,.161-.11*(reach/width)**2+rr(-.033,.078),sin(a)*reach*.79));
        end.x=Math.max(10.344,end.x);
        const start=mix(pivot,tip,.28+i*.09);
        const bend=mix(start,end,.61).add(jitter(.038,.023,.031));
        const spur=twig([seat(start),bend,end],.0058,.0018,5,parent);
        for(let j=0;j<4;j++){
          const t=a+j*2.411;
          const head=mix(bend,end,j*.323);
          const q=V(sin(t)*.094,rr(.038,.128),cos(t)*.094).add(head);
          if(!distant)twig([head,mix(head,q,.46).add(V(0,.014,0)),q],.002,.00056,3,spur);
          const hue=.43*tint+.31*rng()+.15*(q.y-1.6)+.11*j/3;
          if(real){
            // The leaves sit in flat layers around the end of the shoot, each turned to its own bit of sky.
            const close=!thin,count=Math.round((close?23:court?15:10)*Math.min(1.7,Math.max(1,scale/1.75))),big=(distant?1.45:1.06)*sqrt(Math.max(1,scale/1.75));
            // (The dice of the old, larger leaves are still thrown, so every bough stays where it was.)
            for(let k=0;k<5;k++){const skip=compact&&!court&&k===2;for(let l=0;l<(distant||skip?4:18);l++)rng();}
            const rr=(a,b)=>a+(b-a)*own();
            for(let k=0;k<count;k++){
              const theta=t+k*2.39996+rr(-.3,.3),far=.150*sqrt((k+.4)/count)*rr(.75,1.15);
              const base=mix(head,q,.35+.65*own()).add(V(sin(theta)*far,rr(-.018,.022)-.8*far*far,cos(theta)*far));
              host.SerraGarden.palm(b,LEAF,base,theta+rr(-.6,.6),rr(-.62,.30),big*rr(.036,.062)/scale,hue+.17*own()-.04,close||court&&k%3===0,own);
            }
            continue;
          }
          for(let k=0;k<5;k++){
            const theta=t+k*1.257+rr(-.22,.22);
            const base=q.clone().add(V(sin(theta)*.014,0,cos(theta)*.014));
            const roll=rr(-.47,.48)+.1*cos(a),size=rr(.058,.111);
            const val=hue+.125*rng();
            if(compact&&!court&&k===2)continue;
            if(trained){
              // A smaller, darker layer hangs below the two long outer blades.
              const mature=k===1||k===4;
              const incline=roll*1.33+(mature?.014:-.264);
              const length=size*(mature?1.09:.77)*(compact?1:.84);
              palmate(base,theta,incline,length,val+(mature?.086:-.14));
            }else palmate(base,theta,roll,size,val);
          }
        }
      }
    }
    for(const [i,u,v,w,r] of arms){
      const tip=vec(w),prev=vec(v);
      // (A limb leaves its trunk at a slant: it starts lower down, runs along inside and comes out as a fork.)
      const from=real?[mix(leader[i],leader[i-1],.62),mix(leader[i],vec(u),.20)]:[leader[i]];
      // (No limb is thicker than two thirds of the trunk where it leaves: the upper ones were, and swallowed it like a sleeve.)
      const girth=real?.009+.082*pow(1-i/10,1.22):1;
      const arm=twig([...from,vec(u),prev,tip],Math.min(.037-.0027*(i-3),.68*girth),.0055,9,trunk,real?from[0].distanceTo(from[1]):0);
      spray(tip,prev,r,rng(),arm,along([...from,vec(u),prev,tip]));
      const p=mix(vec(u),prev,.53),end=p.clone().add(jitter(.127,.048,.195)).add(V(0,.171,.027));
      const fork=twig([vec(u),p,end],.011,.003,6,arm);
      spray(end,p,r*.62,rng(),fork,along([vec(u),p,end]));
    }
    return forks;
  }

  // Rasterise the actual branches, lobes, stones and moss once in the
  // direction of the skylight. R is the topmost intercept, G a ceiling
  // projection and B a lower grazer towards the dark wall. The A channel
  // keeps the lower half metre of the terrain separate from the canopy.
  // No additional per-frame shadow pass.
  function occlusion(batches){
    const n=512,map=new Uint8Array(n*n*4),scale=n/6.4;
    for(const batch of batches){
      const {p,i}=batch;
      const xx=new Float32Array(p.length/3),yy=new Float32Array(xx.length),hh=new Float32Array(xx.length);
      for(let k=0;k<3;k++){
        for(let j=0;j<xx.length;j++){
          const x=p[3*j],h=p[3*j+1],z=p[3*j+2];
          xx[j]=k===0 ? (x+h*1.36-10.)*scale : k===1 ? (x-10.)*2.*scale : (z-17.+(x-10.70)*.42)*1.7*scale;
          yy[j]=k===0 ? (z+h*.92-16.)*scale : k===1 ? (z-17.)*2.*scale : (h-(x-10.70)*.47)*1.7*scale;
          hh[j]=Math.max(0,Math.min(255,(k===2 ? (x-10.70) : h)*75));
        }
        for(let j=0;j<i.length;j+=3){
          const a=i[j],b=i[j+1],c=i[j+2];
          const terrain=k===1 && (batch.a[4*a]===STONE||
            (batch.a[4*a]===MOSS && batch.a[4*a+1]>=0));
          const x0=xx[a],y0=yy[a],x1=xx[b],y1=yy[b],x2=xx[c],y2=yy[c];
          const xl=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),xh=Math.min(n-1,Math.floor(Math.max(x0,x1,x2)-.5));
          const yl=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),yh=Math.min(n-1,Math.floor(Math.max(y0,y1,y2)-.5));
          if(xl>xh||yl>yh)continue;
          const u=x1-x0,v=y1-y0,s=x2-x0,t=y2-y0,d=u*t-v*s;
          if(Math.abs(d)<.0001)continue;
          for(let y=yl;y<=yh;y++)for(let x=xl;x<=xh;x++){
            const e=x+.5-x0,f=y+.5-y0;
            const w1=(e*t-f*s)/d,w2=(f*u-e*v)/d,w0=1-w1-w2;
            if(w0<0||w1<0||w2<0)continue;
            const offset=4*(y*n+x)+k;
            const h=hh[a]*w0+hh[b]*w1+hh[c]*w2;
            if(h>map[offset])map[offset]=h;
            if(terrain)map[offset+2]=Math.max(map[offset+2],Math.min(255,h*6.8));
          }
        }
      }
    }
    const texture=new T.DataTexture(map,n,n);
    texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
    return texture;
  }

  // A small periodic, seeded scalar field. R is smooth cloud, G is the
  // smaller fracture scale, B is a sharp ridge and A supplies pores. The
  // same mip chain serves ink, cedar, slate, marble, moss and upholstery.
  function mineralField(){
    const N=512,rng=random(753712),pixels=new Uint8Array(N*N*4);
    const fields=[];
    for(let octave=0;octave<7;octave++){
      const s=8<<octave;
      const samples=new Float32Array(s*s);
      for(let i=0;i<s*s;i++)samples[i]=rng();
      function pick(x,y){return samples[(y&(s-1))*s+(x&(s-1))]}
      fields.push((x,y)=>{
        const u=x*(s/N),v=y*(s/N),i=u|0,j=v|0;
        const a=u-i,b=v-j,h=a*a*(3-2*a),k=b*b*(3-2*b);
        return ((1-h)*pick(i,j)+h*pick(i+1,j))*(1-k)+((1-h)*pick(i,j+1)+h*pick(i+1,j+1))*k;
      });
    }
    let j=0;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const a=fields[0](x,y),b=fields[1](x,y),c=fields[2](x,y),d=fields[3](x,y);
      const e=fields[4](x,y),f=fields[5](x,y),g=fields[6](x,y);
      pixels[j++]=255*(a*.55+b*.23+c*.117+d*.058+e*.028+f*.013+g*.004);
      pixels[j++]=255*(c*.39+d*.25+e*.18+f*.12+g*.06);
      pixels[j++]=255*(.46*abs(a*2-1)+.26*abs(b*2-1)+.14*abs(c*2-1)+.08*abs(d*2-1)+.06*abs(e*2-1));
      pixels[j++]=255*g;
    }
    const t=new T.DataTexture(pixels,N,N);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;
    t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
    return t;
  }
  const shaderVertex=`
    attribute vec4 stock;
    varying vec3 p,n;
    varying vec4 info,screen;
    void main(){
      info=stock;p=position;n=normal;
      screen=gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `;
  const sharedShader=`
    varying vec3 p,n;
    varying vec4 info;
    uniform sampler2D field,gardenDepth;
    uniform float cut,progress;
    ${host.SerraSurvey.field}
    ${host.SerraGrain}
    float hash(float a){return fract(sin(a*173.181+15.78)*317.285);}
    float sq(float x){return x*x;}
    float sat(float a){return clamp(a,0.,1.);}
    float spot(vec2 v){return exp(-dot(v,v));}
    vec4 f(vec2 uv){return texture2D(field,uv);}
    float ridge(float x,float w){
      float d=max(fwidth(x)*.7,.0001);
      return 1.-smoothstep(max(0.,w-d),w+d,abs(x));
    }
    float strip(float d,float width,float feather){
      return 1.-smoothstep(width-feather,width+feather,abs(d));
    }
    float S(float x){return smoothstep(0.,1.,x);}
    float contact(float gap,float falloff){
      return 1.-.37*exp(-max(0.,gap)*falloff);
    }
  `;
  const wallShader=`
    // One recessed spot against a wall: the cone meets the plaster in an arc, brightest just under its crown.
    float arc(float along,float off,float down){
      float r=length(vec2(along,off)),R=r*r+down*down;
      return (1.-smoothstep(.58,1.16,r/max(down,.02)))*off/(R*sqrt(R));
    }
    vec3 lime(vec3 N){
      float x=p.x,y=p.y,z=p.z;
      bool front=z<17.32;
      vec2 uv=vec2(front?x:z,y);
      vec4 q=f(uv*.712);
      float powder=.99+.085*(q.r-.5)+.104*(f(uv*2.36).g-.5)+.085*(q.a-.5);
      float d=max(.01,4.36-y);
      float across=abs(x-${lamps.axis.toFixed(2)});
      float along=z-${lamps.first};
      float nearest=clamp(floor(along/${lamps.pitch}+.5),0.,${(lamps.rows-1).toFixed(1)});
      float lightAxis=front?min(across,abs(across-${lamps.span})):abs(along-nearest*${lamps.pitch});
      float glow=0.;
      if(front){
        float off=clamp(${lamps.first.toFixed(2)}-z,.34,.9);
        for(int i=-1;i<2;i++)glow+=arc(x-${lamps.axis.toFixed(2)}-float(i)*${lamps.span.toFixed(2)},off,d);
        glow*=1.04;
      }else{
        float off=clamp(abs(abs(x-${lamps.axis.toFixed(2)})-${lamps.span.toFixed(2)}),.5,1.5);
        for(int i=0;i<${lamps.rows};i++)glow+=arc(z-${lamps.first.toFixed(2)}-float(i)*${lamps.pitch.toFixed(2)},off,d);
        glow*=off*off*1.75;
      }
      glow*=.92+.16*(tmNoise(uv*vec2(5.,2.3))-.5);
      vec3 col=vec3(${host.SerraSurvey.chalk})*mix(vec3(.922,.81,.687),vec3(.59,.498,.41),y*.224);
      col*=.80;col+=vec3(.76,.50,.285)*glow;
      // Trowel marks show only where the light rakes across them.
      float px=max(fwidth(uv.x),fwidth(uv.y));
      col*=1.+(.05+.09*min(1.,glow))*(tmNoise(uv*vec2(26.,61.)+4.*q.rb)-.5)*(1.-smoothstep(.004,.014,px))
        +.05*(tmNoise(uv*410.)-.5)*(1.-smoothstep(.0008,.0024,px));
      col+=vec3(.053,.048,.039)*exp(-abs(x-15.)*.28);
      col*=contact(min(y,d),6.5);
      if(front){
        col*=contact(4.30-abs(x-15.),6.);
        if(z<17.248)col*=.76+.24*abs(N.x);
        if(z>17.252){
          float sun=length(p.xy-vec2(18.755,3.77));
          col*=1.-.41*(1.-smoothstep(.21,.25,sun));
          float offsetX=x-${host.SerraEntryPlan.foyer.plinthX}-.414+.037*y;
          float side=strip(offsetX+.016*sin(6.*y),.127,.075)*S((1.417-y-offsetX*1.16)*8.);
          col*=1.-.318*side-.24*spot(vec2(offsetX*3.93,y*.97));
          // The rolled edges face the downlights at different angles.
          // Keep a narrow warm lip above the soft underside of each ripple.
          float rake=sat(N.y-.17*N.x);
          col*=1.+.43*N.y-.085*N.x-.11*(1.-N.z);
          col+=vec3(.48,.245,.09)*sq(rake)*(.32+.93*glow);
        }
      }else{
        col*=contact(min(abs(z-17.26),abs(z-25.76)),4.);
        if(x>19.22)col+=vec3(.109,.055,.018)*exp(-abs(z-18.075)*3.);
      }
      return col*powder;
    }
    vec3 timber(vec3 N,float k,float id,vec3 V){
      bool soffit=k<1.5;
      bool seat=k>2.5;
      bool end=abs(N.z)>.7;
      vec2 uv=soffit ? p.xz : seat ? vec2(p.z,p.x+p.y*.61) :
         abs(N.y)>.66 ? vec2(p.x,p.z) : vec2(p.y,end?p.x:p.z);
      // Seats are cut with the grain along the long edge. Warp the annual
      // rings in board coordinates, leaving a few clean cuts between knots.
      float board=(uv.y-${lamps.first})/${courseWidth}+.5;
      float course=soffit ? floor(board) : id;
      float seed=hash(course+3.);
      // Real boards come in lengths. Each one is another piece of the tree, a little lighter or darker than the next.
      float run=0.;
      if(soffit){run=(uv.x+3.6*hash(course+9.))/3.6;seed=hash(course*7.31+floor(run)*3.17+1.);}
      vec2 q=uv+vec2(seed*6.,seed*2.7);
      float arch=f(q*vec2(.174,.666)).r-.5;
      float lines=f(q*vec2(.363,2.776)).r-.5;
      q.y+=.041*arch+.007*lines;
      float grain=f(q*vec2(.193,5.9)).r;
      float tight=f(q*vec2(.473,16.9)).g;
      float reed=.71+grain*.44+tight*.18+.22*arch+.18*lines;
      // Tangential sawing produces a cathedral beside straight grain.
      float cutLine=soffit ? board : (uv.y+2.)/.28;
      float flip=mod(floor(cutLine),2.)*2.-1.;
      float along=uv.x-(soffit ? 10.6+hash(seed+4.75)*8.8 : .92+hash(seed+4.75)*2.55);
      float u=flip*(fract(cutLine)-.5)*(soffit ? .42 : 1.);
      float rings=sqrt(.16+sq(u+.34*arch)+.04*along*along)*19.+.85*lines;
      float fiber=abs(fract(rings+.5)-.5);
      float ringAA=sat(1.-fwidth(rings)*1.5);
      reed*=1.-.143*ringAA*ridge(fiber,.074)+.044*ringAA*ridge(fiber-.235,.061);
      float flutes=abs(fract(q.y*47.+arch*2.4+lines*1.4)-.5);
      reed*=1.-.084*ridge(flutes,.052)*sat(1.-fwidth(uv.y)*78.);
      vec2 figure=boardGrain(vec2(uv.x+31.*seed,uv.y+5.3*seed),seed);
      reed=mix(reed,.93+.22*(reed-.93),.45)*(1.+.95*figure.x);
      reed*=soffit?.80+.42*hash(seed*91.7):.95+.10*seed;
      if(soffit){
        float seam=abs(fract(board+.5)-.5)*${courseWidth};
        float blur=max(.001,fwidth(uv.y)*.47);
        float joint=(1.-smoothstep(.0005,.0027+blur,seam))*sat(.0039/blur);
        // Follow the plaster as it steps back beyond the garden and coat wall.
        float west=min(p.x-9.182,length(max(vec2(p.x-${host.SerraEntryPlan.foyer.westWall},p.z-19.394),vec2(0.))));
        float front=${host.SerraEntryPlan.foyer.niche}-p.z;
        float east=min(20.765-p.x,length(max(vec2(${host.SerraEntryPlan.foyer.face.toFixed(2)}-p.x,max(front,p.z-24.265)),vec2(0.))));
        east=min(east,length(max(vec2(${host.SerraEntryPlan.foyer.eastWall}-p.x,-front),vec2(0.))));
        float ao=contact(min(west,east),4.8);
        ao*=contact(.26+min(p.z-17.26,25.76-p.z),3.);
        ao*=contact(min(p.z-17.26,25.76-p.z),4.);
        float halo=.672+.296*spot((p.xz-vec2(15.3,18.3))*vec2(.28,.32));
        // A low satin sheen follows the fibres toward the bench. Keep the
        // adjacent courses distinct without a highlight across every joint.
        float sheen=sq(V.x)*(.61+.69*grain);
        vec3 c=vec3(.237,.085,.024)*halo;
        c+=vec3(.066,.009,.001)*sheen;
        c+=vec3(.443,.197,.06)*exp(-abs(p.x-10.67)*3.2)*S(19.35-p.z);
        c*=mix(vec3(1.07,.95,.84),vec3(.95,1.04,1.12),hash(seed*47.3));
        float butt=min(fract(run),1.-fract(run))*3.6,bw=max(.0009,fwidth(uv.x)*.6);
        joint=max(joint,(1.-smoothstep(.0,.0016+bw,butt))*sat(.0028/bw)*.8);
        return c*ao*reed*(1.-.79*joint);
      }
      vec3 color=vec3(.14,.068,.029)*(.84+.19*seed);
      return color*reed*(.75+.3*(1.-sat(p.y/4.36)));
    }
  `;
  const shadowShader=`
    float pinShadow(vec2 uv,float h){
      // Sixteen texels, each tested on its own and then blended with a smooth curve. Four blended heights gave the sun
      // patches on the floor stair-stepped edges.
      ivec2 most=textureSize(gardenDepth,0);
      vec2 q=uv*vec2(most)-.5,g=fract(q),r=1.-g,g2=g*g,g3=g2*g;
      ivec2 at=ivec2(floor(q));
      vec4 wx=vec4(r.x*r.x*r.x,3.*g3.x-6.*g2.x+4.,-3.*g3.x+3.*g2.x+3.*g.x+1.,g3.x)/6.;
      vec4 wy=vec4(r.y*r.y*r.y,3.*g3.y-6.*g2.y+4.,-3.*g3.y+3.*g2.y+3.*g.y+1.,g3.y)/6.;
      float t=h+.012,sum=0.;
      for(int j=0;j<4;j++)for(int i=0;i<4;i++)
        sum+=wx[i]*wy[j]*smoothstep(t,t+.122,texelFetch(gardenDepth,clamp(at+ivec2(i-1,j-1),ivec2(0),most-1),0).r);
      return sum;
    }
  `;
  // Shared with the living floor. The two rooms already use the same
  // procedural field. Keep the stone and the grout in plan coordinates.
  const limestone=`
    float slabHash(float a){return fract(sin(a*173.181+15.78)*317.285);}
    vec3 limestoneBase(vec2 uv,out vec4 a,out vec4 b,out vec4 c,
                       out float joint,out vec2 gap,out float fill){
      vec2 grid=(uv-vec2(15.,17.22))/vec2(1.18,1.45);
      vec2 block=floor(grid);
      float id=slabHash(dot(block,vec2(31.,41.)));
      vec2 q=mat2(.8,.6,-.6,.8)*uv;
      q+=vec2(2.1,.2)*id;
      a=f(q*.246);
      b=f(q*vec2(.541,1.14)+.253*a.rb);
      c=f(q*1.912+b.rr*.065);
      float diffuse=.914+.069*id+.124*(a.r-.5)+.19*(b.r-.5)+.194*(c.g-.5);
      float line=a.b*.53+.24*a.r+.19*b.r+.043*c.r;
      float vein=ridge(line-.472,.003)*S((b.g-.261)*2.34);
      float twig=ridge(line+.041*c.b-.516,.002)*S((c.g-.452)*4.);
      float bloom=ridge(b.b*.39+.61*b.r-.517,.015)*S((a.g-.42)*3.5);
      // Bedding and thin calcite threads belong to the individual slabs.
      vec4 bands=f(q*vec2(.315,1.47)+.12*b.rb+.032*c.rr);
      float seam=bands.r+.105*c.g+.083*bands.b;
      float grain=ridge(seam-.632,.012)*min(1.,.064/max(.001,fwidth(seam)));
      // Polished limestone: soft clouds, small pale fossils, hair veins, and a crystal grain that only shows up close.
      float px=max(length(fwidth(uv)),1e-5),near=1.-smoothstep(.0008,.0030,px);
      float shell=smoothstep(.74,.86,tmNoise(q*vec2(61.,104.)+3.*a.rb))*(1.-smoothstep(.003,.010,px));
      float hv=abs(tmNoise(q*2.7+1.9*tmNoise(q*4.3+id))-.5),hw=max(fwidth(hv),.0012);
      float hair=(1.-smoothstep(.0,.0035+hw,hv))*min(1.,.005/hw)*S((a.g-.40)*6.);
      fill=.070*(bands.b-.43)+.028*(c.g-.46)+.045*grain+.13*shell-.045*hair+.085*(tmNoise(uv*640.)-.5)*near;
      vec3 base=vec3(.361,.209,.125)*(diffuse+fill);
      base*=.89+.16*b.g+.14*(a.b-.32);
      base+=vec3(.026,.021,.018)*ridge(b.b*.6+c.g*.4-.37,.034);
      base*=1.-.07*vein-.05*twig+.24*bloom-.069*ridge(line-.472,.028);
      gap=abs(fract(grid+.5)-.5)*vec2(1.18,1.45);
      vec2 dx=max(vec2(.001),fwidth(uv));
      vec2 aa=1.-smoothstep(vec2(.0018)-dx*.68,vec2(.0018)+dx*.68,gap);
      joint=max(aa.x*sat(.008/dx.x),aa.y*sat(.008/dx.y));
      return base;
    }
  `;
  const floorShader=sharedShader+shadowShader+limestone+`
    // The light that comes through the maple lands as small round suns.
    // Each one is a picture of the sun, so it has no hard rim, and where many overlap they add up to a wash.
    float coins(vec2 q,float shade){
      float sum=0.;
      for(int layer=0;layer<2;layer++){
        vec2 g=q/(layer==0?.235:.131)+float(layer)*13.7,c=floor(g);
        for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
          vec2 o=c+vec2(float(i),float(j)),h=fract(sin(vec2(dot(o,vec2(127.1,311.7)),dot(o,vec2(269.5,183.3))))*43758.5);
          vec2 d=(g-o-.12-.76*h)*vec2(.86,1.12);
          float pick=fract(h.x*7.+h.y*3.),reach=mix(1.02,.34,shade)*(.62+.38*pick);
          sum+=(.35+.65*fract(pick*5.3))*(1.-smoothstep(reach-.30,reach+.26,length(d)));
        }
      }
      return 1.-exp(-1.25*sum);
    }
    uniform sampler2D polish;
    uniform float glint;
    varying vec4 screen;

    vec3 marble(vec3 V){
      vec2 uv=p.xz;
      vec4 a,b,c;
      vec2 gap;
      float joint,fill;
      vec3 base=limestoneBase(uv,a,b,c,joint,gap,fill);
      base*=.825+.153*spot((uv-vec2(15.,22.))*vec2(.31,.41));
      // The room reflected across the tile face, filtered by a small,
      // world-locked perturbation of the polished limestone.
      if(glint>.001){
        // Y is inverted here, after rasterization. Inverting projection
        // instead culls the sunlit face of each single-sided door.
        vec2 coord=.5+vec2(.5,-.5)*screen.xy/screen.w;
        float g=1.-sat(V.y);
        // Polished stone is flat to a hair. A slow swell from the grinding is all that bends the image.
        vec2 tooth=(b.rg-.5)*.0009+(a.rg-.5)*.0030;
        vec2 size=vec2(textureSize(polish,0));
        coord+=tooth*vec2(.86,-2.26)*sqrt(vec2(1.422,.703)*size.yx/size);
        float blur=.157+.73*(1.-g)+.34*b.g;
        vec3 sheen=textureLod(polish,coord,blur).rgb;
        sheen=mix(sheen,textureLod(polish,coord,blur+1.71).rgb,.24);
        float fresnel=(.19+.698*g*g)*glint*(.94+.16*(a.g-.5));
        // Keep a diffuse return under the polished surface. The mirror
        // carries the coloured light from the lacquer and the alcove.
        float value=dot(sheen,vec3(.213,.715,.072));
        float lacquer=S((sheen.r-sheen.g*1.67)/max(.02,sheen.r));
        float compression=(1.03+1.72*lacquer)/(1.+.67*value);
        vec3 reflection=sheen*compression*vec3(1.23,1.,.91);
        base=base*(1.-.818*fresnel)+reflection*fresnel;
        base*=1.+.74*fill;
      }
      base*=1.-joint*.69;
      base+=vec3(.028,.018,.016)*ridge(min(gap.x,gap.y)-.004,.001);
      // Daylight entering past the open leaf spills onto the entrance
      // slabs. The uninterrupted stone falls into shade below the seat.
      float spill=spot((uv-vec2(16.74,24.875))*vec2(.46,.587));
      base+=spill*vec3(.112,.044,.023);
      float borders=min(uv.x-9.16,25.79-uv.y);
      if(uv.y<24.18)borders=min(borders,19.00-uv.x);
      if(uv.x<12.||uv.x>18.)borders=min(borders,uv.y-17.235);
      float bed=length(max(vec2(0.),uv-vec2(11.642,19.746)));
      base*=contact(bed,6.)*contact(borders,3.5);
      base*=1.-.49*spot((uv-vec2(19.27,19.215))*vec2(3.6,.82));
      // Daylight through the high slot. Cross the slab grid at a shallow
      // diagonal, breaking up only where the canopy intercepts the beam.
      float x=uv.x-11.24;
      float d=uv.y-18.406-x*.606;
      vec2 samplePos=vec2(x,d);
      float soft=.017+.016*max(x,0.);
      float sun=strip(d,.284,soft)+.54*strip(d-.504,.091,soft)+.61*strip(d+1.183,.11,soft);
      float tree=f(samplePos*vec2(.207,.368)).r*.62+.38*f(samplePos*vec2(.63,.79)).g;
      float projected=pinShadow((uv-vec2(10.,16.))/6.4,.009);
      float open=smoothstep(.36,.60,tree);
      float leaves=(1.-.90*projected)*mix(.16+.84*coins(uv*1.18,.84-.40*open),1.,open*open);
      vec2 foliage=(uv-vec2(14.66,20.63))*vec2(.206,.273)+vec2(.421,.474);
      float breaks=smoothstep(.08,.616,textureLod(gardenDepth,foliage,.63).g);
      leaves*=1.-.80*breaks*spot((uv-vec2(14.37,20.6))*vec2(.419,.765));
      sun*=S((6.83-x)*.44)*S(x+1.6);
      base+=vec3(1.96,.684,.229)*leaves*sun;
      // Amber light grazing the lower foliage also catches the stone.
      base+=vec3(.517,.244,.074)*spot((uv-vec2(11.69,19.96))*vec2(1.55,1.78))*S(3.66*tree-1.294);
      base+=vec3(.354,.165,.065)*spot((uv-vec2(18.83,19.215))*vec2(1.49,.83));
      vec2 foot=abs(uv-vec2(${host.SerraEntryPlan.foyer.plinthX},${host.SerraEntryPlan.foyer.plinthZ}))-vec2(${host.SerraEntryPlan.foyer.footprints.plinth[2]/2},${host.SerraEntryPlan.foyer.footprints.plinth[3]/2});
      float footGap=length(max(foot,vec2(0.)));
      base*=contact(footGap,11.)*(1.-.51*exp(-footGap*90.));
      return base;
    }
    void main(){
      if(p.y>cut)discard;
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      gl_FragColor=surveySurface(marble(V),surveyFront(p-vec3(15.,.05,25.85),progress,13.));
    }
  `;
  const shaderFragment=sharedShader+wallShader+shadowShader+`
    uniform bool reflecting;
    ${host.SerraFoyerNiwa.shader}
    ${host.SerraFoyerJoinery.shader}
    ${host.SerraRelief.shader}
    void main(){
      if(p.y>cut)discard;
      float k=info.x,id=info.y;
      vec3 N=normalize(n);
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      vec3 color;
      if(k<.5) color=lime(N);
      else if(k<3.5)color=timber(N,k,id,V);
      else if(k<4.5)color=cleft(N,id);
      else if(k<5.5)color=vec3(.011,.009,.007)*(.93+.68*max(0.,N.y));
      else if(k<6.5)color=vec3(5.9,2.87,.83)*(id>.5 ? .91 : 1.);
      else if(k<13.5)color=botany(k,N,id,V);
      else if(k<14.5){
        float cup=smoothstep(4.,5.8,id);
        float rim=pow(1.-sat(dot(V,N)),3.);
        float gleam=pow(sat(dot(reflect(-V,N),normalize(vec3(.27,-.79,.51)))),16.);
        color=vec3(.007,.003,.001)+vec3(.078,.027,.005)*(.21*rim+gleam);
        color+=vec3(.151,.041,.009)*cup;
      }
      else if(k<15.5)color=lime(N);
      else if(k<16.5)color=copperSun(N,V);
      else if(k<17.5)color=ebony(N,V);
      else if(k<18.5)color=pedestal(N);
      else color=joinery(k,N,id,V);
      float front=surveyFront(p-vec3(15.,.05,25.85),progress,13.);
      gl_FragColor=reflecting ? vec4(mix(color,vec3(.652,.477,.361),smoothstep(-.45,.84,front)),1.)
                             : surveySurface(color,front);
    }
  `;
  // Both halves of the live pivot door share their
  // original geometries, materials and matrices. Leave the house beyond
  // the aperture the colour of the unscanned drawing.
  function polishedStone(root,tiles,uniforms,compact,entry){
    const stage=new T.Scene(), camera=new T.PerspectiveCamera();
    stage.background=new T.Color(.642,.484,.336);
    const room=new T.Group();
    room.position.copy(root.position);
    for(const mesh of root.children)room.add(mesh.clone());
    stage.add(room);
    // The unscanned salon is still on paper. Reflect that high-key shape
    // through the opening using the existing wall and upholstery buffers.
    // One target serves both sides of the sill. The upper tile fields
    // are coplanar. Keep the survey drawing in the foyer until the turn.
    const bounce=new T.Group(), onPaper=new T.Group();
    bounce.name='Upper deck | reflected';
    onPaper.name='Upper deck | drawing';
    room.add(bounce,onPaper);
    let common=null,gloss={value:0};
    let east;
    function linkSalon(salon,kitchen,dining,crossPane,cellar){
      common=salon;
      const u=salon.children[0].material.uniforms;
      u.tileImage.value=rt.texture;
      gloss=u.tileGloss;
      const {progress,kitchen:first,landing,uDining}=u;
      // Positive values clip at the reflecting plane in plan metres.
      const windowPass={value:0};
      const reflected={progress,first,landing,uDining,zone:{value:-1},windowPass};
      const paper=new T.ShaderMaterial({
        side:T.DoubleSide,vertexShader:shaderVertex,uniforms:reflected,
        fragmentShader:`
          varying vec4 info;
          varying vec3 p,n;
          uniform float progress,first,landing,uDining;
          uniform int zone;
          uniform float windowPass;
          ${host.SerraSurvey.field}
          ${host.SerraSurvey.openPlan}
          // Filtered radiance for the mirror camera. The visible batches
          // also carry the floor, so never sample tileImage in this pass.
          vec3 reflectedLight(int id,vec3 N){
            vec3 black=vec3(.012,.011,.010);
            vec3 wood=vec3(.32,.136,.056);
            vec3 flax=vec3(.593,.468,.337);
            float side=.73+.25*abs(N.x)+.12*N.y;
            if(zone==1){
              if(id==0)return wood*side;
              if(id==5)return vec3(2.7,1.94,1.27);
              if(id==6||id==13||id==9)return flax*side;
              if(id==2)return vec3(.087,.069,.055);
              return black;
            }
            if(zone==2){
              if(id==6)return vec3(2.16,1.38,.691);
              if(id==2||id==3)return vec3(.668,.449,.274)*side;
              if(id==5)return vec3(.309,.152,.057)*side;
              if(id<2||id==4||id==13)return vec3(.076,.037,.017)*side;
              if(id==10||id==11)return flax*side;
              if(id==14)return vec3(.098,.129,.041)*side;
              return black;
            }
            if(id==0)return flax*side;
            if(id==1)return wood*.76;
            if(id==2)return vec3(.331,.196,.122);
            if(id==3)return vec3(.03,.021,.018);
            if(id==4){
              vec2 uv=vec2(12.5-p.z,p.y-2.458);
              float x=uv.x;
              float ink=uv.y+.557-.229*x-.043*sin(x*1.659)-.067*pow(max(0.,x*.72),2.);
              float sun=smoothstep(1.13,1.18,length(uv-vec2(.898,.914)));
              vec3 leaf=mix(vec3(.48,.041,.014),vec3(.73,.341,.09),sun);
              return mix(black,leaf,smoothstep(.086,.12,abs(ink)-.052*cos(x*1.52)));
            }
            if(id==6)return vec3(3.9,1.02,.153)*(1.-smoothstep(.55,.95,p.y));
            if(id==7)return wood*(.76+.25*info.y);
            if(id==8||id==20)return info.y<1.||info.y>3.?vec3(.024,.031,.049):flax*side;
            if(id==9||id==15||id==16)return flax*.7;
            if(id==11||id==14)return wood*.28;
            if(id==12||id==13)return p.z>14.?vec3(.33,.03,.01):vec3(.085,.124,.028);
            if(id==17||id==22)return vec3(2.56,2.17,1.67);
            if(id==19)return vec3(1.44,1.21,.918)*(.54+.46*abs(N.z));
            if(id==23)return flax*smoothstep(.75,1.82,p.y);
            if(id==24)return vec3(1.19,1.1,1.026)*(.65+.4*smoothstep(.12,1.71,p.y));
            return black;
          }
          void main(){
            float k=info.x;
            vec3 N=normalize(n);
            if(zone>=0){
              if(windowPass>0. ? p.x>windowPass : p.y<.0091)discard;
              float d;
              if(p.x<9.17&&p.z<8.15)d=${host.SerraSurvey.front('landing','p','landing')};
              else if(p.z<8.)d=kitchenFront(p,progress,first,uDining);
              else d=${host.SerraSurvey.front('living','p','progress')};
              vec3 lit=reflectedLight(int(k+.5),N);
              vec3 drawing=vec3(.706,.606,.524)*(.82+.14*N.z);
              // Even unscanned room outlines carry value in the pane.
              // Leave colour to the parts already touched by the wave.
              if(windowPass>0.)drawing=vec3(.174+.39*min(1.,dot(lit,vec3(.21,.72,.07))));
              // Furniture that is still a drawing leaves no mark on the polished stone. (It printed a scratchy grey sofa and,
              // under the floor lamp, a brown ball that looked like a stain.)
              if(windowPass<=0.&&d>.5)discard;
              gl_FragColor=vec4(mix(lit,drawing,smoothstep(-.37,.55,d)),1.);
              return;
            }
            // A room that is still a drawing is one pale sheet, and that is all a polished floor can show of it: light, a
            // little less towards the back. (Its sofa, slats and light wells were mirrored in full colour while the room itself
            // stood there in ink, so the floor knew more than the wall above it.)
            if(p.y<.014||k>18.5&&k<19.5)discard;
            gl_FragColor=vec4(vec3(.80,.72,.63)*(.70+.16*smoothstep(4.,17.,p.z)),1.);
          }`
      });
      for(const mesh of salon.children)if(['Limestone and cedar','Hearth and three panels','Linen and light wells'].includes(mesh.name))
        onPaper.add(new T.Mesh(mesh.geometry,paper));
      // The wells need a ceiling at their real depth, otherwise they
      // appear as disconnected squares against the empty clear colour.
      const skylights=kitchen.getObjectByName('K1 | Skylights and pendant');
      onPaper.add(new T.Mesh(skylights.geometry,paper));
      // Share vertex buffers and one program. Each room has its own
      // material numbers. The reflected camera sees the same reveal.
      const mats=[salon,kitchen,dining].map((set,zone)=>{
        const mat=new T.ShaderMaterial({
          uniforms:{...reflected,zone:{value:zone}},side:T.DoubleSide,
          vertexShader:shaderVertex,fragmentShader:paper.fragmentShader
        });
        for(const mesh of set.children){
          if(!mesh.isMesh||mesh.name==='Tea and pine')continue;
          const proxy=new T.Mesh(mesh.geometry,mat);
          proxy.name=mesh.name;
          bounce.add(proxy);
        }
        return mat;
      });
      // The patio is still paper. Its four lights are structural
      // geometry in scene.js. Return their pale field and bronze bars.
      const lights=new Batch();
      lights.box(24,21,2.25,12.5,.03,4.41,8.2);
      for(let j=0;j<=4;j++)lights.box(5,21,2.25,8.4+j*2.05,.24,4.5,.06);
      for(const h of [.025,4.475])lights.box(5,21,h,12.5,.24,.05,8.2);
      bounce.add(lights.mesh(mats[0],'Bronze and paper'));
      east=host.SerraBay(salon,bounce,compact,crossPane,windowPass,cellar);
    }
    const doors=entry.leaves.map(m=>{
      const leaf=m.clone();
      leaf.matrixAutoUpdate=false;
      stage.add(leaf);
      return leaf;
    });
    // Return the jamb, canopy and sill at the open end of the hall.
    const facade=entry.walls.clone();
    facade.matrixAutoUpdate=false;
    stage.add(facade);
    const size=compact?384:1152,short=Math.round(size*.703);
    const rt=new T.WebGLRenderTarget(size,short,{
      type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
    });
    const glint={value:0};
    const floor=new T.ShaderMaterial({
      name:'Foyer | mirror polished stone',
      uniforms:{...uniforms,polish:{value:rt.texture},glint},
      vertexShader:shaderVertex,
      fragmentShader:floorShader
    });
    root.add(tiles.mesh(floor,'Bookmatched limestone'));
    const flip=new T.Matrix4().makeScale(1,-1,1).setPosition(0,.018,0);
    const unflip=new T.Matrix4().makeScale(1,-1,1);
    const previous=new T.Matrix4(), lastProjection=new T.Matrix4();
    camera.matrixAutoUpdate=false;
    let lastPhase=-1,lastScroll=-1;
    function reflect({renderer,camera:eye},s){
      const ease=host.SerraLens.ease;
      if(east)east(renderer,eye,s);
      glint.value=ease(s,343,365)*(1-ease(s,479,499))+ease(s,579,610)*(1-ease(s,700,735));
      gloss.value=common?.visible ? ease(s,735,768)*(1-ease(s,1199,1220))+
        ease(s,1349,1370)*(1-ease(s,1396,1421))+
        ease(s,1523,1556)*(1-ease(s,1644,1705)) : 0;
      if((!root.visible||glint.value<.001)&&gloss.value<.001)return;
      if(previous.equals(eye.matrixWorld)&&lastProjection.equals(eye.projectionMatrix)&&
        lastPhase===uniforms.progress.value&&lastScroll===s)return;
      lastScroll=s;
      bounce.visible=gloss.value>=.001;
      onPaper.visible=!bounce.visible;
      lastPhase=uniforms.progress.value;
      // Spend the same number of texels in either orientation.
      const portrait=Math.abs(eye.projectionMatrix.elements[0])>Math.abs(eye.projectionMatrix.elements[5]);
      if((rt.height>rt.width)!==portrait)
        rt.setSize(portrait?short:size,portrait?size:short);
      previous.copy(eye.matrixWorld);
      lastProjection.copy(eye.projectionMatrix);
      camera.matrix.copy(flip).multiply(eye.matrixWorld).multiply(unflip);
      camera.updateMatrixWorld(true);
      camera.projectionMatrix.copy(eye.projectionMatrix);
      // The plumb lens shifts the principal point by as much as a
      // quarter of the frame at the turn. Reflect the shift too, before
      // the -Y lookup. Keep the focal length and winding unchanged.
      camera.projectionMatrix.elements[9]*=-1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      entry.root.updateMatrixWorld(true);
      doors.forEach((leaf,i)=>leaf.matrix.copy(entry.leaves[i].matrixWorld));
      facade.matrix.copy(entry.walls.matrixWorld);
      const old=renderer.getRenderTarget();
      try{
        uniforms.reflecting.value=true;
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(stage,camera);
      }finally{
        uniforms.reflecting.value=false;
        renderer.setRenderTarget(old);
      }
    }
    function warm(renderer){
      const old=renderer.getRenderTarget(),was=[];
      stage.traverse(o=>{was.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false});
      renderer.setRenderTarget(rt);renderer.render(stage,camera);renderer.setRenderTarget(old);
      was.forEach(([o,v,c])=>{o.visible=v;o.frustumCulled=c});
    }
    return {reflect,linkSalon,warm};
  }
  function create(RU,compact,entry){
    const root=new T.Group();
    root.name='Foyer | stone and maple';root.position.set(-30,0,-24);
    const uniforms={reflecting:{value:false},field:{value:mineralField()},cut:RU.uCutY,progress:{value:1}};
    const surface=new T.ShaderMaterial({
      name:'Foyer | mineral, wood and foliage',uniforms,
      vertexShader:shaderVertex,fragmentShader:shaderFragment,side:T.DoubleSide
    });
    const walls=new Batch(),stone=new Batch(),wood=new Batch(),details=new Batch(),court=new Batch(),tree=new Batch();
    const tiles=new Batch();
    buildShell(walls,stone,wood,details,tiles);
    host.SerraFoyerJoinery.build(wood,details);
    host.SerraRelief.build(walls,compact);
    host.SerraFoyerNiwa.build(court,tree,compact);
    uniforms.gardenDepth={value:occlusion([tree,court])};
    for(const [g,name] of [[walls,'Water in relief'],[stone,'Honed marble and slate'],[wood,'Cedar canopy and oak joinery'],
      [details,'Woven bench and pin lights'],[court,'Tsukiyama'],[tree,'Acer palmatum']]){
      const mesh=g.mesh(surface,name);
      root.add(mesh);
    }
    const polished=polishedStone(root,tiles,uniforms,compact,entry);
    // Living moss on the cushions. Added after the mirror took its copy, a reflection has no use for shoots.
    const cushions=root.children.find(m=>m.name==='Tsukiyama');
    const pile=host.SerraPile.grow(cushions,{kinds:[12],varying:'info',low:compact,rise:.0105,cell:.0037});
    if(pile)root.add(pile);
    return {root,...polished,update(s,inside){
      uniforms.progress.value=inside;
      root.visible=s>=281;
    }};
  }
  host.SerraFoyer={create,maple,limestone};
})(globalThis);
