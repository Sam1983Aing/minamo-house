// Cache the light on fixed planting and masonry. Neither the observer nor
// the moving doors are baked. Render these maps once per context.
(function(host){
  'use strict';
  const T=host.THREE;
  host.SerraCourtLight=function(renderer,plants,wall,surface){
    const prior=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color());
    const alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap;
    const enabled=shadows.enabled;
    shadows.enabled=false;
    const scene=new T.Scene();
    const uniforms=surface.uniforms;
    const sun=new T.OrthographicCamera(-8,8,6,-6,.1,38);
    const focus=new T.Vector3(0,1.56,3.71);
    sun.position.copy(focus).addScaledVector(new T.Vector3(-.618,.398,.679),18.);
    sun.lookAt(focus);sun.updateMatrixWorld();
    uniforms.sunView.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    const atlas=new T.WebGLRenderTarget(2048,1536,{format:T.RedFormat});
    const depth=new T.DepthTexture(2048,1536,T.UnsignedIntType);
    depth.compareFunction=T.LessEqualCompare;
    depth.minFilter=depth.magFilter=T.LinearFilter;
    atlas.depthTexture=depth;
    const floor=new T.WebGLRenderTarget(768,768,{format:T.RedFormat,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,magFilter:T.LinearFilter});
    // Project onto the facade and generate a filter pyramid. Four metres
    // away the branches make a much softer edge than at the tree's feet.
    const mask=new T.WebGLRenderTarget(1536,768,{format:T.RedFormat,
      depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    const card=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
        varying vec2 tex;
        uniform highp sampler2DShadow depth;
        uniform mat4 sunView;
        void main(){
          vec3 p=vec3(tex*vec2(16.,8.)-vec2(8.,1.5),0.);
          vec3 pr=(sunView*vec4(p,1.)).xyz*.5+.5;
          float v=texture(depth,pr);
          if(min(pr.x,pr.y)<0.||max(pr.x,pr.y)>1.)v=1.;
          gl_FragColor=vec4(v,0.,0.,1.);
        }`,
      uniforms:{depth:{value:depth},sunView:uniforms.sunView}
    }));
    card.frustumCulled=false;
    const ground=new T.OrthographicCamera(-6.5,6.5,6.5,-6.5,.05,10);
    ground.position.set(0,8,6.5);ground.up.set(0,0,-1);ground.lookAt(0,0,6.5);
    // One periodic field of hand-sized and fine chips. The output contains
    // reflected light and contact, prefiltered for the oblique view at the sill.
    const pebble=new T.WebGLRenderTarget(1024,1024,{format:T.RedFormat,depthBuffer:false,
      anisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy()),
      minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
      wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping});
    const chipMat=new T.ShaderMaterial({
      vertexShader:card.material.vertexShader,
      fragmentShader:`
        varying vec2 tex;
        vec3 hash(vec2 q){
          vec3 p=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
          p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yzz)*p.zyx);
        }
        float chipping(vec2 p,float count){
          vec2 stone=vec2(0.);
          vec2 f=fract(p*count);
          float near=100.,next=112.,type=0.;
          for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            vec2 cell=vec2(float(i),float(j));
            vec3 h=hash(mod(floor(p*count)+cell,count));
            vec2 q=f-(cell+.11+.78*h.xy);
            float d=dot(q,q)+.076*q.x*q.y;
            if(d<near){
              next=near;near=d;type=h.z;stone=q;
            }else next=min(next,d);
          }
          float edge=sqrt(next)-sqrt(near);
          float chip=.33+.49*type+.46*dot(stone,vec2(-.88,.48));
          float rim=smoothstep(.01,.11,edge);
          return mix(.072,chip,rim);
        }
        void main(){
          float small=chipping(tex.yx,133.);
          float large=chipping(tex,74.);
          float r=hash(floor(tex*1024.)).r-.5;
          gl_FragColor=vec4(large*.743+small*.326+r*.29,0.,0.,1.);
        }`
    });
    const material=new T.ShaderMaterial({side:T.DoubleSide,
      vertexShader:'varying float height;void main(){height=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float limit;varying float height;void main(){if(height>limit)discard;gl_FragColor=vec4(height,0.,0.,1.);}',
      uniforms:{limit:{value:50}}});
    function add(m){scene.add(new T.Mesh(m.geometry,material))}
    for(const m of plants.children)add(m);
    try{
      renderer.setClearColor(0,0);
      renderer.setRenderTarget(atlas);renderer.clear();renderer.render(scene,sun);
      renderer.setRenderTarget(mask);renderer.render(card,sun);
      uniforms.mask.value=mask.texture;
      uniforms.pebbles.value=pebble.texture;
      const chips=new T.Mesh(card.geometry,chipMat);chips.frustumCulled=false;
      renderer.setRenderTarget(pebble);renderer.render(chips,sun);
      add(wall);
      material.uniforms.limit.value=1.;
      renderer.setRenderTarget(floor);renderer.clear();renderer.render(scene,ground);
      uniforms.crown.value=depth;
      uniforms.terrain.value=floor.texture;
    }finally{
      card.geometry.dispose();card.material.dispose();chipMat.dispose();material.dispose();
      renderer.setRenderTarget(prior);renderer.setClearColor(clear,alpha);
      shadows.enabled=enabled;
    }
    return {atlas,floor,mask,pebble};
  };
})(globalThis);
