// The house retains its walk keys, lighting, scans, renderer and post passes.
// Only the host owns scrolling and the clock. The tour consumes explicit poses,
// normally off the page thread. Never start a second animation loop here.
(function(FX) {
  'use strict';
  const host=globalThis.SerraWalk;
  const {K,KEY,TRACK,sampleKeys,mapScroll}=SerraRoute;
  const DEG=Math.PI/180;
  FX.experience=cfg=>{
    const canvas=host.canvas;
    // Only the last survey uses coverage. Every other finished frame
    // writes opaque pixels, including the opening door handoff.
    const context=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance'})
      ||canvas.getContext('webgl2',{alpha:true,antialias:false});
    if(!context){host.notify({kind:'lost'});return}
    const renderer=new THREE.WebGLRenderer({canvas,context,antialias:false,powerPreference:'high-performance'});
    const gl=renderer.getContext();
    if(host.size.compact){
      // WebKit can return null when an otherwise valid shader has no
      // diagnostic message. r160 calls .trim() on both strings. Retain
      // real diagnostics and still check context loss and link status.
      for(const key of ['getShaderInfoLog','getProgramInfoLog']){
        const read=gl[key].bind(gl);
        gl[key]=handle=>read(handle)??'';
      }
    }
    canvas.addEventListener('webglcontextlost',()=>{
      host.notify({kind:'lost'});
    });
    if(!renderer.capabilities.isWebGL2)throw Error('The walkthrough needs WebGL 2');
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,5000);
    const post=new FX.Finisher(renderer,cfg.postOptions);
    const P=Object.assign({exposure:1,contrast:1,saturation:1,warmth:0,tint:0,ao:.8,aoRadius:.6,
      bloomAmt:.25,bloomThreshold:1.1,halation:.08,vignette:.32,grain:.022,chroma:.0012,
      fadeBlack:0,vintage:0,print:0,dof:0,focus:10,paperOn:0,ink:0,inkReal:0,paperTex:1,time:0},cfg.post);
    const C=Object.assign({fitAspect:1.5},cfg.options);
    const {low:LOW}=host.size;
    let reduced=host.size.reduced;
    const cam={},target=new THREE.Vector3(),projected=new THREE.Vector3();
    let world, W,H, clock=0;
    function applyCamera(c){
      const fov=Math.exp(c.lf),frame=Math.exp(c.lfr),dist=frame/(2*Math.tan(fov*DEG*.5));
      const fit=Math.pow(Math.max(1,C.fitAspect/camera.aspect),.6),cp=Math.cos(c.pitch*DEG);
      camera.position.set(c.tx+Math.sin(c.yaw*DEG)*cp*dist,c.ty+Math.sin(c.pitch*DEG)*dist,c.tz+Math.cos(c.yaw*DEG)*cp*dist);
      camera.lookAt(target.set(c.tx,c.ty,c.tz));camera.rotateZ(c.roll*DEG);
      camera.fov=2*Math.atan(Math.tan(fov*DEG*.5)*fit)/DEG;
      camera.near=Math.max(.05,Math.min(30,dist*.02));camera.far=Math.max(2000,dist*6);
      camera.updateProjectionMatrix();
      if(c.rise){
        camera.projectionMatrix.elements[9]-=c.rise*camera.projectionMatrix.elements[5];
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      camera.updateMatrixWorld();return dist
    }
    function resize(size){
      W=size.w;H=size.h;reduced=ctx.reduced=size.reduced;
      const dpr=Math.min(size.dpr,2,size.compact?Math.sqrt(2.45e6/(W*H)):2);
      renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);
      camera.aspect=W/H;camera.updateProjectionMatrix();
      const w=Math.max(2,Math.round(W*dpr)),h=Math.max(2,Math.round(H*dpr));
      post.setSize(Math.ceil(w*.5),Math.ceil(h*.5),w,h)
    }
    const ctx={scene,renderer,camera,post,P,K,KEY,C,LOW,reduced,cam,
      get world(){return world},get W(){return W},get H(){return H},get vh(){return H},
      at:(id,part)=>K[KEY[id]][part||'h0'],span:(x,a,b)=>FX.clamp01((x-a)/(b-a)),
      project(v,out){projected.copy(v).project(camera);out[0]=(.5+.5*projected.x)*W;out[1]=(.5-.5*projected.y)*H;out[2]=projected.z;return out},
      setProgress:(p,stage)=>host.notify({kind:'progress',p,stage}),sampleKeys,applyCamera,mapScroll
    };
    const st={};
    function render({s,dt,ptr,custom,postData,wind}){
      const m=mapScroll(s);
      if(!reduced)clock+=Math.min(.05,dt);
      sampleKeys(m.idx,cam);
      cam.lfr+=Math.log(1-.05*m.push);
      cam.yaw+=1.2*m.push*(m.key%2?-1:1);
      if(!reduced){
        const k=C.parallax*(.3+.7*Math.min(1,Math.exp(cam.lf)/40))*SerraLens.ease(s,K[KEY.hall].h0,K[KEY.hall].h0+28);
        cam.yaw+=ptr.sx*k;cam.pitch-=ptr.sy*k*.5;
      }
      Object.assign(st,{sD:s,m,t:clock,dt,ptr,wind});
      globalThis.__cam=custom;globalThis.__P=postData;
      cfg.camera(ctx,st,cam);st.dist=applyCamera(cam);
      st.flat=1-FX.smooth(FX.clamp01(m.idx));
      const {scan,clear}=SerraRoute.RETURN;
      P.returnScan=Math.min(1,Math.max(0,(s-scan)/(clear-scan)));
      P.time=clock;cfg.frame(ctx,st);
      if(world.update)world.update(st.t,camera,st);
      const near=globalThis.SerraSight&&SerraSight.hide(scene,renderer,s,custom);
      post.render(scene,camera,P);
      if(near)SerraSight.show()
    }
    function checkPath(){
      const hits=[];
      // Traverse the actual scroll track. The common landing, framing and
      // lens holds move the eye after the orbit keys have been evaluated.
      for(let i=0;i<=(TRACK-100)*2;i++){
        const s=i*.5,m=mapScroll(s),idx=m.idx;
        sampleKeys(idx,cam);
        cam.lfr+=Math.log(1-.05*m.push);
        cam.yaw+=1.2*m.push*(m.key%2?-1:1);
        cfg.camera(ctx,{m,sD:s},cam);
        applyCamera(cam);
        for(const c of world.colliders)if(c.box.containsPoint(camera.position))
          hits.push({idx,s,id:c.id,p:camera.position.toArray().map(x=>+x.toFixed(1))})
      }
      return hits
    }
    async function boot(){
      resize(host.size);
      world=await cfg.build(ctx);
      applyCamera(sampleKeys(0,cam));
      const stamps=globalThis.__bootT;
      stamps.world=Math.round(performance.now());
      const seen=new Set();
      function upload(t){
        if(t?.isTexture&&!seen.has(t)){seen.add(t);renderer.initTexture(t)}
      }
      scene.traverse(o=>{
        for(const mat of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){
          for(const key in mat)upload(mat[key]);
          if(mat.uniforms)for(const u of Object.values(mat.uniforms))upload(u.value)
        }
      });
      (world.preload||[]).forEach(upload);
      await host.allowGPU();
      if(world.precompile)world.precompile();
      if(gl.isContextLost()){host.notify({kind:'lost'});return}
      stamps.precompile=Math.round(performance.now());
      stamps.programs=renderer.info.programs.length;
      const hits=checkPath();
      render({s:245.6,dt:1/60,ptr:{sx:0,sy:0}});
      host.render=render;host.resize=resize;host.ctx=ctx;
      host.notify({kind:'ready',stamps,hits,info:renderer.info.memory});
    }
    boot().catch(host.fail);
    return ctx
  };
})(window.FX);
