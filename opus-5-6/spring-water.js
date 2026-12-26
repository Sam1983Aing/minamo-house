// P5 | The spring uses the courtyard reflection target and caustic field.
// All motion is in metres and seconds. The lip and spray share the same hit.
(function(host){
  'use strict';
  const T=host.THREE,{basin:B,lip,flow}=SerraSpringPlan;
  const {optics,vertex,focusing}=SerraBasin;
  const fallTime=Math.sqrt(2*(lip[1]-B.h)/9.81);
  const impact=[lip[0]+flow*fallTime,lip[2]];
  const fragment=optics+`
    uniform vec2 hit;
    uniform float dusk;
    uniform vec4 pool;
    // Three submerged granite treads. Each surface is reached by a
    // refracted ray from the free surface, including the vertical risers.
    float floorDepth(vec2 p){
      vec2 q=abs(p-vec2(56.25,45.77));
      if(q.x<1.254&&q.y<.932)return .18+.226*min(2.,max(floor(q.y/.313),floor(max(q.x-.681,0.)/.196)+step(.689,q.x)));
      return .955;
    }
    vec3 granite(vec2 p,vec3 I,vec3 N,float t,float fp){
      vec3 ray=refract(I,N,.75);vec2 dir=ray.xz/max(.18,-ray.y);
      vec2 wall=mix(pool.xy,pool.zw,step(vec2(.0),dir));
      vec2 dist=abs(wall-p)/(abs(dir)+.0001);
      float limit=min(dist.x,dist.y);
      float low=0.,high=min(limit,.955);
      for(int j=0;j<8;j++){
        float y=(low+high)*.5;
        if(floorDepth(p+y*dir)>y)low=y;else high=y;
      }
      vec2 q=p+high*dir;
      bool side=high>limit-.005;
      vec2 uv=side?vec2(dist.x<dist.y?q.y:q.x,high):q;
      vec2 tile=uv*vec2(2.542,2.923);
      float seed=f(floor(tile)*.214).r;
      vec2 space=abs(fract(tile+.5)-.5);
      float seam=1.-smoothstep(.0,.012+fp,min(space.x,space.y));
      vec4 stone=f(uv*2.814);
      float grain=.491+.402*stone.r+.447*f(uv*13.91).b;
      float ao=(1.-.671*seam)*(.55+.778*seed)*(side?.669:1.);
      float sun=lightNet(q,t,high);
      float shade=.34+.66*smoothstep(.07,1.34,q.x-52.87+f(q*.522).b);
      vec3 trans=exp(-vec3(1.859,1.074,.912)*high/max(.145,-ray.y));
      vec3 base=mix(vec3(.447,.477,.332),vec3(.115,.216,.207),smoothstep(.27,.84,high));
      vec3 col=base*grain*ao*(.457+vec3(4.57,4.02,2.526)*sun*shade);
      return mix(vec3(.006,.034,.038),col,trans);
    }
    // Froth is bubbles carried outward. Two copies travel half a beat apart and trade places, so the pattern
    // keeps moving without ever stretching.
    float froth(vec2 at,vec2 away,float t,float density,float fp){
      float a=fract(t*1.15),b=fract(a+.5);
      vec2 u=(at-away*a*.24)*46.,v=(at-away*b*.24)*46.+17.;
      float n=mix(swell(u).z*.6+swell(u*2.3+5.).z*.4,swell(v).z*.6+swell(v*2.3+5.).z*.4,abs(2.*a-1.));
      return smoothstep(1.-density-.07-fp*12.,1.-density+.13+fp*12.,n+.06);
    }
    void main(){
      vec2 p=plan.xz;
      float delta=surveyFront(plan-vec3(56.25,.05,41.),phase,20.);
      if(delta>=1.55){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 world=plan-origin,I=normalize(world-cameraPosition);
      float t=seconds,fp=max(length(dFdx(p)),length(dFdy(p)));
      vec2 local=p-hit;
      vec2 l=vec2(local.x,sign(local.y)*max(0.,abs(local.y)-.152));
      float d=length(l);
      vec2 slope=ripples(p,t,fp)*.879;
      float rad=d;
      float wave=cos(43.6*rad-8.5*t)+.47*cos(71.*rad-13.9*t);
      float fade=(1.-smoothstep(.019,.071,fp))*exp(-1.941*rad);
      slope+=l/(rad+.005)*(.073*fade*wave)+.047*fade*(f(local*4.67-t*.3).rg-.5);
      vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 body=granite(p,I,N,t,fp);
      vec3 mirrorColour=reflectShore(I,N,world,slope);
      float F=.0204+.9796*pow(1.-sat(dot(N,-I)),5.);
      vec3 c=mix(body,mirrorColour,.108+.851*F)+sunlight(I,slope,p,t,fp);
      if(dusk>.5)c=mix(body*vec3(.058,.146,.223),mirrorColour,.098+.79*F);
      float edgeGap=min(min(p.x-52.74,59.76-p.x),min(p.y-45.78,48.86-p.y));
      c*=.67+.33*smoothstep(.0,.139,edgeGap);
      // White where the sheet strikes, lace further out, then only a few bubbles.
      vec2 away=l/(d+.004);
      float torn=swell(local*9.3-away*t*.31).z-.5;               // (the edge of the boil is torn, never an oval)
      float reach=d*(1.+.62*torn);
      float density=.90*exp(-reach*reach*62.)+.46*exp(-reach*4.3);
      float foam=froth(local,away,t,sat(density),fp);
      // bubbles pile up in clumps: their tops take the sky, the gaps keep the colour of the water
      float clump=swell(local*31.-away*t*1.3).z*.6+swell(local*74.-away*t*2.1).z*.4;
      vec3 white=mix(vec3(.30,.40,.38),vec3(.88,.89,.83),smoothstep(.22,.74,clump));
      c=mix(c,white*(dusk>.5?.22:1.),foam*(.50+.42*exp(-d*9.)));
      gl_FragColor=surveySurface(c,delta);
      if(gl_FragColor.a>-.0001)gl_FragColor.a=.004;      // alive, see fx-post
    }`;
  function waterfall(U,low){
    const b=new SerraEntry.Batch(),rng=SerraEntry.random(99108);
    const [x,h,z]=lip;
    // Separate strips leave gaps in the sheet. Gravitational acceleration
    // thins the fast lower end. Normals follow the tangent of each strip.
    // Shared crest across the sill, splitting into filaments as the sheet falls.
    const filaments=low?32:54;
    for(let j=0;j<filaments;j++){
      const pitch=.445/filaments,side=(j+.5)*pitch-.2225;
      const v=flow*(.979+.018*Math.sin(side*43)+.035*rng()),w=pitch*(.43+.11*rng());
      const start=b.p.length/3,skew=-side*.131+.053*(rng()-.5);
      for(let i=0;i<=21;i++){
        const u=i/21,t=u*fallTime*1.028;
        const n=new T.Vector3(9.81*t,v,0).normalize();
        for(const sign of [-1,1]){
          b.point(x+v*t-.002,h-.5*9.81*t*t,z+side+sign*(.503*pitch+(w-.503*pitch)*u)*(1.-u*u*.214)+t*skew,n.x,n.y,n.z,0,j,u,sign);
        }
        if(i){const a=start+2*i;b.i.push(a-2,a-1,a,a,a-1,a+1)}
      }
    }
    for(let i=0;i<(low?36:89);i++){
      const a=rng()*6.283,vel=.212+.696*rng(),s=.003+.0037*rng();
      const start=b.p.length/3,at=z+(rng()-.5)*.436;
      for(const [u,v] of [[-1,0],[0,1],[1,0],[0,-1]])
        b.point(impact[0]+u*s,B.h+.006+v*s*1.403,at,Math.cos(a),vel,Math.sin(a),1,i,vel,s);
      b.i.push(start,start+1,start+2,start+2,start+3,start);
    }
    const mat=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      vertexShader:`
        attribute vec4 stock;varying vec4 tag;varying vec3 p,n;uniform float seconds;
        void main(){
          tag=stock;n=normal;p=position;
          if(stock.x>.5){
            float t=fract(seconds*3.37+stock.y*.6177)*.268;
            p+=vec3(normal.x*.354*t,t*stock.z*1.22-4.905*t*t,normal.z*.457*t);
          }else{
            // Carry the crest variation downstream in the same flight time as the water.
            float travel=stock.z*${(fallTime*1.028).toFixed(6)}-seconds, across=position.z-${z.toFixed(4)};
            p.z+=stock.z*(.0031*sin(66.*across+17.*travel)+.00079*sin(stock.y*13.+28.*travel));
            p.x+=stock.z*.00162*sin(134.*across+31.*travel);
          }
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float seconds,phase;varying vec3 p,n;varying vec4 tag;
        ${SerraSurvey.field}
        void main(){
          if(p.y<${(B.h-.001).toFixed(4)})discard;
          float a=surveyFront(p-vec3(56.25,.05,41.),phase,20.);
          float s=tag.z*${(fallTime*1.028).toFixed(6)}-seconds,q=p.z-${z.toFixed(4)};
          float w=.5+.5*sin(q*157.+s*33.+1.96*cos(72.*q-s*9.));
          float ribbon=.5+.5*cos(q*85.+2.6*sin(q*38.+s*14.)+tag.z*5.2);
          float angle=clamp(dot(normalize(n),normalize(vec3(.95,.31,.19))),0.,1.);
          // A sheet, not strings: clear as glass where it leaves the stone, torn and white where it falls fast. Long folds
          // run down it at the speed of the water, fine threads only show between them.
          float fold=.5+.5*sin(q*47.+2.1*sin(q*21.+1.7)+.9*sin(s*11.)),fast=tag.z*tag.z;
          float tear=.5+.5*sin(q*61.+4.*sin(s*17.+q*9.)+s*46.);
          float white=.035+.10*w*(.3+.7*tag.z)+.24*fold*fold*(.35+.65*tag.z)+.42*fast*(.45+.55*tear)+.045*ribbon;
          white=mix(white+.34*pow(angle,18.)*(.4+.6*fold),.87+.09*w,tag.x);
          float alpha=(.10+.80*white+.10*fold)*(1.-smoothstep(-.49,.6,a));
          gl_FragColor=vec4(mix(vec3(.30,.50,.48),vec3(.97,1.,.982),smoothstep(.05,.7,white))*(.30+.75*white),alpha);
        }`});
    const mesh=b.mesh(mat,'P5 | Falling ribbons and spray');mesh.renderOrder=6;mesh.userData.noPrepass=true;
    return mesh;
  }
  function create(root,low,stock){
    const U={field:stock.field,dusk:stock.dusk,phase:stock.phase,seconds:stock.seconds,atlas:stock.atlas,
      mirrorOn:{value:0},mirror:{value:null},mirrorDepth:{value:null},
      reflectVP:{value:new T.Matrix4()},unproject:{value:new T.Matrix4()},
      hit:{value:new T.Vector2(...impact)},pool:{value:new T.Vector4(B.x0,B.y0,B.x1,B.y1)},caustics:{value:focusing()}};
    const geo=new T.PlaneGeometry(B.x1-B.x0,B.y1-B.y0);
    geo.rotateX(-Math.PI/2);geo.translate((B.x1+B.x0)/2,B.h,(B.y0+B.y1)/2);
    const water=new T.Mesh(geo,new T.ShaderMaterial({name:'P5 | Mountain spring',uniforms:U,vertexShader:vertex,fragmentShader:fragment}));
    water.name='P5 | Clear water';water.renderOrder=3;
    const spray=waterfall(U,low);root.add(water,spray);
    return {water,spray,reflect(m,on){
      U.mirrorOn.value=on&&water.visible?1:0;
      water.visible=true;
      if(!U.mirrorOn.value)return;
      U.mirror.value=m.rt.texture;U.mirrorDepth.value=m.rt.depthTexture;
      U.reflectVP.value.copy(m.mat.uniforms.uVP.value);
      U.unproject.value.copy(U.reflectVP.value).invert();
    }};
  }
  host.SerraSpringWater={create,fallTime,impact};
})(globalThis);
