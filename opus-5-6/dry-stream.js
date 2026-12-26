// D3 | dry stream. Measures are plan metres. All geometry, stone, leaves,
// raking, light fields and shading are generated in the tour.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {wornStone,tuft,fern,rush,depth}=host.SerraGarden;
  const {bed,banks,crossing,walk,trees,blooms,bench}=host.SerraDryPlan;
  const {PI,sin,cos,abs,sqrt,pow,min,max}=Math,tau=PI*2;
  const V=(...args)=>new T.Vector3(...args),Y=V(0,1,0);
  const ROCK=1,SLAB=3,WOOD=7,BARK=11,FLOWER=15,PEBBLE=19,LEAF=24,SMALL=25,CORE=27;
  const vertex=`
    attribute vec4 stock;
    ${host.SerraSway.vertex}
    varying vec3 P,N;
    varying vec4 tag;
    void main(){
      reach_=0.;
      vec4 q=vec4(position,1.);
      vec3 n=normal;
      tag=stock;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        mat3 m=mat3(instanceMatrix);
        n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
        tag.y=fract(dot(instanceMatrix[3].xz,vec2(8.97,11.431)));
      #endif
      vec4 world=modelMatrix*q;
      P=world.xyz+vec3(30.,0.,24.);
      vec3 scale2=vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),
        dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
      N=mat3(modelMatrix)*(n/scale2);
      if(stock.x==11.||stock.x==24.){
        reach_=${(.047*host.SerraSway.on).toFixed(4)}*smoothstep(.51,4.64,P.y);
        world.xyz+=reach_*gale(P,swayAt);
      }
      gl_Position=projectionMatrix*viewMatrix*world;
    }`;
  const fragment=`
    varying float reach_;
    varying vec3 P,N;
    varying vec4 tag;
    uniform sampler2D field,atlas,sunMap;
    uniform float phase,cut;
    ${host.SerraSurvey.field}
    ${host.SerraRock.glsl}
    const vec2 sun=vec2(-1.13,.94);
    ${host.SerraGarden.grainsGLSL}
    vec4 grain(vec2 q){return texture2D(field,q);}
    float sat(float x){return clamp(x,0.,1.);}
    ${host.SerraGarden.overheadGLSL}
    float shadow(vec2 uv,float y){return 1.-overhead(atlas,uv,y,.057,.253);}
    // On a limb the leaves above draw soft spots, not cut-outs: the sun is a disc, and the far leaves blur. The bias is as
    // thick as the limb, so it never shades itself in a row of teeth.
    float dapple(vec2 uv,float y){
      float sum=0.;
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996,r=.0014*sqrt((float(i)+.5)/8.);
        sum+=1.-smoothstep(.17,.42,textureLod(atlas,uv+r*vec2(cos(a),sin(a)),1.).r*7.08333-.7-y);
      }
      return sum/8.;
    }
    vec3 wood(vec3 n,float id){
      bool leg=id>1.;
      vec2 q=leg?vec2(P.y,P.x+.74*P.z):vec2(P.x,P.z+.71*P.y);
      vec4 a=grain(.31*id+q*vec2(.11,.71)),b=grain(q*vec2(.24,4.72)+id);
      float ring=q.y*626.+a.g*16.+b.b*3.2;
      float curl=cos(ring)*(1.-smoothstep(.7,3.4,fwidth(ring)));
      float end=leg?abs(n.y):abs(n.x);
      return vec3(.285,.145,.068)*(.62+.32*a.g+.33*b.g+.069*curl-.136*end+.16*fract(id));
    }
    vec3 plant(float k,vec3 n,vec2 q,float id){
      vec4 a=grain(q*1.44),b=grain(q*14.38);
      if(k==11.){
        vec4 fleck=grain(vec2(P.x+.74*P.z,P.y*.16)*7.);
        return vec3(.228,.168,.112)*(.27+.69*fleck.g+.731*b.r+.51*a.b);
      }
      if(k==2.){
        vec3 w=n*n;
        b=b*w.y+grain(P.zy*12.6)*w.x+grain(P.xy*12.6)*w.z;
        float value=sat(.36*id+.85*a.g+.77*b.r-.407);
        vec3 base=mix(vec3(.024,.039,.013),vec3(.097,.135,.035),value);
        return base*(.04+.544*b.r+.59*grain(q*.37).b+.428*grain(q*.91).r+.612*grain(q*.41).a)*(.52+.46*sat(n.y));
      }
      if(k==27.)return vec3(.017,.031,.010)*(.25+1.5*grain(q*31.).g);
      if(k==15.){
        vec3 pink=mix(vec3(1.,.814,.706),vec3(.929,.167,.178),id);
        vec3 throat=mix(vec3(.81,.525,.02),vec3(.33,.016,.041),id);
        return mix(throat,pink,smoothstep(.1,.83,tag.w))*(.76+.48*tag.z);
      }
      if(k==24.){
        vec3 green=mix(vec3(.024,.058,.004),vec3(.236,.302,.035),id);
        float s=abs(tag.z),t=sat(tag.w),w=fwidth(tag.z),near=1.-smoothstep(.22,.9,w);
        float rib=(1.-smoothstep(.03,.10+w,s))*near*(1.-.6*t),side=smoothstep(.55,1.,cos((t*11.-s*2.2)*6.2832))*near*near;
        return green*(.60+.50*t+.16*a.r)*(1.+.42*rib+.13*side-.20*s*s*near);
      }
      vec3 grass=mix(vec3(.013,.046,.009),vec3(.166,.213,.026),id);
      if(k==25.)grass*=vec3(.68,.81,.68);
      return grass*(.392+.72*tag.w+.2*b.g);
    }
    void main(){
      if(P.y>cut)discard;
      float delta=${host.SerraSurvey.front('yard','P','phase')};
      if(delta>=1.55){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-P);
      vec3 n=normalize(N);
      if(dot(n,V)<0.)n=-n;
      float k=floor(tag.x+.5),id=tag.y;
      vec3 L=normalize(vec3(sun.x,1.,sun.y));
      vec2 uv=(P.xz-vec2(19.,29.))/25.;
      float vis=P.y<.045?texture2D(sunMap,uv-sun*P.y/25.).r:tag.x==11.?dapple(uv-sun*P.y/25.,P.y):shadow(uv-sun*P.y/25.,P.y);
      float ao=1.-.677*rkRoof(atlas,uv,.0075,P.y,.044,.288,.82);
      vec2 q=P.xz+P.yy*vec2(.607,-.92);
      vec3 base;
      float gloss=0.,power=23.;
      if(k==0.){
        // Contours traced along the stream. Filter high rake frequencies
        // at grazing angles so the curves stay still during a slow pan.
        vec4 a=grain(q*.71),b=grain(q*12.3),c=grain(q*61.);
        float theta=(id+.007*(a.g-.5)+.0024*(b.r-.5)+.002*c.g)*53.4;
        float filterWidth=fwidth(theta);
        float sharp=1.-smoothstep(.67,3.21,filterWidth);
        float groove=(cos(theta)-.21*cos(2.*theta)*sharp)*sharp;
        float distanceToBank=tag.z+.048*(a.b-.5)+.027*(b.r-.5);
        float sand=smoothstep(-.008,.032,distanceToBank);
        // A second scale lays a skin of chips over the rake. Sample in
        // world coordinates at the grain size, never in screen space.
        // (one grain at a time, see grains() in garden-stock.js: pale granite, some grey, a few black flecks of mica)
        vec4 chip=grainsAt(q,grain(q*.19).g),grit=chip;
        float light=(.30+.52*chip.b+.30*smoothstep(.62,.95,chip.b)-.42*(1.-smoothstep(.03,.12,chip.b)))*(.36+.72*chip.a)
          +.232*a.r+.17*b.g+.16;
        float spill=smoothstep(.008,.42,distanceToBank);
        float rake=(.59+.41*spill)*sand;
        vec3 chalk=vec3(.424,.394,.343)*(.139+.787*light+groove*.113*rake+.132*(c.b-.5));
        base=mix(vec3(.019,.021,.024)*light,chalk,sand);
        n=normalize(vec3(tag.w,0.,1.));
        n=normalize(vec3(0.,1.,0.)+.419*sharp*rake*(sin(theta)-.39*sin(2.*theta)*sharp)*n+1.18*vec3(chip.x-.5,0.,chip.y-.5));
        float top=texture2D(atlas,uv,1.32).g*7.08333-.7;
        ao*=1.-.472*smoothstep(.031,.164,top);
        gloss=.091*sand;
      }else if(k==19.){
        vec4 a=grain(q*8.12);
        base=mix(vec3(.041,.043,.047),vec3(.122,.127,.134),id*id);
        base*=mix(vec3(.87,.959,1.),vec3(1.16,1.045,.94),smoothstep(.35,.8,id))*(.61+.618*a.g+.172*grain(q*.31).a);
        n=normalize(n+.224*(a.gbr-.5));
        ao*=.247+.753*smoothstep(.001,.043,P.y);
        gloss=.094+.112*id;power=36.;
      }else if(k==1.||k==3.){
        vec4 a=grain(q*.812),b=grain(q*3.271),c=grain(q*25.);
        float graininess=.315*a.g+.551*b.r+.271*c.b+.455*grain(q*.388).b+.431*grain(q*.197).a;
        float layer=P.y*4.912+P.x*1.684-P.z*2.18-.636*a.g-.109*b.r;
        float fault=(1.-smoothstep(.008,.056,abs(fract(layer)-.5)))*(1.-smoothstep(.04,.28,fwidth(layer)));
        float granite=k==3.?1.:0.;
        base=mix(vec3(.211,.187,.165),vec3(.372,.353,.312),granite);
        base*=.73+.46*id;
        if(k==1.){
          vec3 M=n;
          base=rockSkin(P,M,id,vec3(.082,.080,.078),vec3(.345,.318,.276),.9);
          n=M;
        }else{
        base*=max(.184,1.+(1.07-.62*granite)*(graininess-.94-.296*fault));
        n=normalize(n+(.88-.712*granite)*(b.gbr-.5)+(.65-.469*granite)*(c.rgb-.5));
        }
        if(k==1.)base=mix(base*vec3(.249,.496,.163),base,smoothstep(.016,.206,P.y-.192*(a.g-.5)));
        if(k==3.){
          float waterMark=1.-smoothstep(.016,.069,P.y+.021*(b.r-.5));
          base*=1.-.26*waterMark;
          float flake=smoothstep(.79,.93,c.a+.26*b.g);
          base+=.059*flake;
        }
        base*=.66+.34*smoothstep(.004,.14,P.y);
        if(k==3.){
          // Joint dust collects around the shoulder, not on the tread.
          float facing=1.-smoothstep(.58,.98,n.y);
          base=mix(base,base*vec3(.727,.719,.656),facing*.59);
        }
        gloss=.068;
      }else if(k==7.){
        base=wood(n,id);gloss=.081;
        float contact=smoothstep(.012,.16,P.y);
        base*=.65+.35*contact;
      }else if(k==11.){vec3 M=n;base=barkSkin(P,tag.z,tag.w,M,id,vec3(.118,.092,.068),vec3(.400,.322,.240));n=M;}
      else base=plant(k,n,q,id);
      float key=max(dot(L,n),0.);
      bool leaf=k>11.&&k!=19.&&k!=27.;
      if(leaf)key=.48*abs(dot(L,n))+.37+.481*pow(max(0.,dot(L,-V)),3.);
      vec3 sky=vec3(.744,.86,1.)*(.357+.168*n.y-.033*n.z);
      vec3 light=sky+vec3(1.94,1.608,1.12)*key*(.048+.952*vis);
      float spec=pow(max(0.,dot(n,normalize(V+L))),power);
      vec3 colour=base*light+vec3(1.,.811,.56)*gloss*spec*vis;
      if(leaf&&k!=15.){
        bool crown=k==24.&&P.y>.75;
        float top=crown?textureLod(atlas,uv,1.6).r*7.08333-.7:0.;
        colour=leafSkin(base,n,V,L,P,vis,crown?max(top-P.y,0.):0.,id,vec3(.744,.86,1.)*.38,vec3(1.94,1.608,1.12));
        if(crown)ao=1.;
      }
      if(k==19.)colour+=vec3(.061,.067,.081)*pow(1.-sat(dot(n,V)),3.);
      gl_FragColor=surveySurface(colour*ao,delta);
      ${host.SerraSway.mark(false)}
    }`;
  function gravel(g){
    // Vary rake spacing gradually away from the banks. The crease beside
    // the stream is an attribute on the surface, not a decal.
    const N=284,ds=[-9,-7,-5,-4,-3,-2.3,-1.7,-1.29,-.88,-.58,-.32,-.12,-.002,0,.002,.12,.32,.58,.88,1.29,1.7,2.3,3,4,5,6,7];
    for(let i=0;i<=N;i++){
      const x=23.48+17.49*i/N,[z,r]=bed(x),s=(bed(x+.031)[0]-bed(x-.031)[0])/.062;
      for(let j=0;j<ds.length;j++){
        const d=ds[j],w=d+Math.sign(d)*r;
        const south=44.44+.63*cos((x-30.)*.71)+1.11*sin((x-23.48)*.31)+1.693*Math.exp(-.71*(x-39.7)**2);
        const Z=w<0?max(32,z+w):j===ds.length-1?south:min(south-.16,z+w);
        const dist=Z-z,flow=dist/(1+.143*abs(dist));
        const lift=min(1,max(0,(abs(dist)-r+.031)*6.1))*.012;
        const edge=j===ds.length-1||i===0||i===N;
        const height=edge?-.054:.003+lift;
        g.point(x,height,Z,0,1,0,0,flow,abs(dist)-r,-s);
        const k=g.p.length/3-1;
        if(i&&j)g.i.push(k-1-ds.length,k-ds.length,k,k-1-ds.length,k,k-1);
      }
    }
  }
  function pebbles(mat,low){
    const rng=random(231178);
    const points=[];
    const pitch=low?.111:.086;
    for(let j=0;j*pitch<17.33;j++){
      const x=23.54+j*pitch,[z,r]=bed(x);
      const b=Math.floor((r-.031)/pitch);
      for(let i=-b;i<=b;i++){
        const X=x+pitch*(rng()-.5)*.62,Z=z+(i+.25*(j%2)+.515*(rng()-.5))*pitch;
        const [v,w]=bed(X);
        if(abs(Z-v)>w-.013)continue;
        const size=pitch*(.41+.347*rng());
        points.push([X,.001+.019*rng(),Z,size]);
      }
    }
    const geo=new T.SphereGeometry(1,low?8:12,low?4:6,0,tau,0,2.331);
    const pos=geo.attributes.position,stock=[];
    // Vary a shared, smooth cobble instead of repeating a perfect hemisphere.
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const bulge=1+.097*x*z+.061*sin(3.1*x+1.3*z)*cos(y*4.1);
      pos.setXYZ(i,x*bulge+.086*y,y*(.94+.054*z),z*bulge-.092*y);
      stock.push(PEBBLE,0,0,0);
    }
    geo.computeVertexNormals();
    // Average the duplicated meridian and pole normals before instancing.
    const normals=geo.attributes.normal,n=low?8:12;
    for(let i=0;i<pos.count;i+=n+1){
      const v=V().fromBufferAttribute(normals,i).add(V().fromBufferAttribute(normals,i+n)).normalize();
      normals.setXYZ(i,v.x,v.y,v.z);normals.setXYZ(i+n,v.x,v.y,v.z);
    }
    for(let i=0;i<=n;i++)normals.setXYZ(i,0,1,0);
    geo.setAttribute('stock',new T.Float32BufferAttribute(stock,4));
    const mesh=new T.InstancedMesh(geo,mat,points.length),obj=new T.Object3D();
    mesh.name='River pebbles | dry basalt';
    for(let i=0;i<points.length;i++){
      const [x,y,z,r]=points[i];
      obj.position.set(x,y,z);
      obj.rotation.set(.57*(rng()-.5),rng()*tau,.52*(rng()-.5));
      obj.scale.set(r*(1.06+.207*sin(i*1.77)),r*(.42+.314*rng()),r*(.69+.384*rng()));
      obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
    }
    mesh.computeBoundingSphere();
    return mesh;
  }

  function carpentry(g){
    const [x,z,w,d,h]=bench;
    for(const side of [-1,1]){
      const X=x+side*(w/2-.316);
      // Housed trestles, inset pins, and a narrow reveal under the seat.
      g.box(7,X,.195,z,.164,.379,d-.126,.011,2.11,3);
      g.box(7,X,.032,z,.176,.05,d-.103,.007,2.7,2);
      for(const sign of [-1,1]){
        const normal=V(0,0,sign);
        g.disc(WOOD,X,.228,z+sign*((d-.126)/2+.001),.017,.003,normal,2.274);
      }
      g.box(7,X,h-.118,z,.208,.043,d-.054,.006,.625);
      g.box(7,x,h-.05,z+side*(d+.013)/4,w,.1,(d-.013)/2,.007,side<0?.48:.197,2);
      for(const k of [-1,1])g.disc(7,X,h+.0002,z+k*.155,.012,.002,Y,2.61);
    }
    g.box(7,x,.218,z,w-.349,.084,.078,.004,.65);
    for(const [X,Z,W,D,H] of crossing){
      // Independent quarry cuts and a narrow shadow reveal at the supports.
      g.box(SLAB,X,(H+.036)*.5,Z,W,H-.036,D,.018,.414+.186*sin(X*12.),4);
      for(const m of [-1,1])g.box(ROCK,X,-.012,Z+m*(D*.5-.201),W-.052,.112,.343,.021,.19,2);
    }
    // Split flagstone path. Keep the tops walkable and all the joints
    // open, with the broken edge below the top of each tread.
    const rng=random(11237);
    for(const [x,z] of [...walk,...host.SerraDryPlan.threshold]){
      const a=rng()*.9-.45,R=.332+rng()*.056,id=.14+.42*rng();
      const start=g.p.length/3,pts=[],y=.071+.026*rng();
      for(let j=0;j<10;j++){
        const th=(j+rng()*.4)*tau/10+a,r=R*(.911+.152*rng());
        pts.push(V(r*cos(th),0,r*sin(th)*.864));
      }
      const N=36,curve=new T.CatmullRomCurve3(pts,true);
      const rim=curve.getSpacedPoints(N);
      for(const [Y,rad,ny] of [[-.076,.93,.02],[y-.042,.991,.14],[y-.025,1,.36],[y-.009,.982,.71],[y-.002,.942,.97],[y,.873,1]]){
        for(let i=0;i<N;i++){
          const {x:u,z:v}=rim[i],k=g.p.length/3,j=k-i+(i+1)%N;
          g.point(x+u*rad,Y,z+v*rad,u/R*(1-ny),ny,v/R*(1-ny),SLAB,id);
          if(k>=start+N)g.i.push(k-N,k,j-N,j-N,k,j);
        }
      }
      const m=g.p.length/3;
      g.point(x,y,z,0,1,0,SLAB,id);
      for(let j=0;j<N;j++)g.i.push(m,m-N+(j+1)%N,m-N+j);
    }
  }
  // Decreasing branch diameter, angled lower trunks and horizontal
  // sprays. In a spray, each blade has its own fold and leaf tips.
  // spot: for a tree the walk brushes past, how near the leaf hangs to the eye's way. Those leaves are drawn whole.
  function maple(seed,low,spot=null){
    let rng=random(seed);
    const g=new Batch(),tips=random(seed+3229),own=random(seed+91);
    function branch(list,r0,r1,count){
      const path=new T.CatmullRomCurve3(list),steps=r0>.026?low?28:64:r0>.012?14:7;
      if(r0>.026&&!low)count=22;
      const tube=new T.TubeGeometry(path,steps,1,count,false);
      const p=tube.attributes.position,n=tube.attributes.normal,len=path.getLength(),ph=list[1].x*40;
      for(let j=0;j<=steps;j++){
        const t=j/steps,v=path.getPointAt(t),r=(r1+(r0-r1)*pow(1-t,1.32))*(r0<.012?1:1+(r0>.026?.5:.3)*Math.exp(-t*len/(r0*(r0>.026?2.6:1.5)))+.045*sin(t*len*(r0>.026?9:21)+ph))*(1-.86*Math.max(0,(t-.86)/.14)**1.6);      // no limb ends in a saw cut
        for(let a=0;a<=count;a++){
          const k=j*(count+1)+a,l=r*(1+.081*sin(a*tau*4/count+t*3.));
          p.setXYZ(k,v.x+l*n.getX(k),v.y+l*n.getY(k),v.z+l*n.getZ(k));
        }
      }
      const uv=tube.attributes.uv,reach=path.getLength();
      for(let k=0;k<uv.count;k++)uv.setX(k,uv.getX(k)*reach);
      g.add(tube,BARK,rng(),0,0,0);
    }
    function crown(p,dir,tint){
      const count=low?14:25;
      // Each spray grows from a fan of secondary twigs.
      for(let j=0;j<5;j++){
        const a=j*tau/5+dir,tip=V(p.x+.254*cos(a),p.y+.024,p.z+.231*sin(a));
        // A round twig that droops a little and thins out to nothing. (Two crossed points and a flat ribbon stood here: seen
        // from under the crown it was a black knife.)
        const k=g.p.length/3,S=low?3:5,R=low?2:4,sag=.016*Math.sin(j*2.7+dir*5.),side=.022*Math.cos(j*4.1+dir*3.),C=cos(a),Q=sin(a);
        for(let h=0;h<=R;h++){
          const t=h/R,r=.0027*(1-t)*(1-.35*t)+.00045,b=4*t*(1-t);
          const cx=p.x+(tip.x-p.x)*t-side*b*Q,cy=p.y+(tip.y-p.y)*t+sag*b,cz=p.z+(tip.z-p.z)*t+side*b*C;
          for(let q=0;q<S;q++){
            const e=q*tau/S,nx=-Q*cos(e),ny=sin(e),nz=C*cos(e);
            g.point(cx+r*nx,cy+r*ny,cz+r*nz,nx,ny,nz,BARK,.3,.25*t,q/S);
            if(h){const u=k+h*S+q,w=k+h*S+(q+1)%S;g.i.push(u-S,u,w-S,w-S,u,w);}
          }
        }
      }
      for(let j=0;j<count*5;j++)rng();      // (the dice of the old leaves, so every bough stays where it was)
      for(let j=0;j<count*2.1;j++){
        const a=j*2.4+dir,r=sqrt(own()),s=sin(a),c=cos(a);
        const v=V(p.x+r*.315*c,p.y+.052*(1-r)+.11*(own()-.5),p.z+r*.295*s);
        host.SerraGarden.palm(g,LEAF,v,Math.atan2(c,s)+1.1*(own()-.5),-.55+.85*own(),(low?.060:.034)+.022*own(),min(1,max(0,tint+.345*(own()-.5))),spot?spot(v):!low&&j%3===0,own);
      }
    }
    const base=V(0,0,0);
    for(let i=0;i<3;i++){
      const a=i*tau/3+rng()*.643,dr=i===0?.165:.57+rng()*.13;
      const axis=V(cos(a)*dr,i===0?1:.626+.242*rng(),sin(a)*dr);
      const forks=[base];
      for(let j=1;j<=6;j++){
        const u=j/6;
        forks.push(V(axis.x*u+.093*sin(u*6+a)*sqrt(u),axis.y*u,axis.z*u+.131*sin(u*5.43-a)*sqrt(u)));
      }
      branch(forks,i?.037:.057,.005,low?10:16);
      for(let j=2;j<=6;j++){
        const p=forks[j],angle=a+j*2.38+rng()*.6;
        const length=(.683+.197*rng())*(1.26-j*.128),rise=.087+rng()*.133;
        const v=V(p.x+cos(angle)*length*.516,p.y+.733*rise,p.z+sin(angle)*length*.416);
        const w=V(p.x+cos(angle+.17)*length,p.y+rise,p.z+sin(angle+.17)*length);
        branch([p,v,w],.017*(1.32-j*.1),.0023,5);
        const tint=.18+.39*rng()+j*.047;
        for(let side=-1;side<=1;side++){
          const d=angle+side*(.811+rng()*.67);
          const end=w.clone().add(V(.247*cos(d),.021+.053*rng(),.247*sin(d)));
          const start=side?v:w;
          branch([start,w.clone().lerp(end,.31),end],.005,.0014,4);
          crown(end,d,tint);
        }
        if(!low)crown(v,angle,tint*.82);
        if(j===6){
          const main=rng;rng=tips;
          const reach=w.clone().lerp(p,.367);
          crown(reach,angle-.73,tint);
          const to=p.clone().add(V(.24*cos(angle+1.51),.09,.28*sin(angle+1.51)));
          branch([p,p.clone().lerp(to,.541),to],.006,.0016,5);
          crown(to,angle+1.51,tint*.87);
          rng=main;
        }
      }
    }
    return g;
  }
  const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  function bush(g,x,z,r,pink,seed,low){
    const rng=random(seed),y=.069;
    // The inside of the shrub is a dark ball. (It was a moss dome, and the moss that grows on every dome hid the leaves.)
    const first=g.a.length;
    tuft(g,x,y,z,r*.93,r*.705,r*.79,seed,low);
    for(let i=first;i<g.a.length;i+=4)g.a[i]=CORE;
    const n=Math.ceil((low?170:1250)*r);
    // Small elliptical evergreen leaves and drooping clusters of trumpets.
    for(let j=0;j<n;j++){
      const a=j*2.39996,c=cos(a),s=sin(a),v=.078+.922*(j+.47*rng())/n,f=sqrt(1-v*v);
      // Two depths of foliage, so between the outer leaves you look at more leaves and not at the dark inside.
      const sunk=j%3===2?.945:1,p=V(x+r*sunk*f*c,y+r*sunk*(v*.803-.047),z+.864*r*sunk*f*s);
      const N=V(c*f,v+.156,s*f).normalize(),U=V(-s,0,c),W=V().crossVectors(N,U);
      for(let h=0;h<5;h++){
        const t=h*tau/5+rng(),l=(.024+.024*rng())*(low?1.6:1),w=l*.31;
        const axis=U.clone().multiplyScalar(cos(t)).addScaledVector(W,sin(t)).addScaledVector(N,(low?.20:.34)+.80*rng());
        const along=V().crossVectors(axis,N);
        const k=g.p.length/3,id=(.192+rng()*.69)*(j%3===2?.45:1);
        // (An ellipse with a point, cupped along its rib. Four corners stood here, and close by the bush was paved with stars.)
        for(const [u,b] of low?[[-.2,0],[.48,1],[1,0],[.45,-1]]:[[-.2,0],[.10,.66],[.10,-.66],[.42,1],[.42,-1],[.74,.74],[.74,-.74],[1.02,0]]){
          const m=p.clone().addScaledVector(axis,u*l).addScaledVector(along,b*w);
          if(!low)m.addScaledVector(N,(.22*b*b-.42*u*u*u)*w);
          const normal=N.clone().addScaledVector(along,b*.42);
          g.point(...m.toArray(),...normal.toArray(),SMALL,id,b,u);
        }
        if(low)g.i.push(k,k+1,k+2,k,k+2,k+3);
        else g.i.push(k,k+1,k+2,k+1,k+3,k+4,k+1,k+4,k+2,k+3,k+5,k+6,k+3,k+6,k+4,k+5,k+7,k+6);
      }
      // Trusses of two to five trumpets, no two alike: some wide open, some still half closed, each leaning its own way. They
      // crowd where the sun reaches and thin out towards the skirt.
      const crowd=.5+.5*sin(c*3.1+seed)*cos(s*2.7+v*4.);
      if(v<.16||j%3===2||rng()>(low?.36:.20+.44*crowd*smooth(.10,.62,v)))continue;
      const many=low?2:2+Math.floor(rng()*3.6);
      for(let l=0;l<many;l++){
        const t=l*tau/many+j+.8*rng(),out=(.018+.020*rng())*(many>2?1.35:1);
        const face=N.clone().addScaledVector(U,.75*cos(t)*(.4+rng())).addScaledVector(W,.75*sin(t)*(.4+rng())).normalize();
        const A=V().crossVectors(face,Math.abs(face.y)<.9?V(0,1,0):V(1,0,0)).normalize(),B=V().crossVectors(face,A);
        const centre=p.clone().addScaledVector(U,out*cos(t)).addScaledVector(W,out*sin(t)).addScaledVector(N,.020+.022*rng());
        const age=rng(),size=(.0165+.0165*Math.pow(rng(),.8))*(low?1.45:1),open=age<.16?.42:.80+.20*rng(),id=min(1,max(0,pink+.34*rng()-.195));
        const k=g.p.length/3,turn=rng()*tau;
        g.point(...centre.toArray(),...face.toArray(),FLOWER,id,0,0);
        const steps=low?10:15;
        for(let i=0;i<steps;i++){
          const a=turn+i*tau/steps,u=i%(steps/5),r=size*open*(u===0?.60:u===1?.95:1)*(.94+.12*rng());
          const deep=size*(u===0?.30:.52+.16*rng())*(1.55-.72*open);
          const rim=centre.clone().addScaledVector(A,r*cos(a)).addScaledVector(B,r*sin(a)).addScaledVector(face,deep);
          const normal=face.clone().addScaledVector(A,-.62*cos(a)).addScaledVector(B,-.62*sin(a));
          g.point(...rim.toArray(),...normal.toArray(),FLOWER,id,rng(),u===0?.62:1);
          g.i.push(k,k+1+i,k+1+(i+1)%steps);
        }
      }
    }
  }

  function planting(g,low){
    const rng=random(23317);
    const plantingStart=g.p.length;
    for(const [x,z,w,d] of banks){
      tuft(g,x,-.004,z,w,.24,d,Math.floor(rng()*9745),low);
      const n=Math.ceil(4+4*w*d);
      for(let j=0;j<n;j++){
        const a=j*2.4,m=.762+.203*rng(),u=x+cos(a)*m*w,v=z+sin(a)*m*d;
        const r=min(d*.59,w*.57,.271+.319*rng()),h=.114+.24*rng();
        tuft(g,u,.002,v,r,h,.874*r,Math.floor(4317*rng()),low||r<.322);
        if(j%5===1)rush(g,u,.112,v,.283+rng()*.22,Math.ceil(rng()*18374),low);
        if(j%8===3)fern(g,u,.111,v,.336+rng()*.166,Math.ceil(rng()*1118),true);
      }
    }
    for(const [x,z,r,pink] of blooms)bush(g,x,z,r,pink,Math.ceil(rng()*45921),low);
    // Shape the moss to the outside of the bedroom sill. The soft
    // shoulder keeps the tufts rounded as they reach the glass.
    for(let i=plantingStart;i<g.p.length;i+=3){
      const x=g.p[i];
      if(x>40.38)g.p[i]=40.38+.485*Math.tanh((x-40.38)/.485);
    }
    for(const [x,z,w,h,d] of [[38.216,37.805,.871,.47,.701],[37.712,36.28,.615,.33,.553],
      [37.111,34.323,.822,.373,.879],[39.805,35.588,.851,.522,.653],[35.949,40.864,1.035,.357,.814],[34.327,41.593,.92,.547,.598],
      [33.896,36.75,.684,.253,.642],[32.098,37.197,.522,.382,.434],[31.81,43.39,1.145,.776,1.02],
      [27.61,41.238,.923,.612,.856],[24.763,38.486,1.169,.725,.868],[39.312,35.461,.669,.436,.737],
      [29.633,34.629,.95,.551,.768],[35.268,34.001,.751,.79,.552],[39.648,40.535,.882,.583,.557],[38.717,45.29,.688,.443,.613],[39.189,43.739,.613,.49,.658]]){
      wornStone(g,x,-.039,z,w,h,d,Math.floor(1144*rng()),.19*(rng()-.5),ROCK,low);
    }
  }
  function create(RU,low,stock){
    const root=new T.Group();
    root.name='D3 | dry stream';root.position.set(-30,0,-24);
    const U={swayAt:host.SerraSway.clock,field:stock.field,cut:RU.uCutY,phase:{value:0},atlas:{value:null},sunMap:{value:null},sandTile:{value:host.SerraGarden.grains(low)}};
    const mat=new T.ShaderMaterial({name:'Dry stream | spring',side:T.DoubleSide,uniforms:U,vertexShader:vertex,fragmentShader:fragment});
    const sand=new Batch(),seat=new Batch(),g=new Batch();
    gravel(sand);carpentry(seat);planting(g,low);
    const bedMesh=pebbles(mat,low);
    const canopy=maple(2709,low).mesh(mat,'Acer | canopy');
    const small=low?canopy:maple(907,true).mesh(mat,'Acer | far bank');
    const grove=trees.map(([x,z,w,h,a],i)=>{
      const reach=host.SerraGarden.away(x,z);
      let mesh;
      if(i<3||low||reach>6.5)mesh=(i<3?canopy:small).clone();
      else{
        const C=Math.cos(a),S=Math.sin(a);
        mesh=maple(907,true,v=>{const d=host.SerraGarden.away(x+w*(C*v.x+S*v.z),z+w*(C*v.z-S*v.x));return d<3.2?2:d<6.5?1:0}).mesh(mat,'Acer | by the way');
      }
      mesh.position.set(x,.027,z);mesh.rotation.y=a;mesh.scale.set(w,h,w);
      root.add(mesh);return mesh;
    });
    U.atlas.value=depth([g,seat],grove,low,[19,29],25,false,-1.13,.94);
    U.sunMap.value=host.SerraGarden.sunlit(U.atlas.value);
    host.SerraGarden.creep(g,{kind:2,ground:.03,low});
    const m=g.mesh(mat,'Moss, granite and azalea');
    root.add(sand.mesh(mat,'Raked gravel'),seat.mesh(mat,'Bridge, path and cedar'),m,bedMesh);
    const pile=host.SerraPile.grow(m,{kinds:[2],low});
    if(pile)root.add(pile);
    return {root,maple:small.geometry,phase:U.phase,update(s,t,phase){
      U.phase.value=phase;
      root.visible=!!host.__cam||s<334||s>1390&&s<2825||s>2980;
      bedMesh.visible=!!host.__cam||s>3250;
    }};
  }
  host.SerraDry={create};
})(globalThis);
