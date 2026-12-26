import './lens.js';
import '../shared/survey.js';
import '../shared/entry-plan.js';
import '../arrival-light.js';
import '../shared/rock.js';
import '../shared/sway.js';
import '../shared/grains.js';
import '../arrival-materials.js';
import '../arrival-garden.js';
import '../arrival.js';
import {plantGarden} from './garden.js';
import {printPlan} from './print.js';
import {architecture} from './architecture.js';
import * as shaders from './materials.js';
const T=globalThis.THREE, lens=globalThis.SerraLens;
export function makeOpening(canvas,context,compact){
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,powerPreference:'high-performance',alpha:false});
  const scene=new T.Scene(),shadows=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,250);
  const pose={}, sun=new T.WebGLRenderTarget(1536,1344,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  const uniforms={
    blue:{value:new T.Vector3()},section:{value:0},dimensional:{value:0},approach:{value:0},relief:{value:0},
    scroll:{value:0},inkAmount:{value:1},notes:{value:null},box:{value:new T.Vector4()},sheet:{value:null},shadow:{value:sun.texture},res:{value:new T.Vector2()}
  };
  function material(vertexShader,fragmentShader,opts={}){
    return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,...opts});
  }
  const plane=new T.PlaneGeometry(800,800);
  plane.rotateX(-Math.PI/2);
  const page=new T.Mesh(plane,material(shaders.groundVertex,shaders.groundFragment));
  page.frustumCulled=false; scene.add(page);
  // Continue the stock right up to the horizon without a seam at the
  // ground plane's distant clip edge.
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),material(
    `varying vec3 world;
      void main(){
        world=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,.999999,1.);
      }`,
    shaders.stock+globalThis.SerraSky+globalThis.SerraClouds+globalThis.SerraSurvey.arrival+`
      uniform vec3 blue;uniform float dusk;
      void main(){
        vec3 d=normalize(world);
        vec3 c=skyClouds(d,entrySky(d,blue),normalize(vec3(-.618,.398,.679)),vec3(1.02,.985,.94)*(1.-.93*dusk),1.);
        c=pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));
        // The sky has no surface of its own. Let it take color as the
        // same survey crosses the top front edge of the entry canopy.
        float roof=arrivalFront(vec3(0.,5.17,2.28),scroll);
        c=mix(c,printSection(c),smoothstep(-1.2,1.55,roof));
        gl_FragColor=vec4(mix(washi(base),c,smoothstep(176.,217.,scroll)),1.);
      }`,{depthTest:false,depthWrite:false}));
  backdrop.renderOrder=-8;backdrop.frustumCulled=false;scene.add(backdrop);
  const unit=new T.BoxGeometry(1,1,1);
  const solid=material(shaders.memberVertex,shaders.memberFragment);
  const shadow=material(shaders.shadowVertex,shaders.shadowFragment);
  const glass=material(shaders.memberVertex,shaders.memberFragment,{transparent:true,depthWrite:false});
  function batch(items,mat,shape=unit){
    const geom=new T.InstancedBufferGeometry();
    geom.index=shape.index;
    geom.attributes.position=shape.attributes.position;
    geom.attributes.normal=shape.attributes.normal;
    geom.instanceCount=items.length;
    const attr=new T.InstancedInterleavedBuffer(new Float32Array(items.flat()),8);
    geom.setAttribute('centre',new T.InterleavedBufferAttribute(attr,4,0));
    geom.setAttribute('sizeAngle',new T.InterleavedBufferAttribute(attr,4,4));
    const m=new T.Mesh(geom,mat);m.frustumCulled=false;scene.add(m);return m
  }
  let sheet,model,stockId='',width,height,dpr;
  // Both canvases use this one planting. Flat ink is an overhead view of
  // these exact branches, including the outer pair, moss, sedge and rocks.
  function prepareGrove(){
    const start=performance.now();
    model.beds=globalThis.SerraEntry.grow();
    model.ink=globalThis.SerraLeafPrint(uniforms.scroll,uniforms.inkAmount);
    model.grove=globalThis.SerraEntry.plant(model.beds,model.ink);
    model.grove.position.set(-15,0,2);
    scene.add(model.grove);
    if(globalThis.__bootT)globalThis.__bootT.botanics=performance.now()-start;
  }
  function prepareEntry(){
    if(!model||model.entry)return;
    const start=performance.now();
    const plate={paper:shaders.paper,uniforms,grove:model.grove,ink:model.ink};
    model.entry=globalThis.SerraEntry.create(renderer,true,model.beds,plate);
    scene.add(model.entry.root);uniforms.blue.value.copy(model.entry.surface.uniforms.blue.value);
    const boot=globalThis.__bootT;
    if(boot)boot.arrivalBuild=performance.now()-start;
    // Start linking before the blades, hinges or bright chips enter view.
    // Do not block presentation or native scrolling on readiness.
    renderer.compileAsync(model.entry.root,camera,scene).then(()=>{
      if(boot)boot.arrivalPrograms=performance.now();
    });
    model.entry.update(pose.draft||0,pose.cut);
  }
  function resize(w,h,pixelRatio) {
    const d=Math.min(pixelRatio,2,Math.sqrt((compact?3.4e6:8.4e6)/(w*h)));
    width=w;height=h;dpr=d;
    renderer.setPixelRatio(d);renderer.setSize(w,h,false);
    uniforms.res.value.set(canvas.width,canvas.height);
    camera.aspect=w/h;
    const portrait=w/h<.652;
    const size=portrait?Math.min(compact?30:36,Math.floor(renderer.capabilities.maxTextureSize/110)):
      Math.min(Math.floor(renderer.capabilities.maxTextureSize/74),compact?38:d*w>1800?60:52);
    if(stockId!==size+'-'+portrait){
      stockId=size+'-'+portrait;
      if(sheet) {
        // Drop the old backing stores before allocating the next pair.
        for(const tex of [uniforms.sheet.value,uniforms.notes.value]){
          tex.dispose();tex.image.width=tex.image.height=1;
        }
      }
      sheet=printPlan(size,portrait,true);
      if(!model){
        model=architecture(sheet);
        model.garden=plantGarden(sheet,scene,shadows,uniforms);
        // A half-segment turn leaves a pair of points straddling each
        // straight section. Use the same stretched cylinder for the shadow.
        const cylinder=new T.CylinderGeometry(.5,.5,1,32,1,false,Math.PI/32);
        for(const group of [batch(model.blocks,solid),batch(model.rounds,solid,cylinder)]){
          const caster=new T.Mesh(group.geometry,shadow);caster.frustumCulled=false;shadows.add(caster);
        }
        batch(model.panes,glass);
        prepareGrove();
      }
      const t=new T.CanvasTexture(sheet.canvas);t.flipY=false;
      t.minFilter=T.LinearMipmapLinearFilter;
      t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      uniforms.sheet.value=t;
      const lab=new T.CanvasTexture(sheet.notes);lab.flipY=false;lab.premultiplyAlpha=true;
      lab.anisotropy=t.anisotropy;
      uniforms.notes.value=lab;
      uniforms.box.value.fromArray(sheet.box)
    }
  }
  function draw(s,wind,windOnly=false) {
    const start=SerraRoute.RETURN.start;
    if(s>start)lens.depart(s-start,camera.aspect,pose);
    else lens.sample(s,camera.aspect,pose);
    lens.project(camera,pose,true);
    // On entry, keep the ink until the whole survey has passed. Then
    // clear residual paper between leaves as the stock meets the walk.
    // Only the closing sequence returns to ink with wall height.
    uniforms.inkAmount.value=s>start ? 1-lens.ease(pose.cut,.59,3.04)
      : 1-lens.ease(pose.draft,225,237);
    s=pose.draft;
    uniforms.section.value=pose.cut;uniforms.scroll.value=s;
    // Fit the tallest piece below the section. Low items and tall ones
    // share this ratio, including in reverse and on a direct jump.
    uniforms.relief.value=Math.min(pose.cut/3.72,.004+.996*lens.ease(s,12,99),1);
    uniforms.dimensional.value=lens.ease(s,8,107);
    uniforms.approach.value=lens.ease(s,145,195);
    if(s>29)prepareEntry();
    model.entry?.update(s,pose.cut);
    model.entry?.surface.setBreeze(wind);
    // The wind moves only the entry planting, outside the plan shadow pass.
    if(s>8&&!windOnly){
      renderer.setRenderTarget(sun);renderer.setClearColor(0);renderer.render(shadows,camera);renderer.setRenderTarget(null)
    }
    renderer.setClearColor(0xf5f1e7);renderer.render(scene,camera);
    return pose
  }
  return {renderer,scene,camera,resize,draw,prepareEntry,pose,uniforms,get model(){return model},get plan(){return sheet},
    get size(){return [width,height,dpr]}};
}
