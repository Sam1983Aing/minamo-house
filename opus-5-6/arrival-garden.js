// Silhouettes near the threshold need to hold up at walking height. Curved
// tapered limbs, pointed folded leaves, pine shoots and individual blades.
// Seed by specimen so a botanical edit never rearranges the rest of the site.
(function(host){
  'use strict';
  const T=host.THREE, V=T.Vector3;
  const {sin,cos,PI,sqrt,abs,max,min}=Math,TAU=2*PI;
  const forward=new V(0,0,1),up=new V(0,1,0);
  const blend=(a,b,t)=>a.clone().lerp(b,t);
  const offset=(a,x,y,z)=>new V(a.x+x,a.y+y,a.z+z);
  const polar=(p,a,d,h)=>offset(p,cos(a)*d,h,sin(a)*d);
  function grow(Batch,random){
    const garden=[];
    let b,rand;
    const signed=()=>rand()*2-1;
    const start=seed=>{b=new Batch();rand=random(seed)};
    const flush=name=>garden.push(b.buffers(name));
    function point(p,n,k,t,u,v){
      b.point(p.x,p.y,p.z,n.x,n.y,n.z,k,t,u,v);
    }
    function quad(i,j,k,l){b.i.push(i,j,k,k,j,l)}
    // Parallel transport the basis as the trunk bends. UV distance runs along
    // the wood, so the birch lenticels stay transverse on every curved fork.
    function stem(nodes,widths,kind=10,sides=7,id=rand()){
      if(sides>=7){
        const sections=nodes.length-1;
        const path=new T.CatmullRomCurve3(nodes);
        nodes=path.getPoints(4*sections);
        const radii=widths;
        widths=nodes.map((_,j)=>{
          const t=j*.25,i=Math.min(sections-1,Math.floor(t));
          return (radii[i]*(1-t+i)+radii[i+1]*(t-i))*(1+.031*sin(2.13*j+id));
        });
      }
      const x=new V(),z=new V(),v=new V(),p=new V(),d=new V();
      let arc=0;
      for(let i=0;i<nodes.length;i++){
        const last=nodes[max(i-1,0)],next=nodes[min(i+1,nodes.length-1)];
        d.subVectors(next,last).normalize();
        if(i===0)x.crossVectors(d,abs(d.z)>.93?up:forward).normalize();
        z.crossVectors(d,x).normalize();
        x.crossVectors(z,d).normalize();
        arc+=nodes[i].distanceTo(last);
        const j=b.p.length/3;
        for(let l=0;l<=sides;l++){
          const a=TAU*l/sides;
          v.copy(x).multiplyScalar(cos(a)).addScaledVector(z,sin(a));
          const r=widths[i]*(1+.052*cos(a*3+id*51.)+.031*sin(a*5+2.25*arc));
          p.copy(nodes[i]).addScaledVector(v,r);
          point(p,v,kind,id,l/sides,arc);
          const m=j+l;
          if(i&&l<sides)quad(m-sides-1,m-sides,m,m+1);
        }
      }
    }
    function branch(a,c,w,q,type,curve=.11,sides=6){
      const mid=blend(a,c,.44);mid.y+=curve;mid.z+=curve*signed()*.57;
      stem([a,mid,c],[w,(w+q)*.555,q],type,sides);
      return mid;
    }
    // A birch leaf: a short round base, widest a third of the way up, then drawn out to a point. The blade arches along
    // its rib and each half curls its own way, so the light runs across it instead of filling one flat facet.
    const BLADE=[[.09,.60],[.32,1.],[.64,.70]];
    function leaf(p,a,length,slope,id,type=12,R=rand){
      const i=b.p.length/3, dx=cos(a),dz=sin(a), roll=(R()*2-1)*.8;
      const w=length*(.150+.128*R()),L=length*.92;
      const normal=new V(-dx*slope-dz*roll,1,-dz*slope+dx*roll).normalize(),n=new V();
      const put=(t,side,wide)=>{
        const rise=L*(slope*t+.30*t*(1.-t))+(side?w*wide*(.25+side*roll):0);
        n.set(normal.x+dz*side*.42,normal.y,normal.z-dx*side*.42).normalize();
        point(offset(p,dx*L*t+dz*w*wide*side,rise,dz*L*t-dx*w*wide*side),n,type,id,.5-.5*side*wide,t);
      };
      put(0,0,0);put(.42,0,0);put(1,0,0);
      for(const side of [1,-1])for(const [t,wide] of BLADE)put(t,side,wide);
      for(const [o,flip] of [[3,0],[6,1]])
        for(const [x,y,z] of [[0,o,1],[o,o+1,1],[o+1,o+2,1],[o+2,2,1]])flip?b.i.push(i+x,i+z,i+y):b.i.push(i+x,i+y,i+z);
    }
    // Leaves added between the first ones draw from their own numbers, so the branches keep growing where they did.
    const extra=random(90417);
    function spray(p,a,size,tint){
      const q=polar(p,a,size,size*(.22+.36*signed()));
      const mid=branch(p,q,.0041,.0018,11,size*.14,3);
      for(let j=0;j<9;j++){
        const t=.035+j*.113, start=t<.44?blend(p,mid,t/.44):blend(mid,q,(t-.44)/.56);
        const direction=a+((j%2)?1:-1)*(.45+rand()*.96);
        leaf(start,direction,(.074+rand()*.052)*(.83+.23*t),.28+signed()*.57,tint+.2*signed());
      }
      leaf(q,a,.098,signed()*.58,tint);
      for(let j=0;j<7;j++){
        const t=.12+j*.128,start=t<.44?blend(p,mid,t/.44):blend(mid,q,(t-.44)/.56);
        leaf(start,a+((j%2)?-1:1)*(.55+extra()*.9),.060+extra()*.050,.1+(extra()*2-1)*.7,tint+.2*(extra()*2-1),12,extra);
      }
    }
    function fan(org,a,len,h,brightness){
      const tip=polar(org,a,len,h);
      const mid=branch(org,tip,.013,.004,11,-.078*len,4);
      for(let i=0;i<7;i++){
        const t=.24+.118*i;
        const pos=t<.44?blend(org,mid,t/.44):blend(mid,tip,(t-.44)/.56);
        spray(pos,a+((i%2)?1:-1)*(.35+rand()*.92),.175+.24*rand(),brightness+signed()*.2);
      }
    }
    // The last stretch of a bough. Its fans start where chance puts them, and now and then a tip stood bare in the sky.
    function crown(from,tip,az,brightness){
      const pick=()=>brightness+.2*(extra()*2-1);
      for(let j=0;j<6;j++){
        const p=blend(from,tip,.34+.128*j),a=az+(j%2?1:-1)*(.5+extra()*.7),len=.21-.021*j+extra()*.05;
        const q=polar(p,a,len,len*(.25+.5*extra())),mid=blend(p,q,.5);mid.y+=len*.10;
        stem([p,mid,q],[.0030,.0021,.0012],11,3,.4+.1*j);
        for(let k=0;k<6;k++)leaf(blend(p,q,.22+.13*k),a+(k%2?1:-1)*(.5+extra()*.7),.062+extra()*.046,.15+(extra()*2-1)*.6,pick(),12,extra);
        leaf(q,a,.088,(extra()*2-1)*.5,pick(),12,extra);
      }
      for(let k=0;k<4;k++)leaf(tip,az+(k-1.5)*.62,.075+extra()*.03,.35+(extra()*2-1)*.4,pick(),12,extra);
    }
    function bough(origin,tip,r,brightness,branches){
      const vec=tip.clone().sub(origin),az=Math.atan2(vec.z,vec.x);
      const end=blend(origin,tip,.73),elbow=blend(origin,end,.53);
      elbow.y-=r*2;elbow.z+=signed()*r;
      stem([origin,elbow,end,tip],[r,r*.68,r*.368,.0024],r>.029?10:11,7);
      crown(end,tip,az,brightness);
      for(let i=0;i<branches;i++){
        const root=blend(i===0?elbow:end,tip,i===0?.29:rand());
        fan(root,az+(i===0?-1:i===1?1:signed())*(.61+rand()),.37+.435*rand(),.11+.42*rand(),brightness);
      }
    }
    function birch(nodes,r,seed,density){
      const pts=nodes.map(p=>new V(...p));
      stem(pts,pts.map((_,i)=>r*[1.4,1.02,.84,.71,.565,.45,.34,.195][i]),10,14,seed);
      for(let j=2;j<pts.length;j++){
        const angle=seed*43+j*2.3999;
        const tip=polar(pts[j],angle,.49+.47*rand(),.5+.64*rand());
        bough(pts[j],tip,r*(.38-.016*j),.43+.38*rand(),density);
        if(j>4)bough(pts[j],polar(pts[j],angle+2.6,.4+.4*rand(),.28+rand()*.78),r*.203,.47+.52*rand(),density-1);
      }
    }
    start(8703);
    birch([[-4.38,.08,4.57],[-4.36,.46,4.54],[-4.22,1.28,4.47],[-4.13,1.95,4.41],
      [-3.86,2.89,4.28],[-3.71,3.77,4.31],[-3.50,4.4,4.25],[-3.23,5.47,4.24]],.094,.31,4);
    birch([[-4.31,.03,4.61],[-4.19,.54,4.62],[-3.97,1.26,4.6],[-3.76,2.25,4.57],
      [-3.56,2.86,4.56],[-3.41,3.64,4.47],[-3.17,4.35,4.37],[-2.79,5.2,4.24]],.063,.64,3);
    birch([[-3.95,.08,3.26],[-3.89,.56,3.21],[-3.74,1.28,3.2],[-3.6,1.86,3.22],
      [-3.44,2.56,3.28],[-3.21,3.11,3.22],[-3.08,3.75,3.14],[-2.9,4.44,3.11]],.061,.73,3);
    birch([[-4.56,.02,4.68],[-4.63,.57,4.64],[-4.65,1.45,4.68],[-4.85,2.27,4.8],
      [-5.11,3.04,4.8],[-5.23,3.59,4.73],[-5.21,4.44,4.65],[-5.12,5.06,4.66]],.071,.44,3);
    for(let j=0;j<4;j++)bough(new V(-4.68,1.46+j*.37,3.16),new V(-4.55+j*.37,2.43+j*.414,3.39),.023,.72,4);
    // Short backlit branches leaning into the top of the view.
    startUnderstory();
    flush('Four silver birches');
    function startUnderstory(){
      for(let i=0;i<7;i++){
        const knee=i%2?new V(-3.71,3.77,4.31):new V(-3.86,2.89,4.28);
        rand();rand(); // keep the spray distribution stable as we adjust attachment points
        const end=new V(-4.41+rand()*1.32,3.88+.34*rand(),4.62+.54*rand());
        bough(knee,end,.038,.68,4);
      }
      const above=new V(-3.47,4.47,4.24);
      bough(above,new V(-1.759,4.096,4.389),.023,.56,4);
      bough(above,new V(-2.41,3.84,4.13),.027,.61,5);
      for(let i=0;i<5;i++){
        const x=-4.8-.58*rand(),z=1.1+i*.97;
        // Shoots along the garage grow toward the light in the path.
        const t=new V(x,.17,z),end=offset(t,.24*rand(),1.58+rand()*1.49,.11*rand());
        branch(t,end,.046,.022,11,.06,7);
        for(let j=0;j<5;j++){
          const p=blend(t,end,.18+.161*j);
          const q=polar(p,1.34*sin(2.4*i+1.35*j),.39+.31*rand(),.21+rand()*.287);
          bough(p,q,.018,.18+.29*rand(),2);
        }
      }
    }

    // Each pine pad is a flattened irregular fan on its own supporting limb.
    // Individual pairs of needles have different lengths on either side.
    // A shoot of a black pine is a bottle brush: stiff straight needles in pairs, the lowest pair standing square to the
    // shoot, the last ones closing round the bud. All of them pointing at the sky made a lawn of it.
    const brush=random(5521),A=new V(),B=new V(),C=new V(),D=new V();
    function needles(p,size,light,count,out){
      const id=light+.25*signed();
      for(let j=0;j<count*3;j++)rand();      // the dice of the first brushes, so every limb after them grows where it did
      A.set(out.x*(.35+.5*brush())+.5*(brush()-.5),.95,out.z*(.35+.5*brush())+.5*(brush()-.5)).normalize();
      B.crossVectors(A,forward).normalize();C.crossVectors(A,B);
      const n=count*2,run=size*.34;
      for(let j=0;j<n;j++){
        const t=(j+.6*brush())/n,open=1.62-1.34*t*t+.16*(brush()-.5),turn=j*2.39996+.5*brush(),l=size*(.50+.20*brush())*(1.-.16*t);
        for(let q=0;q<2;q++){
          const a=turn+(q?.13:-.13)*(.6+brush()),s=sin(open),c=cos(open),e=cos(a),f=sin(a);
          D.set(0,0,0).addScaledVector(A,c).addScaledVector(B,s*e).addScaledVector(C,s*f);
          D.y+=.05;D.normalize();
          // the blade lies across the line of sight as often as not: its width runs round the shoot
          const sx=B.x*-f+C.x*e,sy=B.y*-f+C.y*e,sz=B.z*-f+C.z*e,w=.00125+.0011*brush();
          const x=p.x+A.x*run*(t-.55),y=p.y+A.y*run*(t-.55),z=p.z+A.z*run*(t-.55),at=b.p.length/3,own=id+.13*(brush()*2-1)+.16*t;
          b.point(x-sx*w,y-sy*w,z-sz*w,D.x,max(D.y,.05)+.12,D.z,13,own,0,0);
          b.point(x+sx*w,y+sy*w,z+sz*w,D.x,max(D.y,.05)+.12,D.z,13,own,1,0);
          b.point(x+D.x*l,y+D.y*l,z+D.z*l,D.x,max(D.y,.05)+.12,D.z,13,own,.5,1);
          b.i.push(at,at+1,at+2);
        }
      }
    }
    function sq(x){return x*x}
    function pad(origin,coords,rw,rd,size,tint,girth=1){
      const p=new V(...coords);
      const elbow=blend(origin,p,.42);
      elbow.y-=.123;elbow.z+=signed()*.143;
      // A limb never leaves the trunk thicker than the trunk is there. (At the very top it made a brown knob.)
      const own=min(size*.46,girth*.88);
      stem([origin,elbow,p],[own,min(size*.27,own*.72),size*.056],11,8);
      const count=Math.round(19*rw+5);
      for(let j=0;j<count;j++){
        const a=TAU*j/count+.21*signed();
        const d=.64+.39*rand(),l=cos(a)*rw*d,m=sin(a)*rd*d;
        const tip=offset(p,l,.019+.21*rand(),m);
        const outward=new V(tip.x-p.x,0,tip.z-p.z).normalize();
        const joint=blend(p,tip,.61);joint.y-=.005+rand()*.08;joint.z+=.071*signed();
        stem([p,joint,tip],[.0155,.0105,.0055],11,5);
        for(let k=0;k<11;k++){
          const t=.025+.097*k;
          // (the twig bends at its joint, so the shoot starts from the bend and not from the straight line)
          const on=t<.61?blend(p,joint,t/.61):blend(joint,tip,(t-.61)/.39),shoot=offset(on,0,0,0);
          shoot.y+=.015+.073*(1.-t*t)+.055*signed();
          shoot.x+=.054*signed();shoot.z+=.074*signed();
          // Every tuft sits on a short brown shoot of its own.
          const at=b.p.length/3;
          b.point(on.x-.0042,on.y-.004,on.z,0,.3,1,11,.4,0,0);b.point(on.x+.0042,on.y-.004,on.z,0,.3,1,11,.4,0,.5);
          b.point(shoot.x,shoot.y+.03,shoot.z,0,.3,1,11,.4,.1,0);b.point(on.x,on.y-.004,on.z+.0042,1,.3,0,11,.4,0,0);
          b.i.push(at,at+1,at+2,at+1,at+3,at+2,at+3,at,at+2);
          needles(shoot,size*(1.08+.21*signed()),tint+.19*(1.-t),12,outward);
        }
      }
    }
    start(17176);
    const stemPts=[[4.66,.08,4.3],[4.48,.49,4.32],[4.23,.77,4.4],[4.18,1.16,4.27],
      [4.35,1.47,4.23],[4.18,1.84,4.24],[4.24,2.21,4.31],[4.13,2.76,4.45],
      [4.31,3.21,4.53],[4.15,3.72,4.48],[4.07,4.12,4.38],[4.17,4.62,4.35]].map(p=>new V(...p));
    const girths=[.24,.169,.136,.122,.102,.088,.079,.064,.053,.042,.032,.008];
    stem(stemPts,girths,11,30,8.+rand());
    const tier=(root,p,w,d,h=.168,color=.52)=>pad(stemPts[root],p,w,d,h,color,max(girths[root],.02));
    tier(2,[5.014,1.30,4.08],.88,.58,.16,.37);
    tier(3,[3.57,1.18,4.34],.69,.63,.17,.48);
    tier(3,[2.73,1.398,4.43],.68,.51,.15,.66);
    tier(4,[3.15,1.49,4.61],.73,.59,.17,.62);
    tier(4,[4.19,1.55,4.5],.71,.63,.17,.46);
    tier(5,[5.23,1.83,4.31],.95,.58,.18,.62);
    tier(5,[3.94,2.07,4.15],.79,.61,.17,.42);
    tier(6,[3.39,2.21,4.47],.75,.61,.175,.66);
    tier(6,[4.07,2.41,4.84],.71,.5,.16,.57);
    tier(7,[4.73,2.82,4.22],.77,.54,.17,.46);
    tier(7,[3.74,2.96,4.53],.64,.69,.167,.72);
    tier(8,[4.07,3.19,4.46],.86,.71,.162,.63);
    tier(9,[4.32,3.83,4.18],.88,.74,.161,.47);
    tier(10,[3.54,4.28,4.57],.71,.53,.18,.62);
    tier(11,[4.23,4.61,4.6],.81,.67,.18,.73);
    tier(3,[3.67,1.35,4.95],.87,.44,.176,.44);
    tier(5,[4.15,1.67,5.08],.65,.54,.166,.44);
    tier(7,[4.89,2.61,4.7],.96,.71,.162,.49);
    tier(7,[4.45,2.81,3.89],.83,.67,.18,.59);
    tier(9,[4.71,3.59,4.13],.68,.57,.17,.39);
    tier(9,[4.11,3.62,4.66],.61,.58,.153,.46);
    flush('Black pine | trained boughs');

    // A broken edge of mounded moss, lit by low grazing light, is softer than
    // a cutout of the plan. The stone bodies continue below the gravel.
    // Average the normals of duplicate UV seam vertices. The crown of
    // a sphere is a fan of coincident points and needs one normal too.
    function smoothCap(geo){
      geo.computeVertexNormals();
      const {widthSegments:n,heightSegments:m}=geo.parameters;
      const a=geo.attributes.normal,v=new V(),w=new V();
      for(let j=1;j<=m;j++){
        const k=j*(n+1);
        v.fromBufferAttribute(a,k).add(w.fromBufferAttribute(a,k+n)).normalize();
        for(const i of [k,k+n])a.setXYZ(i,v.x,v.y,v.z);
      }
      v.set(0,0,0);
      for(let i=0;i<=n;i++)v.add(w.fromBufferAttribute(a,i));
      v.normalize();
      for(let i=0;i<=n;i++)a.setXYZ(i,v.x,v.y,v.z);
    }
    function hummock(x,z,rx,rz,rise,seed){
      const geo=new T.SphereGeometry(1,rx>.8?44:26,rx>.8?13:9,0,TAU,0,PI*.61);
      const p=geo.attributes.position,s=seed*53.42;
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),u=p.getY(j),c=p.getZ(j);
        const ripple=(sin(5*a+s)*cos(c*4.34-s*.34)+.65*sin(u*7.82+c*5.42+a*6.91+s))*.071;
        const r=1+ripple+.018*sin((c-a)*15.+s);
        const v=u<0?u:.22*u+.78*u*u;
        const rim=1.113-.205*u;
        p.setXYZ(j,a*r*rx*rim,v*rise*r,c*r*rz*rim);
      }
      // The western planting strip ends at the garage return. Fold
      // the last few centimetres under the gravel at the footing.
      if(x-rx*1.4< -5.8)for(let i=0;i<p.count;i++){
        const X=x+p.getX(i),Z=z+p.getZ(i);
        const d=max(X+5.84,Z-6.51);
        if(d<.34)p.setY(i,min(p.getY(i),d*.58+.008));
      }
      smoothCap(geo);
      b.add(geo,14,seed,x,-.027,z);
    }
    // Start below grade. Intersect the granite with a tilted crown and
    // several bedding planes before weathering the shoulders of the stone.
    function granite(x,z,rx,rz,rise,seed,base=.009,tint=seed,bed){
      const large=rx>.31, s=seed*53.42;
      const geo=new T.SphereGeometry(1,large?60:24,large?32:12,0,TAU,0,PI*.64);
      const p=geo.attributes.position;
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),u=p.getY(j),c=p.getZ(j);
        const d=a*cos(s)-c*sin(s),e=a*sin(s)+c*cos(s);
        // Blend the planes of the stone over a short erosion radius.
        // The longest axes and the tilt of its bedding stay intact.
        let bound=.877;
        for(const plane of [d*.92+u*.84,-d*1.03+u*.49,e*.94+u*.94,-e*1.02+u*.61,
                            c+.69*u,(u+.115*a-.12*c)/.85]){
          const f=max(0,.215-abs(plane-bound));
          bound=max(plane,bound)+f*f/.86;
        }
        const r=1/bound+.029*sin(6.3*d+4.68*u+s)*sin(5.5*e-3*u)
          +.009*sin(14*d-12*e+s)*cos(15*u+4*c);
        const dx=rx*(r*a+u*.048),dz=rz*(r*c-u*.064),dy=rise*u*r;
        p.setXYZ(j,dx,dy,dz);
        // Height above the planting surface and height within the stone.
        geo.attributes.uv.setXY(j,bed?base+dy-bed(x+dx,z+dz):dy,u);
      }
      smoothCap(geo);
      b.add(geo,15,tint,x,base,z);
    }
    function sedge(x,y,z,r,count,arch=false){
      const p=new V(),normal=new V();
      const id=rand(),segments=arch?11:7;
      for(let j=0;j<count;j++){
        const a=rand()*TAU,t=rand(),dx=cos(a),dz=sin(a);
        const length=r*(.65+.47*rand()),bend=.68+rand()*.63;
        const w=(.0037+rand()*.0045)*(arch?.74:.92);
        const color=arch?.28+.72*rand():.57*rand()+.43*id;
        for(let k=0;k<=segments;k++){
          const f=k/segments;
          // Long young blades spill out in a fan around shorter, stiff stems.
          const angle=f*(1.59+.84*t+.64*bend);
          const arr=arch?length*(.22*t+.456*(1.-cos(angle))):
            length*(.13*t+(.29+.48*t)*f*f+.22*f);
          const h=arch?length*(.645*sin(angle)+.135*f)*(.95-.24*t):
            f*length*(1.24-.41*t+.18*t*f-bend*f*f*(t*.584+.245));
          p.set(x+dx*arr+(arch?(x<0?.177:-.106)*f*length:0),y+h,z+dz*arr);
          normal.set(dx,arch?.22+1.23*sin(angle):.1+f*f*t*2.23,dz).normalize();
          // Never thinner than a millimetre and a half each side until the very tip: finer than a pixel, a blade broke
          // up into a row of dots.
          const wid=k===segments?w*.12:Math.max(.00155,w*(1-sq(f)*.86));
          // A partial twist avoids presenting every blade edge-on at once.
          const twist=a+(.79*sin(j*1.608+id)+.19)*f;
          const wx=sin(twist)*wid,wz=-cos(twist)*wid;
          const j0=b.p.length/3;
          for(const sign of [-1,1])b.point(p.x+sign*wx,p.y,p.z+sign*wz,normal.x,normal.y,normal.z,16,color,sign+(arch?3:0),f);
          if(k)quad(j0-2,j0-1,j0,j0+1);
        }
      }
    }
    const mounds=[
      [-4.16,3.84,1.59,1.92,.41],[-3.41,3.86,1.08,1.04,.305],[-3.78,5.29,1.53,1.05,.31],
      [-3.03,5.17,.93,.96,.236],[-2.84,6.42,.86,1.08,.272],[-3.33,6.72,1.14,1.12,.34],
      [-4.81,6.01,1.53,2.52,.36],[-4.88,2.22,1.18,.77,.26],
      [4.35,4.13,1.73,1.88,.4],[4.07,5.39,1.17,1.36,.35],[3.49,5.03,1.08,1.31,.316],
      [3.37,6.44,1.04,1.42,.261],[4.56,6.73,1.02,1.82,.352],[5.44,3.41,.83,1.94,.25],
      [3.71,3.58,1.26,1.27,.219],[2.63,5.94,.72,.82,.18],
      [-3.61,10.61,1.63,1.56,.39],[4.31,13.05,1.73,1.85,.45]
    ];
    const stones=[
      [-2.94,3.08,.578,.561,.455],[-3.55,3.26,.47,.34,.326],[-2.64,6.03,.566,.478,.443],[-2.47,6.27,.369,.255,.236],
      [2.91,5.45,.64,.704,.486],[3.47,5.66,.431,.49,.38],[4.14,3.49,.34,.481,.371],
      [-3.36,9.3,.421,.47,.361],[3.3,11.43,.395,.438,.34]
    ];
    start(17706);
    for(const [x,z,rx,rz,h] of mounds){
      hummock(x,z,rx,rz,h,rand());
      for(let j=0;j<5;j++){
        const a=TAU*j/5+rand()*.51;
        const k=.26+rand()*.35;
        hummock(x+cos(a)*rx*.68,z+sin(a)*rz*.68,rx*k,rz*k,h*(.57+rand()*.37),rand());
      }
    }
    for(const p of stones)granite(...p,rand());
    // Raised pockets just off the stone faces carry the smaller tufts.
    hummock(-2.945,2.373,.53,.411,.169,.33);
    hummock(-2.197,7.216,.296,.352,.152,.647);
    hummock(-2.31,5.573,.33,.356,.159,.62);
    hummock(2.265,5.213,.302,.727,.166,.174);
    // Two separate, low islands in the foreground. The same height field
    // seats the runners, blades and stone chips on the irregular moss edge.
    function bank(side,lobes){
      function height(x,z){
        const u=x+.021*sin(15*z+6*x)+.009*sin(z*51-29*x);
        const v=z+.028*cos(x*17+z*12)+.011*sin(x*42+30*z);
        let y=0;
        for(const [a,b,w,d,h] of lobes){
          const f=1-sq((u-a)/w)-sq((v-b)/d);
          if(f>0){
            const stem=h*Math.pow(f,.69)*(.8+.2*f);
            y=max(y,stem)+sq(max(0,.028-abs(y-stem)))/.112;
          }
        }
        return y*(1+.045*sin(21*x+9*z)*cos(26*z)+.022*sin(39*x-21*z))-.014;
      }
      const nx=58,nz=114,grid=new T.PlaneGeometry(1,1,nx,nz);
      const p=grid.attributes.position;
      for(let j=0;j<p.count;j++){
        const x=(side<0?-3.17:1.434)+1.72*(j%(nx+1))/nx+.005*signed();
        const z=7.115+3.36*Math.floor(j/(nx+1))/nz+.005*signed();
        const h=height(x,z);
        p.setXYZ(j,x,h,z);
        if(h<-.006||h>.059)continue;
        // Chips at the toe. Each has a bedded foot and one exposed ridge.
        if(h<.019&&rand()<.68){
          const first=b.p.length/3, radius=.007+.019*rand(), a=TAU*rand(), tone=.23+.76*rand();
          for(let k=0;k<5;k++){
            const t=a+TAU*k/5,dx=cos(t),dz=sin(t);
            b.point(x+dx*radius,.001+rand()*.005,z+dz*radius*.73,dx,.61,dz,15,tone);
            b.i.push(first+5,first+(k+1)%5,first+k);
          }
          b.point(x+.28*radius,.008+.6*radius,z,0,1,0,15,tone);
        }else{
          for(let k=0;k<3;k++){
            const a=rand()*TAU,dx=cos(a),dz=sin(a),l=b.p.length/3;
            const y=h-.011, t=rand(),w=.002+.0023*t;
            b.point(x+w*dz,y,z-w*dx,dx,.54,dz,17,t,0,0);
            b.point(x-w*dz,y,z+w*dx,dx,.54,dz,17,t,1,0);
            b.point(x+.012*dx,y+.017+.016*rand(),z+.012*dz,dx,.8,dz,17,t,.5,1);
            b.i.push(l,l+1,l+2);
          }
        }
      }
      grid.computeVertexNormals();
      b.add(grid,14,.59,0,0,0);
      return height;
    }
    const westBank=bank(-1,[
      [-1.75,7.56,.233,.315,.093],[-1.97,7.96,.387,.516,.119],
      [-2.38,8.71,.629,.837,.158],[-1.938,8.49,.356,.656,.124],
      [-1.879,8.98,.375,.581,.127],[-2.229,9.22,.671,.577,.121],
      [-1.969,9.493,.29,.223,.081]
    ]);
    const eastBank=bank(1,[
      [1.726,7.525,.178,.267,.088],[1.813,7.901,.181,.436,.097],
      [2.039,8.264,.31,.39,.108],[2.15,8.595,.493,.493,.131],
      [2.42,9.12,.459,.676,.131],[2.052,9.063,.348,.404,.136],
      [1.93,9.444,.363,.386,.126],[2.255,9.647,.435,.525,.126]
    ]);
    granite(-2.251,9.153,.476,.436,.392,.596,.024,.49,westBank);
    granite(-1.715,8.967,.149,.135,.121,.081,.051,.41,westBank);
    granite(-1.822,7.966,.096,.073,.081,.194,.04,.47,westBank);
    granite(1.752,7.883,.09,.091,.067,.68,.053,.18,eastBank);
    granite(1.857,9.046,.129,.11,.098,.956,.058,.11,eastBank);
    granite(1.783,9.427,.146,.138,.132,.781,.058,.09,eastBank);
    if(host.SerraGarden)host.SerraGarden.creep(b,{kind:14,ground:.006,shift:[15,26],low:!!host.SerraWalk?.size?.compact});
    flush('Garden stones and moss');
    start(1011);
    // Break the long silhouette at the gravel. Short, tapered shoots
    // follow the actual deformed profiles, even where two mounds overlap.
    for(const [x,z,rx,rz,h] of mounds){
      if(z>9)continue;
      const count=Math.round(rx*rz*148);
      for(let j=0;j<count;j++){
        const a=rand()*TAU,dx=cos(a),dz=sin(a);
        const p=.69+.318*rand(), y=.021+.085*rand();
        const tuft=new V(x+dx*p*rx,-.004,z+dz*p*rz);
        for(let k=0;k<4;k++){
          const q=polar(tuft,a+rand()*1.1,.035*rand(),0);
          const size=.009+.031*rand()+.191*y,id=.4+.34*signed();
          const l=b.p.length/3,normal=new V(dx,.76,dz);
          point(offset(q, .008*dz,0,-.008*dx),normal,17,id,0,0);
          point(offset(q,-.008*dz,0, .008*dx),normal,17,id,1,0);
          point(offset(q,.011*dx+.009*signed(),size,.013*dz),normal,17,id,.5,1);
          b.i.push(l,l+1,l+2);
        }
      }
    }
    flush('Fringe shoots');
    start(2166);
    for(const [x,z,r] of [[-3.018,2.339,.753],[-2.38,6.98,.74],[-2.58,7.18,.85],[-2.45,7.31,.477],[-2.157,7.234,.41],[-3.58,4.77,.619],[-4.11,4.08,.632],[-4.62,4.35,.475],[-4.95,4.47,.68],[-3.51,3.761,.631],[-5.19,4.44,.81],[-3.02,4.34,.44],[-2.19,6.49,.51],[-2.27,6.71,.387],
      [-2.415,6.719,.347],[-2.86,6.66,.62],[-2.273,5.515,.362],[-2.716,2.41,.554],[-4.06,2.54,.61],
      [2.265,4.848,.695],[2.177,5.168,.576],[2.147,5.32,.513],[2.119,4.978,.393],[2.72,6.68,.727],[3.13,6.41,.654],[3.06,6.81,.809],[2.156,5.498,.417],[3.267,6.19,.673],[2.878,6.258,.496],[3.19,6.53,.52],[2.62,6.55,.434],[2.323,4.824,.552],
      [3.87,4.19,.571],[3.65,3.343,.625],[5.22,3.38,.56],[4.53,3.954,.664],[-2.41,10.44,.46],[3.38,12.3,.58]]){
      sedge(x,.073,z,r,114);
    }
    // Low pairs of folded leaves on short spreading stems, rooted on
    // the mounds. Leave the gravel channels open all along the paving.
    function runners(x,z,r,count){
      const height=x<0?westBank:eastBank;
      for(let j=0;j<count;j++){
        const a=j*2.4,rad=r*sqrt(rand());
        const px=x+rad*cos(a),pz=z+rad*sin(a),h=height(px,pz);
        if(h<.025)continue;
        const size=.041+rand()*.048, tint=rand()*.83+.17;
        const root=new V(px,h-.032,pz);
        for(let k=0;k<4;k++){
          const t=a+2.4*k,dx=cos(t),dz=sin(t);
          const length=size*(.46+rand()*.23);
          const base=polar(root,t,.014,.049+k*size*.216);
          const tip=polar(base,t,length,size*(-.12+.48*rand()));
          const w=size*(.164+.124*rand()),normal=new V(.31*dx,.82,.31*dz);
          const i=b.p.length/3;
          point(root,normal,18,tint,0,0);
          point(offset(base,.002*dz,0,-.002*dx),normal,18,tint,0,.3);
          point(offset(base,-.002*dz,0,.002*dx),normal,18,tint,0,.3);
          b.i.push(i,i+1,i+2);
          for(const f of [.21,.49,.76,.927]){
            const mid=blend(base,tip,f),ww=w*sqrt(4*f*(1-f));
            const l=b.p.length/3;
            for(const s of [-1,1])point(offset(mid,s*ww*dz,ww*(.29+s*.17),-s*ww*dx),
              new V(normal.x+s*.21*dz,1,normal.z-s*.21*dx),18,tint,s,.3+.64*f);
            quad(l-2,l-1,l,l+1);
          }
          point(tip,normal,18,tint,0,1);
          b.i.push(i+9,i+10,i+11);
        }
      }
    }
    for(const [x,z,r,n] of [[-2.23,8.553,.528,223],[-2.149,8.431,.445,121],[-1.665,7.622,.177,46],
      [1.74,7.548,.184,57],[2.091,9.071,.402,84],[2.157,8.895,.38,58]]){
      const height=x<0?westBank:eastBank;
      sedge(x,height(x,z)-.051,z,r,n,true);
    }
    runners(-1.763,8.381,.135,27);
    runners(-1.849,8.806,.105,14);
    runners(-1.768,9.391,.12,15);
    runners(2.156,9.287,.152,28);
    runners(2.022,9.583,.163,22);
    sedge(2.087,eastBank(2.087,9.142)-.037,9.142,.322,56,true);
    sedge(-2.46,.122,7.141,.561,88,true);
    sedge(2.816,.128,6.543,.593,71,true);
    flush('Hakone grass');
    // An airy shrub behind the lowest pad breaks the silhouette of the
    // garden partition. Keep the view along the stone seat unobstructed.
    start(4208);
    for(let j=0;j<8;j++){
      const base=new V(5.26+signed()*.26,.03,3.2+rand()*2.24);
      const head=offset(base,signed()*.3,.65+rand()*.89,signed()*.42);
      branch(base,head,.032,.011,11,.113,6);
      for(let i=0;i<4;i++){
        const pos=blend(base,head,.28+i*.217);
        const tip=polar(pos,i*2.39,.29+rand()*.22,.21+rand()*.32);
        bough(pos,tip,.016,rand()*.39+.19,2);
      }
    }
    for(let j=0;j<7;j++){
      const base=new V(5.27+signed()*.26,.03,3.52+rand()*1.73);
      const fork=offset(base,.116*signed(),1.64,.11*signed());
      const head=offset(fork,.12*signed(),1.29+.94*rand(),.183*signed());
      stem([base,fork,head],[.026,.018,.0063],11,6);
      for(let i=0;i<8;i++){
        const q=blend(fork,head,i/7);
        const tip=polar(q,i*2.39+.3*j,.236+.26*rand(),.13+.21*rand());
        branch(q,tip,.009,.003,11,-.015,3);
        for(let k=0;k<3;k++)spray(tip,i*2.39+.3*j+(k-1)*.94,.17+rand()*.146,.18+.31*rand());
      }
    }
    flush('Fringe below the pine');
    // The outer pair is mostly seen from the sheet, with a reduced silhouette.
    start(609);
    for(const [x,z] of [[-4.13,10.27],[4.65,13.42]]){
      // Two young birches of the same family as the four by the door. (Their white boughs stood on a dark trunk before.)
      const lean=signed()*.16,at=(h,d)=>[x+lean*h*.3+d*signed(),h,z+.05*h+d*signed()];
      birch([at(-.02,0),at(.44,.02),at(.98,.04),at(1.52,.06),at(2.04,.07),at(2.56,.08),at(3.02,.08),at(3.52,.08)],.058,.27+.1*signed(),2);
    }
    flush('Street pair');
    return garden;
  }
  const foliage=`${host.SerraRock.glsl}
    vec4 mineral(vec2 uv){
      vec2 d=noise4(uv*13.7).rg-.5;
      vec2 warped=uv+.005*d;
      float cleft=texture2D(pebbles,warped*.48).r;
      vec4 mica=noise4(uv*462.)-.5;
      float ridge=n(uv*111.);
      return vec4(d.x,cleft-.56+.27*d.y,mica.r+.66*mica.b,ridge);
    }
    vec3 shadeSurface(vec3 p,vec3 N,vec3 V,out vec3 paper){
      // The shared leafWash in arrival-materials supplies the ink pass.
      paper=vec3(0.);
      float kind=mark.x,id=mark.y,u=mark.z,v=mark.w;
      float key=canopyLight(p+N*.014);
      float incidence=dot(N,sun);
      float up=sat(N.y*.57+.46);
      float amb=.34+.66*up;
      vec3 c;
      if(kind<11.5){
        vec2 uv=vec2(u+id*21.,v);
        float dapple=.056+.944*key;
        float grain=n(uv*vec2(101.,486.));
        float bark=n(uv*vec2(34.,8.))*.4+n(uv*vec2(82.,24.))*.21;
        if(kind<10.5){
          float splits=noise4(uv*vec2(8.,88.)).y;
          float freckles=noise4(uv*vec2(24.,151.)).w;
          float peel=smoothstep(.67,.85,splits+.22*(freckles-.5));
          float stripe=1.-.91*peel;
          vec3 ivory=mix(vec3(.29,.168,.074),vec3(.74,.632,.517),smoothstep(.06,.78,p.y+.37*bark));
          c=ivory*max(.16,.94+bark+.56*grain)*stripe;
        }else{
          vec2 scales=vec2(uv.x*33.+sin(uv.y*7.51)*.21,uv.y*15.);
          float plates=.45+.36*n(scales)+.32*n(uv*vec2(135.,23.))+.37*grain;
          plates*=.51+.84*smoothstep(.05,.89,noise4(scales).r);
          vec3 M=normalize(N);
          // (here u goes round the limb and v along it)
          // Only the old pine's trunk has grown plates (its id says so), the limbs keep a fine skin.
          float old=step(7.,id)*(1.-.7*smoothstep(1.9,3.6,p.y));
          vec3 M2=M;
          c=mix(vec3(.071,.048,.033)*max(.1,plates+bark),barkSkin(p,v,u,M,id,vec3(.034,.024,.018),vec3(.168,.120,.084)),.88);
          if(old>.01){c=mix(c,pineBark(p,M2,id,vec3(.030,.022,.018),vec3(.150,.112,.088)),old);M=normalize(mix(M,M2,old));}
          incidence=dot(M,sun);
        }
        c*=sky*(.241*amb)+afternoon*dapple*(.084+2.21*max(incidence,0.));
        c*=.21+.79*smoothstep(.15,.63,p.y);
      }else if(kind<13.5){
        bool pine=kind>12.5;
        float silk=sat(abs(incidence));
        float glow=key*silk;
        vec3 bright=pine?vec3(.093,.147,.037):vec3(.196,.288,.052);
        vec3 dark=pine?vec3(.019,.032,.012):vec3(.037,.083,.008);
        c=mix(dark,bright,sat(id));
        if(!pine)c*=1.-.19*exp(-39.*abs(u-.5));
        float occlusion=pine?(.125+1.12*v):(.54+.61*v);
        float edge=pow(1.-abs(dot(N,V)),3.);
        c*=(sky*(.283*amb)+afternoon*(.081+3.41*glow))*occlusion;
        c+=afternoon*edge*.164*glow;
      }else if(kind<15.5){
        float ao=nearOcclusion(p);
        if(kind<14.5){
          vec2 uv=p.xz;
          float top=N.y*N.y;
          vec2 flank=vec2(p.x-p.z,p.y);
          float patchwork=clouds(uv*5.6),rough=mix(n(flank*59.),n(uv*59.),top);
          float velvet=mix(n(flank*168.),n(uv*168.),top);
          float fine=mix(n(flank*337.),n(uv*337.),top);
          float dye=sat(.45*id+.29+patchwork*1.12+.74*rough);
          c=mix(vec3(.025,.042,.011),vec3(.092,.136,.029),dye);
          c*=max(.21,.94+.57*velvet+.49*rough+.55*fine);
          float facing=sat(incidence+.21*rough+.28*velvet);
          // A velvet rim catches grazing light even on the shallow banks.
          float nap=.086*pow(1.-sat(dot(N,V)),3.);
          c*=ao*(.31+.69*smoothstep(.002,.127,p.y))*(.39+.61*up);
          c*=sky*amb*.29+afternoon*(.22+1.59*key)*(facing+nap);
        }else{
          // The same weathered granite as in the other gardens.
          vec3 skin=N;
          c=rockSkin(p,skin,id,vec3(.066,.065,.063),vec3(.318,.304,.276),.7);
          float facing=sat(dot(skin,sun));
          float occlusion=.36+.64*smoothstep(-.016,.067,u);
          c*=ao*occlusion*(.78+.22*up)*mix(1.,.42+.61*smoothstep(.47,.88,v),smoothstep(7.,8.1,p.z));
          c*=sky*amb*.33+afternoon*(.12+2.17*key)*facing;
        }
      }else if(kind>17.5){
        vec3 sprig=mix(vec3(.034,.068,.004),vec3(.282,.361,.013),id);
        c=sprig*(.124+v*v)*(sky*amb*.35+afternoon*(.176+1.84*key)*sat(incidence+.51))*(1.-.22*abs(u));
      }else if(kind>16.5){
        c=vec3(.125,.143,.017)*(.46+.76*id)*(.64+.86*v);
        c*=sky*.23+afternoon*(.19+1.02*key)*sat(incidence);
      }else{
        vec3 green=mix(vec3(.074,.116,.029),vec3(.318,.338,.105),id);
        float glint=pow(1.-sat(abs(dot(N,V))),4.)*.124;
        if(u>1.5){
          green=mix(vec3(.094,.148,.032),vec3(.342,.363,.108),id);
          float fibre=1.-.34*abs(u-3.);
          c=green*fibre*(.059+1.024*pow(v,1.08))*(sky*.31+afternoon*((.37+1.91*key)*(.23+abs(incidence))+glint));
        }else c=green*(.055+v*v*.856)*(sky*.236+afternoon*((.23+1.72*key)*abs(incidence)+glint));
      }
      return c;
    }
  `;
  host.SerraGrove={grow,foliage};
})(globalThis);
