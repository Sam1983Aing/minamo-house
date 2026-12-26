// A shoal of seven nishikigoi. A single indexed body with paired, ribbed
// fins is instanced along two closed, arc-length sampled paths.
(function(host){
  'use strict';
  const T=host.THREE,{Batch}=host.SerraEntry;
  const {sin,cos,PI}=Math,tau=2*PI,V=(...p)=>new T.Vector3(...p);
  const {rod,line}=host.SerraLiving.tools;
  const shoal=[
    // path, starting phase, length, depth, paint family
    [0,.042,1.088,.256,0],[0,.221,.963,.247,1],[0,.51,1.07,.258,2],
    [0,.722,1.052,.265,3],[0,.88,1.125,.265,4],
    [1,.016,.98,.245,5],[1,.568,.941,.255,6]
  ];
  function tracks(){
    return [
      [[27.21,18.64],[27.28,16.69],[28.48,15.79],[30.16,14.41],[31.61,13.89],
       [33.01,14.49],[32.97,15.97],[33.28,17.13],[33.82,18.23],[33.4,19.28],
       [32.16,19.37],[30.42,19.29],[29.11,19.62],[27.93,20.01]],
      [[28.24,17.49],[29.47,18.48],[31.23,18.29],[32.34,17.88],
       [32.05,16.53],[31.92,15.57],[31.28,15.28],[30.,15.95],[29.22,16.6]]
    ].map(path=>{
      const c=new T.CatmullRomCurve3(path.map(([x,z])=>V(x,0,z)),true);
      c.arcLengthDivisions=960;
      return c;
    });
  }
  function pose(paths,j,time,p,tan){
    const [lane,start,len,d]=shoal[j],curve=paths[lane];
    const v=lane===0?.312:.228;
    const travel=v*time+.121*sin(time*.76+j*1.23)+.087*sin(.41*time-j);
    const phase=start+travel/curve.getLength(),at=phase-Math.floor(phase);
    curve.getPointAt(at,p);curve.getTangentAt(at,tan);
    p.y=-.14-d-.038*sin(1.09*time+2.05*j);
    return len;
  }
  function sculpt(low){
    const b=new Batch(),rings=low?30:54,sides=low?16:30;
    // Mouth, cheek, shoulder, belly, peduncle. x is half girth, y is half
    // height. The back is higher than the underside near the dorsal fin.
    const profile=[[0,.016,.014,-.018],[.034,.047,.039,-.009],[.121,.078,.075,.004],
      [.219,.098,.098,.015],[.362,.099,.103,.017],[.515,.075,.079,.012],
      [.662,.046,.051,.003],[.757,.026,.035,-.003],[.826,.017,.023,-.004],[.852,.002,.005,0]];
    function ring(t){
      const j=Math.max(1,profile.findIndex(a=>a[0]>=t));
      const a=profile[j-1],c=profile[j],u=(t-a[0])/(c[0]-a[0]);
      return [1,2,3].map(k=>{
        const left=profile[Math.max(0,j-2)],right=profile[Math.min(profile.length-1,j+1)];
        const m=(c[k]-left[k])*(c[0]-a[0])/(c[0]-left[0]);
        const n=(right[k]-a[k])*(c[0]-a[0])/(right[0]-a[0]);
        return a[k]+u*(m+u*(3*(c[k]-a[k])-2*m-n+u*(2*(a[k]-c[k])+m+n)));
      });
    }
    for(let i=0;i<=rings;i++){
      const t=.852*i/rings,[w,h,y]=ring(t);
      for(let j=0;j<sides;j++){
        const a=tau*j/sides;
        b.point(sin(a)*w,cos(a)*h+y,.42-t,sin(a),cos(a),0,0,0,t,a);
        if(i>0){
          const f=(i-1)*sides+j,g=(i-1)*sides+(j+1)%sides;
          b.i.push(f,g,f+sides,g,g+sides,f+sides);
        }
      }
    }
    const body=b.p.length;
    // Close the underside of the lip under a small turned return.
    for(let j=0;j<sides;j++){
      const k=rings*sides;
      if(j>0&&j<sides-1)b.i.push(k,k+j,k+j+1,0,j+1,j);
    }
    const lip=new T.TorusGeometry(.015,.0032,6,low?16:30);
    lip.scale(1,.75,1);b.add(lip,8,.35,0,-.016,.421);
    // Fin webs. The caudal fork is cut into the trailing edge and the
    // pectoral fan rolls slightly around its first ray.
    function fin(k,point){
      const n=low?12:24,span=low?4:7,off=b.p.length/3;
      for(let i=0;i<=n;i++)for(let j=0;j<=span;j++){
        const s=i/n,u=j/span;
        const p=point(s,u);
        b.point(...p,0,1,0,k,s,u,s);
        if(i&&j){
          const a=off+i*(span+1)+j;
          b.i.push(a-span-2,a-span-1,a,a-span-2,a,a-1);
        }
      }
    }
    fin(1,(s,u)=>{
      const f=2*s-1,wing=Math.abs(f);
      return [u*(.028*sin(s*PI)+.014*f),f*(.031+.076*u)-.003,
          -.356-u*(.142+.128*wing-.062*wing**7)];
    });
    fin(2,(s,u)=>{
      const t=.273+s*.372,[,h,y]=ring(t);
      return [.006*sin(s*PI)*u,y+h-.013+u*(.028+.06*sin(PI*Math.pow(s,.6))*(1.05-s)),.42-t-u*.038];
    });
    for(const sign of [-1,1]){
      for(const [z,w,scale] of [[.219,.078,1],[-.063,.058,.66]]){
        fin(3,(s,u)=>[sign*(w+u*scale*(.072+.045*sin(PI*s)-.04*s)), -.025+u*scale*(.021*sin(s*PI)-.044),
          z-.059*s-u*(.016+.113*s)*scale]);
      }
      b.oval(4,sign*.064,.026,.309,.016,.015,.017);
      b.oval(5,sign*.073,.031,.312,.011,.011,.012);
      b.oval(6,sign*.081,.036,.316,.0034,.0034,.0034);
      b.oval(5,sign*.032,.016,.39,.0034,.0026,.0041);
      line(b,7,[V(sign*.012,-.018,.416),V(sign*.031,-.027,.413),V(sign*.047,-.036,.383)],.0024,0,6,4);
      const gill=[];
      for(let i=0;i<=10;i++){
        const t=i/10,a=t*1.97+.82;
        gill.push(V(.091*sign*sin(a),.084*cos(a)+.015,.255-.016*sin(PI*t)));
      }
      line(b,8,gill,.0018,0,10,3);
    }
    b.disc(8,0,-.016,.418,.016,.006,V(0,0,1));
    const mesh=b.mesh(null,'Carp');
    const geo=mesh.geometry;
    geo.computeVertexNormals();
    const N=geo.attributes.normal.array;
    for(let j=0;j<body;j+=3)if(N[j]*b.p[j]+N[j+1]*b.p[j+1]<0){
      N[j]*=-1;N[j+1]*=-1;N[j+2]*=-1;
    }
    return geo;
  }
  const vertex=`
    attribute vec4 stock;
    attribute float coat;
    uniform float seconds;
    varying vec3 local,normalW,plan;
    varying vec4 part;
    varying float variety;
    void main(){
      part=stock;local=position;variety=coat;
      vec3 v=position;
      float along=.42-v.z;
      float rate=seconds*(3.21+coat*.137)+coat*1.86;
      float phase=rate-5.87*along+.33*sin(rate*.51);
      float beat=.76+.24*sin(seconds*.76+coat*1.23);
      float gain=(.093+.027*sin(seconds*.92+coat))*beat;
      v.x+=gain*(along*along-.036)*sin(phase);
      // The caudal rays lag the tail stock. Pectorals scull in pairs,
      // changing angle around their leading edge, never sliding at the root.
      if(stock.x==1.)v.x+=.042*stock.z*stock.z*sin(phase-.83)*beat;
      if(stock.x==3.){
        float stroke=sin(.64*rate+.91*stock.w+.24*sign(v.x));
        v.y+=stock.z*(.026*stroke+.007*sign(v.x));
        v.z+=stock.z*.016*cos(.64*rate+.91*stock.w);
      }
      if(stock.x==2.)v.x+=stock.z*.007*sin(phase+.81);
      float bend=gain*(2.*along*sin(phase)-5.87*(along*along-.036)*cos(phase));
      vec3 n=normalize(normal+vec3(0.,0.,normal.x*bend));
      normalW=normalize(mat3(instanceMatrix)*n);
      plan=(instanceMatrix*vec4(v,1.)).xyz;
      // Approximate apparent depth for a ray leaving water, per vertex.
      vec3 view=cameraPosition+vec3(30.,0.,24.)-plan;
      float facing=clamp(normalize(view).y,.01,1.);
      vec3 apparent=plan;
      apparent.y=-.14+(plan.y+.14)*facing/sqrt(.777+facing*facing);
      facing=clamp(normalize(cameraPosition+vec3(30.,0.,24.)-apparent).y,.0,1.);
      apparent.y=-.14+(plan.y+.14)*facing/sqrt(.777+facing*facing);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(apparent,1.);
    }`;
  const fragment=`
    varying vec3 local,normalW,plan;
    varying vec4 part;
    varying float variety;
    uniform sampler2D field;
    void main(){
      float t=.42-local.z,side=local.x,k=part.x;
      vec2 q=vec2(t,side*.91+local.y*.31);
      float id=variety;
      vec4 cloud=texture2D(field,q*1.36+.121*id,.79);
      vec2 p=q+.035*(cloud.rg-.5);
      vec3 pearl=vec3(.997,.895,.766),red=vec3(1.24,.079,.017),sumi=vec3(.021,.026,.021);
      float patches=sin(p.x*21.+id+1.84*cloud.r)+.704*sin(45.*p.y+3.*cloud.b)+.69*cos(27.*p.x+id*4.)+1.18*(cloud.g-.5);
      float mark=smoothstep(.02,.216,patches);
      vec3 base=mix(pearl,red,mark);
      if(id==2.||id==6.)base=mix(vec3(.74,.24,.013),vec3(1.64,.818,.083),.28+.68*cloud.r);
      else if(id==1.||id==4.)base=mix(base,sumi,smoothstep(.677,.762,cloud.g+.251*sin(26.*p.x+4.1*cloud.r+19.*p.y)));
      else if(id==3.)base=mix(pearl,red,1.-smoothstep(.062,.069,length((p-vec2(.158,.016))*vec2(.873,1.3))));
      if(k<.5){
        // Interleaved half scales down the flanks.
        vec2 cells=vec2(t*38.,atan(local.y,local.x)*3.8);
        cells.x+=.5*mod(floor(cells.y),2.);
        float edge=length((fract(cells)-vec2(.18,.5))*vec2(1.,.89));
        float aa=1.-smoothstep(.176,.955,max(fwidth(t*38.),fwidth(cells.y)));
        float scale=aa*smoothstep(.147,.252,t);
        base*=1.+scale*(.097*sin(6.28*edge)-.126*smoothstep(.519,.7,edge));
        base+=vec3(.164,.142,.085)*scale*exp(-86.*pow(abs(edge-.51),2.));
      }else if(k<3.5){
        float ray=.5+.5*sin(74.*part.w)*(1.-smoothstep(.008,.034,fwidth(part.w)));
        base=mix(base,pearl,.34+.35*part.z)*(.49+.239*ray);
      }else if(k==4.)base=vec3(.948,.598,.172);
      else if(k==5.)base=sumi;
      else if(k==6.)base=vec3(2.);
      else if(k>7.5)base=vec3(.42,.16,.077);
      vec3 N=normalize(normalW);
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-plan);
      if(dot(N,V)<0.)N=-N;
      vec3 L=normalize(vec3(.42,1.,-.21));
      float spec=pow(max(0.,dot(N,normalize(V+L))),27.);
      float rim=1.-max(0.,dot(N,V));
      base=base*(.197+.907*max(dot(N,L),0.))+.353*spec+.071*rim*rim;
      if(k>0.&&k<3.5)base=mix(base,vec3(.014,.079,.061),.47*part.z);
      float cheek=smoothstep(.02,.24,abs(local.z-.31));
      base+=vec3(.132,.159,.161)*spec*(1.-cheek);
      if(k==5.)base=sumi+.094*spec;
      float d=max(0.,-plan.y-.14);
      float ray=d/sqrt(.4375+.5625*V.y*V.y);
      gl_FragColor=vec4(base*exp(-vec3(1.44,.73,.57)*ray)+vec3(.002,.021,.019),1.);
    }`;
  function create(low,uniforms){
    const paths=tracks(),geometry=sculpt(low);
    geometry.setAttribute('coat',new T.InstancedBufferAttribute(Float32Array.from(shoal,q=>q[4]),1));
    const mat=new T.ShaderMaterial({name:'Koi | scales and fins',uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
    const school=new T.InstancedMesh(geometry,mat,shoal.length);
    school.name='Kohaku, Tancho, Sanke and gold';school.frustumCulled=false;
    const m=new T.Object3D(),dir=V();
    function swim(time){
      for(let j=0;j<shoal.length;j++){
        const len=pose(paths,j,time,m.position,dir);
        m.rotation.set(.044*sin(time+j),Math.atan2(dir.x,dir.z),.091*cos(.87*time+j),'YXZ');
        m.scale.setScalar(len);m.updateMatrix();
        school.setMatrixAt(j,m.matrix);
        uniforms.swimmers.value[j].set(m.position.x,m.position.z,dir.x,dir.z);
      }
      school.instanceMatrix.needsUpdate=true;
    }
    swim(0);return {school,swim};
  }
  host.SerraKoi={create,pose,tracks,shoal};
})(globalThis);
