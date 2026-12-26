// Forested foothills and layered passes beyond the property. Each ridge
// has its own distance, so the courtyards and water see the same valley.
(function(host){
  'use strict';
  const T=host.THREE, {sin,cos,PI,max,min}=Math;
  function create(FX,sky,entry,compact){
    // pos, ink on the crest, air (haze, shape: 0 slope, 1 sugi, 2 broadleaf, crown size), wall (metres along the ridge and up, or
    // across and up one crown)
    const pos=[],tint=[],air=[],wall=[],idx=[],random=FX.rng(81263);
    const tau=2*PI;
    // radius, elevation ratio, amplitude, phase, linear RGB on the crest
    const belts=[
      [83,.029,.014,2.1,[.082,.112,.067]],
      [157,.075,.035,5.2,[.136,.192,.156]],
      [305,.119,.047,.26,[.268,.334,.315]],
      [590,.163,.054,3.64,[.418,.496,.502]],
      [1110,.209,.049,2.35,[.616,.682,.704]]
    ];
    const haze=[.06,.16,.39,.56,.74],crown=[2.0,2.1,2.3,2.8,3.6];
    for(let j=0;j<belts.length;j++){
      const [r,base,amp,phase,ink]=belts[j];
      const steps=compact?768:2048;
      const crest=(a)=>{
        const u=sin(a),v=cos(a),n=f=>FX.noise3(127+f*u,33+j,102-f*v)-.5;
        const shape=.57*cos(4*a+phase)+.45*sin(7*a-phase)+.27*cos(12*a+.8*phase)+.18*sin(23*a+phase)
          +.38*n(12)+.23*n(33)+.14*n(85)+.076*n(182)+(j>2?.050*n(310):0);
        const radius=r*(1+.067*cos(5*a-phase)+.024*sin(14*a+phase));
        return [radius,r*(base+amp*shape)*(j>=2?.861:1.)];
      };
      const point=(a,d,h,shade,fog,kind=0,x=a*r,y=h,seed=0)=>{
        air.push(haze[j]+fog*.55*(1-haze[j]),kind,crown[j],seed);
        pos.push(sin(a)*d,h,-cos(a)*d);wall.push(x,y);
        for(let k=0;k<3;k++)tint.push(ink[k]*shade);
      };
      // A forested slope under the ridge. The valleys between hold the morning mist.
      for(let i=0;i<=steps;i++){
        const a=i*tau/steps,[d,h]=crest(a),start=pos.length/3;
        const light=.98+.032*cos(11*a-phase)+.015*sin(39*a+phase)+.008*sin(a*247);
        const mist=j===0?.03:.34+.05*j;
        point(a,d,h,light,0);
        point(a,d*.96,h-r*.034,light+.039,mist*.24);
        point(a,d*.834,max(-1,h-r*.115),1.01,mist);
        point(a,d*.806,-13,.93,mist);
        if(i)for(let l=start;l<start+3;l++)idx.push(l-4,l,l+1,l+1,l-3,l-4);
      }
      // Single trees along the near ridges, each one card whose outline the shader cuts bough by bough.
      // The first stand is several trees deep, so gaps look into the wood and not at the sky.
      if(j>=4)continue;
      const rows=[4,3,4,4][j],count=Math.round((compact?.62:1)*[760,1250,1900,2600][j]);
      for(let q=0;q<rows;q++)for(let i=0;i<count;i++){
        const a=tau*(i+q*.37+.92*random())/count;
        const [d,h]=crest(a),D=d*(1-.012*q-random()*.02);
        const stand=.5+.23*cos(a*24+phase)+.15*sin(a*49)+.12*sin(a*5-phase);
        const leafy=random()<(j<2?.34:0)*(1.3-stand);
        const height=(.35+stand)*(.55+.62*random())*[4.4,4.8,4.0,3.4][j]*(leafy?.66:1.05)*(j>1?.55+.9*random()*random():1);
        const s=(.70+random()*.46)*(1-.10*q),foot=h-(.006+.012*q)*r-.20*height;
        const half=(leafy?.46+.22*random():.17+.10*random())*height/D,seed=random();
        const k=pos.length/3;
        for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,1]])
          point(a+x*half,D,foot+y*height,s,.03,leafy?2:1,x,y,seed);
        idx.push(k,k+1,k+2,k,k+2,k+3);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('shade',new T.Float32BufferAttribute(tint,3));
    g.setAttribute('air',new T.Float32BufferAttribute(air,4));
    g.setAttribute('wall',new T.Float32BufferAttribute(wall,2));
    g.setIndex(idx);
    // The light controller swaps in its two-sun dome when present. Read
    // the identical uniforms for the ridges, even on the reverse walk.
    const white=()=>({value:new T.Vector3(1,1,1)});
    const U={...sky.uniforms,map2:sky.uniforms.map,mixK:{value:0},uNight:{value:0},
      skyLow:white(),skyHigh:white(),tint:white(),dusk:entry.surface.uniforms.dusk};
    sky.userData.hillLight=U;
    const mat=new T.ShaderMaterial({
      name:'Minamo | distant atmosphere',side:T.DoubleSide,fog:false,
      uniforms:U,
      vertexShader:host.SerraSky+`
        attribute vec3 shade;
        attribute vec4 air;
        attribute vec2 wall;
        uniform vec3 skyLow,skyHigh,blue,tint;
        uniform float intensity,mixK,uNight;
        uniform sampler2D map,map2;
        varying vec3 wood,mist,at;
        varying vec4 kind;
        varying vec2 grid;
        uniform float porch,dusk;
        void main(){
          vec3 d=normalize(position-cameraPosition);
          vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
          vec3 skyLight=mix(textureLod(map,uv,2.).rgb,textureLod(map2,uv,2.).rgb,mixK)*intensity*tint;
          skyLight*=mix(skyLow,skyHigh,smoothstep(-.02,.36,d.y));
          mist=mix(min(skyLight,vec3(1.4,1.23,1.16)),entrySky(d,blue),porch);
          wood=shade*mix(vec3(.41,.422,.456),vec3(.83,.91,.93),porch);
          wood*=mix(vec3(1.),vec3(.022,.034,.066),max(dusk,uNight));
          kind=vec4(air.x*(.83-.38*porch),air.yzw);
          grid=wall;at=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 wood,mist,at;
        varying vec4 kind;
        varying vec2 grid;
        uniform float paper,porch;
        float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
        float n1(float x){float i=floor(x),f=fract(x);f*=f*(3.-2.*f);return mix(hash(vec2(i,7.)),hash(vec2(i+1.,7.)),f);}
        // Half width of a crown at height t. Boughs of a sugi hang and lap over one another, a broadleaf is a stack of clouds.
        float crownAt(float t,float side,float seed,float form){
          if(form<1.5){
            t=clamp(t,0.,1.);
            float bough=fract(t*11.+seed*7.+.31*side+.6*n1(t*5.+seed*31.));
            return (pow(1.-t,.78)*.86+.03)*(.62+.38*bough)*(.78+.42*n1(t*17.+seed*61.+side*9.))*smoothstep(.02,.16,t);
          }
          return sqrt(max(0.,1.-4.3264*(t-.54)*(t-.54)))+.02;
        }
        void main(){
          vec3 toEye=normalize(vec3(cameraPosition.x-at.x,0.,cameraPosition.z-at.z)),right=vec3(toEye.z,0.,-toEye.x);
          vec3 sun=normalize(mix(vec3(1.21,1.,-.76),vec3(-.9,.9,.6),porch));
          float lit;
          if(kind.y>.5){
            float side=sign(grid.x),w=crownAt(grid.y,side,kind.w,kind.y),soft=fwidth(grid.x)*.5;
            bool trunk=grid.y<.3&&abs(grid.x)<.04;
            float reach=abs(grid.x)-w;
            if(kind.y>1.5){
              // A broadleaf is a gathering of rounded clumps.
              vec2 o=vec2(grid.x,(grid.y-.54)*2.08);float turn=atan(o.y,o.x)*1.9099+kind.w*40.;
              reach=length(o)-(.70+.20*n1(turn)+.13*n1(turn*2.7+9.)+.05*n1(turn*9.));
            }
            if(reach>0.&&!trunk)discard;
            float u=clamp(grid.x/max(w,.02),-1.,1.);
            float clump=hash(floor(vec2(grid.x*9.+kind.w*50.,grid.y*(kind.y<1.5?26.:13.)+.4*abs(grid.x)*9.)));
            vec3 N=normalize(right*u*.9+toEye*sqrt(max(0.,1.-u*u))+vec3(0.,.25+.5*(clump-.5),0.));
            lit=.42+.78*max(0.,dot(N,sun))*(.55+.45*clump)+.20*grid.y-.24*(1.-smoothstep(.0,.4,grid.y));
          }else{
            // The wood on the slope, row behind row of crowns, front row first.
            float S=kind.z*.62,rows=S*.44,H=S*1.75,px=fwidth(grid.x)/S;
            float far=kind.x/(.83-.38*porch);
            // The ground under the wood rolls, so no two rows of crowns stay level.
            vec2 q=grid+vec2(0.,S*(1.9*n2(grid/(S*vec2(4.3,5.1)))+.9*n2(grid/(S*vec2(1.7,2.3))+5.)));
            // The slope runs away from the eye as it climbs. A tree on it stands upright all the same.
            float climb=1.4*dot(normalize(vec3(at.x,0.,at.z)),right);
            lit=.34;
            for(int i=0;i<4;i++){
              float r=floor((q.y-H)/rows)+1.+float(i),x=(q.x+(q.y-r*rows)*climb)/S+.5*mod(r,2.)+7.*hash(vec2(r,3.)),c=floor(x);
              float a=hash(vec2(c,r)),b=hash(vec2(c+19.,r));
              float t=(q.y-r*rows)/(H*(.62+.38*a)),u=(x-c-.5-.3*(b-.5))/(b<.26?.52:.40);
              float w=b<.26?sqrt(max(0.,1.-(t*1.7-.7)*(t*1.7-.7))):pow(max(0.,1.-t),.7)*(.74+.26*fract(t*6.+a*5.));
              // The outline is uneven and the crown is made of clumps of leaves, not of one smooth ball.
              float clump=n2(vec2(u*7.+a*37.,t*8.+b*19.)),ragged=(w*(.80+.42*n1(t*7.+a*31.+sign(u)*5.)));
              if(t<1.&&abs(u)<ragged){
                u/=max(w,.05);
                vec3 N=normalize(right*u+toEye*sqrt(max(0.,1.-u*u))+vec3(0.,.55,0.));
                lit=(.40+.72*max(0.,dot(N,sun))+.28*t)*(.72+.46*a)*(.66+.68*clump);break;
              }
            }
            // Past the point where a crown is a pixel wide only its average tone is left.
            lit=mix(lit,.80,max(smoothstep(.14,.50,px),mix(.34,1.,smoothstep(.09,.60,far))));
            // Spurs and gullies run down the slope, older stands are darker than young ones.
            vec2 g=vec2(grid.x+.55*grid.y,grid.y*.45)/(S*9.);
            float spur=n2(g+.7*n2(g*.6+3.)),stand=n2(grid/(S*vec2(15.,8.))+11.);
            float relief=mix(1.,.30,smoothstep(.12,.60,far));
            lit*=mix(1.,(.70+.60*spur)*(.86+.28*stand),relief)*mix(.86,.94,far);
            // From a valley away a mountain is read by its spurs: a lit flank and a shaded one, side by side,
            // branching as they come down, with the shadow of a cloud lying over one of them.
            // (One size per ridge. It once followed the haze, which thickens down the slope, and since the way along a ridge
            // is counted in kilometres the pattern sheared into rice terraces.)
            float M=S*(15.+24.*clamp((kind.z-2.)*.47,0.,.74));
            // Spurs leave the main ridge to both sides and split as they come down, side by side they made a curtain.
            float lean=1.1*(n2(vec2(grid.x/(M*9.)+3.,.5))-.5);
            vec2 m=vec2(grid.x+(lean+.9*(n2(vec2(grid.x/(M*2.7)+9.,grid.y/(M*2.1)))-.5))*grid.y,grid.y*1.02)/M;
            vec2 bend=vec2(n2(m*1.7+4.),n2(m*1.3+17.))-.5;
            float fine=fwidth(grid.x)/M;
            vec2 flanks=vec2(0.);float crease=0.;
            vec2 q1=m*1.15+.80*bend,step1=vec2(.085,.075);float w=1.;
            for(int i=0;i<5;i++){
              float show=w*(1.-smoothstep(.16,.42,fine*exp2(1.2*float(i))));
              if(show<.02)break;
              float r0=1.-abs(2.*n2(q1)-1.),r1=1.-abs(2.*n2(q1+step1)-1.);
              flanks+=vec2((r1-r0)*show,show);crease+=show*(1.-r0)*(1.-r0);
              // each smaller spur lies across the one that carries it
              q1=mat2(.86,.51,-.51,.86)*q1*2.17+vec2(31.,17.);w*=.72;
            }
            float flank=clamp(flanks.x*2.1,-1.,1.);crease/=max(flanks.y,.01);
            float cloud=smoothstep(.36,.66,n2(grid/(M*vec2(2.6,1.3))+53.));
            // Wood fills the gullies and thins out over the spurs, where scree and bare rock take the light.
            float wood_=n2(grid/(M*vec2(.42,.30))+71.),bare=smoothstep(.50,.80,wood_+.9*(.5-crease)-.10);
            float grainy=hash(floor(grid/(M*.021)))-.5;
            lit*=mix(1.,(1.+.62*flank)*(1.-.42*crease)*(.86+.28*cloud)*(.90+.30*bare)*(1.+.16*grainy*(1.-bare)*(1.-smoothstep(.006,.020,fine))),smoothstep(.04,.40,far));
          }
          vec3 warm=mix(vec3(.94,1.,1.05),vec3(1.10,1.03,.82),clamp(lit-.5,0.,1.));
          vec3 c=mix(wood*lit*warm*1.12,mist,kind.x);
          gl_FragColor=vec4(c*(1.-smoothstep(.985,.993,paper)),paper);
        }`
    });
    const ridge=new T.Mesh(g,mat);
    ridge.name='Minamo | forested passes';
    ridge.userData.noPrepass=true;
    ridge.castShadow=ridge.receiveShadow=false;
    return ridge;
  }
  // Outside the garden the grazing view used to alias individual blades
  // into a bright ochre band. Filter the meadow at ground-cover scale and
  // bring its values toward the first stand of trees with distance.
  const SWARD=`
        vec3 sward(vec2 q,float d){
          float mottling=clamp(texture2D(field,q*.013).r+.8*texture2D(field,q*.072).g+.38*texture2D(field,q*.259).a-.62,0.,1.);
          float dry=smoothstep(.46,.72,texture2D(field,q*.031+.37).g);
          vec3 green=mix(vec3(.050,.070,.024),vec3(.166,.186,.066),mottling);
          green=mix(green,vec3(.205,.178,.084),.42*dry);
          return mix(green,vec3(.082,.107,.068),.70*smoothstep(18.,62.,d));
        }`;
  // Long grass between the garden wall and the wood. Real blades, so the edge of the meadow stands against
  // the trees the way it does outdoors. Tufts thin out with distance and take on the tone of the ground.
  function grasses(height,X,Z,ground,compact){
    const rand=(n=>()=>{n=(n*16807)%2147483647;return n/2147483647})(60127);
    const P=[],I=[],blades=compact?5:8;
    for(let b=0;b<blades;b++){
      const a=b*2.4+rand(),out=.05+.09*rand(),h=.55+.45*rand(),w=.0065+.005*rand(),seed=b>=blades-2?1:0;
      const n=P.length/4,H=seed?1.28*h+.2:h,tall=seed?.55:1;
      for(let k=0;k<3;k++){
        const t=k/2,reach=out*(.25*t+1.5*t*t);
        for(const s of k<2?[-1,1]:[0]){
          const q=w*tall*(1-.35*t);
          P.push(Math.cos(a)*reach-s*q*Math.sin(a),H*(t-.12*t*t),Math.sin(a)*reach+s*q*Math.cos(a),seed);
        }
        if(k===1)I.push(n,n+1,n+2,n+1,n+3,n+2);
        if(k===2)I.push(n+2,n+3,n+4);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(P,4));geo.setIndex(I);
    const root=new T.Group();root.name='Minamo | long grass';
    const mat=new T.ShaderMaterial({name:'Minamo | long grass',side:T.DoubleSide,uniforms:ground.uniforms,
      vertexShader:`
        attribute vec4 at,make;
        varying vec3 p;varying vec4 k;varying float far;
        void main(){
          float t=clamp(position.y,0.,1.),c=cos(make.x),s=sin(make.x);
          far=length(cameraPosition-at.xyz);
          // Wider with distance, so a tuft covers what several would.
          vec3 v=position.xyz*make.y;v.xz*=1.+far*.045;
          p=at.xyz+vec3(c*v.x+s*v.z+make.z*t*t*make.y,v.y,c*v.z-s*v.x+.4*make.z*t*t*make.y);
          k=vec4(t,make.w,at.w,0.);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 p;varying vec4 k;varying float far;
        uniform float paper,dusk;uniform sampler2D field;
        ${SWARD}
        void main(){
          vec3 base=sward(p.xz,far);
          vec3 V=normalize(cameraPosition-p),sun=normalize(vec3(1.21,1.,-.76));
          float glow=pow(max(0.,dot(-V,sun)),2.);
          vec3 c=base*mix(.34,1.42,pow(max(k.x,1e-4),.8))*(.74+.52*k.y);
          c=mix(c,c*vec3(1.28,1.08,.62),smoothstep(.55,1.,k.x)*(.35+.65*k.z));
          c+=base*vec3(1.3,1.2,.5)*glow*k.x;
          c*=mix(vec3(1.),vec3(.038,.048,.081),dusk);
          gl_FragColor=vec4(c*(1.-smoothstep(.985,.993,paper)),paper);
        }`});
    // West to east along the south wall, then the ground past the east wall.
    const bed=(x0,x1,z0,z1,count,edge)=>{
      const A=[],M=[];
      for(let i=0;i<count;i++){
        const d=Math.pow(rand(),1.9),x=edge==='z'?x0+(x1-x0)*rand():x0+(x1-x0)*d;
        let z=edge==='z'?z0+(z1-z0)*d:z0+(z1-z0)*rand();
        // The spring garden reaches past the wall line. Nothing grows through its banks.
        if(x>39.5&&x<66.5&&z<55.3+1.3*Math.sin(x*.9))z+=5.2;
        A.push(X(x),height(x,z)-.03,Z(z),rand()<.3?1:0);
        M.push(rand()*6.283,.20+.24*rand()+.10*d,(rand()-.35)*.5,rand());
      }
      const g=new T.InstancedBufferGeometry();
      g.setIndex(geo.index);g.setAttribute('position',geo.attributes.position);
      g.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(A),4));
      g.setAttribute('make',new T.InstancedBufferAttribute(new Float32Array(M),4));
      g.instanceCount=count;
      const box=new T.Box3().setFromPoints([new T.Vector3(X(x0),-1,Z(z0)),new T.Vector3(X(x1),3,Z(z1))]);
      g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere());
      const m=new T.Mesh(g,mat);m.name=root.name;m.userData.noPrepass=true;root.add(m);
      return m;
    };
    const n=compact?700:2300;
    for(let x=6;x<78;x+=12)bed(x,x+12,51.1,92,n,'z');
    for(let z=22;z<52;z+=15)bed(76.2,112,z,z+15,n,'x');
    // North of the house too, for the bedroom window that looks that way. The ground there was left bare.
    root.userData.north=[];
    for(let x=4;x<34;x+=10)root.userData.north.push(bed(x,x+10,-2.9,-30,compact?900:3000,'z'));
    return root;
  }
  function verge(geo,sky,entry,field){
    const material=new T.ShaderMaterial({
      name:'Minamo | low meadow',
      uniforms:{field,paper:sky.uniforms.paper,dusk:entry.surface.uniforms.dusk},
      vertexShader:`
        varying vec3 p;
        varying float slope;
        void main(){
          p=position;
          slope=.85+.15*dot(normal,normalize(vec3(-1.,1.,.85)));
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 p;
        varying float slope;
        uniform float paper,dusk;
        uniform sampler2D field;
        ${SWARD}
        void main(){
          float d=length(cameraPosition-p);
          vec3 green=sward(p.xz,d)*slope;
          // The lay of the grass. Whatever the distance, tufts six to a dozen pixels wide, read from two sheets of the same
          // field turned against each other so that no patch ever comes round again. (One sheet repeated every metre and a
          // half, and from above the drive the hillside was a printed carpet.)
          float fp=max(length(fwidth(p.xz))*.62,.0012),step_=log2(clamp(.022/fp,.012,3.)),whole=floor(step_),part=smoothstep(.25,.75,step_-whole);
          vec2 q=mat2(.829,-.559,.559,.829)*p.xz;
          float s0=exp2(whole),s1=s0*2.;
          vec2 lie=vec2(1.,.46);
          float a0=texture2D(field,p.xz*lie*s0).r+texture2D(field,q*lie.yx*s0*1.37+.31).g-1.;
          float a1=texture2D(field,p.xz*lie*s1).r+texture2D(field,q*lie.yx*s1*1.37+.31).g-1.;
          float lay=mix(a0,a1,part),tuft=texture2D(field,q*s1*3.1).b+texture2D(field,p.xz*s1*2.3+.6).r-1.;
          // Broad swathes the wind has combed, longer and drier in some, short and green in others.
          float swathe=texture2D(field,p.xz*vec2(.021,.034)+.2).r+.6*texture2D(field,q*.071).g-.8;
          green*=1.+.95*lay+.62*tuft+.5*swathe;
          green=mix(green,green*vec3(1.42,1.20,.62),clamp(.9*swathe+.7*max(lay,0.),0.,.75));
          green*=mix(.52,1.,smoothstep(7.,34.,d));
          green*=mix(vec3(1.),vec3(.038,.048,.081),dusk);
          gl_FragColor=vec4(green*(1.-smoothstep(.985,.993,paper)),paper);
        }`
    });
    const mesh=new T.Mesh(geo,material);
    mesh.name='Minamo | outer meadow';
    mesh.userData.ground=mesh.userData.noPrepass=true;
    return mesh;
  }
  host.MinamoHorizon={create,verge,grasses};
})(globalThis);
