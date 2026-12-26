// Casa Serra | living moss. The mounds of every garden share one pile of
// fine shoots, grown in the shader on thin shells above the same geometry.
// No textures. The mound keeps its own light, survey front and paper.
(function(host){
  'use strict';
  const T=host.THREE;
  // Where the walk stands. Set once a frame. Off while the shaders warm up.
  const eye={at:new T.Vector3(),on:false};
  // The noise is looked up in the block of rock.js, on a tilted slice of it, so the pattern never comes round again.
  const chunk=()=>`${host.SerraRock.look}
    float plHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float plNoise(vec2 p){return textureLod(rkVol,vec3(p,dot(p,vec2(.137,.091)))*.0416666667+.0052083333,0.).x;}
  `;
  const MAIN=/void\s+main\s*\(\s*(void)?\s*\)/;
  const rename=s=>s.replace(MAIN,'void moundMain()');
  // One shell shader, three naps. Each look says which part of a cell is
  // yarn or leaf at height h, and how the light falls from root to tip.
  const looks={
    moss:{rise:.021,cell:.0072,layers:12,root:.52,body:`
          // Cushions of a few centimetres, each with its own height and lean.
          float cushion=plNoise(q*27.),drift=plNoise(q*8.3+4.7);
          vec2 comb=vec2(plNoise(q*19.+2.),plNoise(q*19.+41.))-.5;
          // The lattice stands at an odd angle with every other row shifted, so no weave shows from afar.
          vec2 g=mat2(.829,.559,-.559,.829)*(q+comb*h*h*.021)/c;g.x+=.5*mod(floor(g.y),2.);
          vec2 id=floor(g),f=fract(g)-.5;
          float r1=plHash(id+17.),r2=plHash(id.yx+5.3);
          f-=(vec2(r1,r2)-.5)*.62;
          float tall=(.34+.66*r2)*(.36+.74*cushion);
          float stem=h/max(tall,.02);
          if(stem>=1.)discard;
          // A shoot is a small star of leaves: broad low down, pointed at the tip.
          float petals=.80+.20*cos(atan(f.y,f.x)*5.+r1*6.28);
          if(length(f)>.60*petals*sqrt(1.-stem*stem)+.03)discard;
          vec3 tone=mix(vec3(.86,1.,.98),vec3(1.20,1.06,.62),clamp(stem*.75+.55*(drift-.42)+.3*(r2-.5),0.,1.));
          tone*=mix(.44,1.46,pow(h,.8))*(.80+.42*r1);`},
    // Cut wool. Even height, tufts set in rows, brushed one way in some places
    // and back in others, which is what makes a real rug light and dark.
    rug:{rise:.0105,cell:.0046,layers:9,root:.60,body:CARVE=>`
          float brushed=plNoise(q*3.1+9.)-.5+.6*(plNoise(q*11.)-.5);
          vec2 comb=vec2(.75,.32)*brushed+.35*(vec2(plNoise(q*31.+2.),plNoise(q*31.+41.))-.5);
          vec2 g=(q+comb*h*h*.012)/c;g.x+=.5*mod(floor(g.y),2.);
          vec2 id=floor(g),f=fract(g)-.5;
          float r1=plHash(id+17.),r2=plHash(id.yx+5.3);
          f-=(vec2(r1,r2)-.5)*.34;
          float carved=${CARVE};
          float tall=(.74+.26*r2)*carved,stem=h/tall;
          if(stem>=1.)discard;
          if(length(f)>.57-.24*stem*stem)discard;
          vec3 tone=vec3(mix(.58,1.24,pow(h,.9))*(.87+.26*r1)*(1.+.34*brushed)*mix(.80,1.,carved));`},
    // Boucle. Small curled loops lying at random over a dense ground.
    wool:{rise:.0062,cell:.0068,layers:7,root:.66,body:`
          vec2 g=q/c;
          vec2 id=floor(g),f=fract(g)-.5;
          float r1=plHash(id+17.),r2=plHash(id.yx+5.3);
          f-=(vec2(r1,r2)-.5)*.5;
          float turn=6.283*r1,cs=cos(turn),sn=sin(turn);
          f=vec2(cs*f.x+sn*f.y,(cs*f.y-sn*f.x)*1.32);
          float ring=abs(length(f)-.29),yarn=.205*sqrt(max(0.,1.-h*h));
          float tall=.45+.55*r2;
          if(h>tall||ring>yarn+.02)discard;
          float round=1.-ring/max(yarn,.01);
          vec3 tone=vec3(mix(.60,1.22,pow(h/tall,.8))*(.88+.24*r2)*(.86+.18*round));`}
  };
  // The bare mound shows between the shoots, so it stands in their shade.
  // The test runs on the material kind, the granite beside it is untouched.
  function bed(material,kinds,varying,far,depth){
    const id=kinds.join();
    material.userData.beds=material.userData.beds||new Set();
    if(material.userData.beds.has(id))return;
    material.userData.beds.add(id);
    const inner='mound'+material.userData.beds.size;
    const test=kinds.map(k=>`abs(${varying}.x-${k.toFixed(1)})<.5`).join('||');
    material.uniforms.pileReach=material.uniforms.pileReach||{value:1};
    material.fragmentShader=(material.fragmentShader).replace(MAIN,`void ${inner}()`)+`
      ${material.userData.beds.size===1?'uniform float pileReach;':''}
      void main(){
        ${inner}();
        if((${test})&&gl_FragColor.a<.5)
          gl_FragColor.rgb*=mix(1.,${depth.toFixed(3)},pileReach*(1.-smoothstep(${far[0].toFixed(1)},${far[1].toFixed(1)},1./gl_FragCoord.w)));
      }`;
  }
  function grow(mesh,{kinds,varying='tag',look='moss',low=false,rise=looks[look].rise,cell=looks[look].cell,layers=low?Math.ceil(looks[look].layers*.55):looks[look].layers,carve='1.',extra='',keep=null,reach=[9.5,18.],tint=[1,1,1],mirror=null}){
    const g=mesh.geometry,a=g.attributes.stock,ix=g.index,pos=g.attributes.position;
    const patches=new Map(),set=new Set(kinds),side=4.5;
    const J=ix.array,A=a.array,O=pos.array;
    let last=null,into=null;
    for(let i=0;i<ix.count;i+=3){
      const p=J[i],q=J[i+1],r=J[i+2];
      if(!set.has(A[p*4])||!set.has(A[q*4])||!set.has(A[r*4]))continue;
      if(keep&&!keep(O[p*3],O[p*3+1],O[p*3+2]))continue;
      const key=Math.floor(O[p*3]/side)*65536+Math.floor(O[p*3+2]/side);
      if(key!==last){last=key;into=patches.get(key);if(!into)patches.set(key,into=[])}
      into.push(p,q,r);
    }
    if(!patches.size)return null;
    // Outermost shell first: the shoots in front hide the ones behind.
    // A mound a few steps away needs fewer of them, so there are three sets.
    const sets=[layers,Math.max(4,Math.round(layers*.58)),Math.max(3,Math.round(layers*.34))].map(n=>{
      const l=new Float32Array(n);
      for(let j=0;j<n;j++)l[j]=(n-j)/n;
      return new T.InstancedBufferAttribute(l,1);
    });
    // Only the vertices of the mounds travel to the shells, in patches of a
    // few metres, so a bed out of reach costs nothing at all.
    function patch(out){
      const map=new Map(),P=[],N=[],S=[],I=[],n=g.attributes.normal.array;
      for(const v of out){
        let k=map.get(v);
        if(k===undefined){
          k=map.size;map.set(v,k);
          P.push(O[v*3],O[v*3+1],O[v*3+2]);N.push(n[v*3],n[v*3+1],n[v*3+2]);
          S.push(A[v*4],A[v*4+1],A[v*4+2],A[v*4+3]);
        }
        I.push(k);
      }
      const G=new T.InstancedBufferGeometry();
      G.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));
      G.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));
      G.setAttribute('stock',new T.BufferAttribute(new Float32Array(S),4));
      G.setIndex(new T.BufferAttribute(map.size>65535?new Uint32Array(I):new Uint16Array(I),1));
      G.computeBoundingSphere();G.boundingSphere.radius+=.05;
      return sets.map(shells=>{
        const L=new T.InstancedBufferGeometry();
        for(const name of ['position','normal','stock'])L.setAttribute(name,G.attributes[name]);
        L.setIndex(G.index);L.setAttribute('shell',shells);L.instanceCount=shells.count;
        L.boundingSphere=G.boundingSphere;
        return L;
      });
    }
    const base=mesh.material;
    const source={vertex:base.userData.moundVertex||base.vertexShader,fragment:base.userData.moundFragment||base.fragmentShader};
    base.userData.moundVertex=source.vertex;base.userData.moundFragment=source.fragment;
    // A pile is one kind of thing. Said out loud, the compiler throws the rest of the room's shader away: every pile was
    // as slow to build as the whole room it lies in.
    const only=f=>{
      if(kinds.length>1)return f;
      const k=kinds[0].toFixed(4),x=varying+'\\.x\\b';
      return f.replace(new RegExp('float k=(?:floor\\('+x+'\\+\\.5\\)|'+x+'),'),'const float k='+k+';float ').replace(new RegExp('\\b'+x,'g'),k);
    };
    const U={...base.uniforms,pileRise:{value:rise},pileCell:{value:cell},pileFar:{value:new T.Vector2(...reach)},
      pileTint:{value:new T.Vector3(...tint)},pileOn:{value:1}};
    const mat=new T.ShaderMaterial({name:(base.name||'Garden')+' | '+look+' pile',uniforms:U,defines:{...base.defines,PILE:1},side:T.FrontSide,
      vertexShader:rename(source.vertex)+`
        attribute float shell;
        uniform float pileRise,pileOn;
        ${mirror?`uniform float ${mirror};`:''}
        uniform vec2 pileFar;
        varying vec3 pileAt,pileN;
        varying vec2 pileH;
        void main(){
          moundMain();
          vec4 w=modelMatrix*vec4(position,1.);
          vec3 up=normalize(mat3(modelMatrix)*normal);
          float d=gl_Position.w;
          float near=(1.-smoothstep(pileFar.x,pileFar.y,d))*pileOn;
          // The nap leans a little downhill, as wet moss does.
          vec3 lean=vec3(up.x,-.62*(1.-abs(up.y)),up.z)*.42;
          w.xyz+=(up+lean*shell)*pileRise*shell*near;
          pileAt=position;pileN=up;pileH=vec2(shell,near);
          gl_Position=near<.004${mirror?`||${mirror}>.5`:''}?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader:chunk()+only(rename(source.fragment))+extra+`
        uniform float pileCell;
        uniform vec3 pileTint;
        varying vec3 pileAt,pileN;
        varying vec2 pileH;
        void main(){
          vec3 a=abs(pileN);
          vec2 q=a.y>.52?pileAt.xz:(a.x>a.z?pileAt.zy:pileAt.xy);
          // Shoots widen with distance, patch by patch, before one is finer than a pixel.
          float px=length(fwidth(q))*.72;
          float level=max(0.,log2(max(px,1e-5)*2.1/pileCell));
          level=floor(level+plHash(floor(q*9.))*.98);
          float c=pileCell*exp2(level);
          float h=pileH.x;
          ${typeof looks[look].body==='function'?looks[look].body(carve):looks[look].body}
          moundMain();
          // The shoots come up behind the gold line, from the root. (They were left out of the whole band, and every
          // cushion near the line showed its bare, angular mound.)
          if(gl_FragColor.a>.5||h>1.+gl_FragColor.a/.42)discard;
          gl_FragColor.rgb*=tone*pileTint;
        }`});
    const root=new T.Group();root.name=(mesh.name||'Mound')+' | '+look+' pile';
    root.position.copy(mesh.position);root.quaternion.copy(mesh.quaternion);root.scale.copy(mesh.scale);
    const centre=new T.Vector3();
    for(const [key,out] of patches){
      const lods=patch(out),pile=new T.Mesh(lods[0],mat),ball=lods[0].boundingSphere;
      pile.name=root.name+' '+key;
      pile.userData.noPrepass=true;pile.renderOrder=mesh.renderOrder;
      pile.castShadow=pile.receiveShadow=false;
      // Shown with its mound, and still free to step out of the depth prepass.
      let own=true;
      Object.defineProperty(pile,'visible',{set(v){own=v},get(){
        if(!own||!mesh.visible)return false;
        if(!eye.on)return true;
        centre.copy(ball.center).applyMatrix4(pile.matrixWorld);
        const d=centre.distanceTo(eye.at)-ball.radius;
        pile.geometry=lods[d<reach[0]*.22?0:d<reach[0]*.52?1:2];
        return d<reach[1];
      }});
      root.add(pile);
    }
    bed(base,kinds,varying,reach,looks[look].root);
    return root;
  }
  // Counts the frames, so patterns of samples differ from one to the next and average out.
  host.SerraPile={grow,eye,beat:{value:0}};
})(globalThis);
