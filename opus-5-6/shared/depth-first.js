// Casa Serra | depth first. Every room paints wood, stone and leaves in its own long shader, and a pixel at the
// back used to run it even when a chair or a leaf came to stand in front. The big pieces now lay down their depth
// alone before the picture, almost free, so the long shader runs once per pixel: for the thing you see.
(function(host){
  'use strict';
  const T=host.THREE;
  const pattern=/if\s*\(([^;{}]*)\)\s*discard\s*;/g;
  // What each family of shaders cuts away. The depth has to leave out the same pixels, or more.
  const KNOWN=[
    {test:c=>c==='p.y>cut',at:'p',cut:'p.y>cut'},
    {test:c=>/^p\.y>cut\|\|\(tag\.x==25/.test(c),at:'p',cut:'p.y>cut||(tag.x==25.&&tag.y==8.)',tag:true},
    {test:c=>/^p\.y>cut\|\|shadowPass/.test(c),at:'plan',cut:'plan.y>cut||shadowPass>.5||abs(tag.x-17.)<.5',tag:true,extra:'uniform float shadowPass;'}
  ];
  const plain=s=>s.replace(/\/\/[^\n]*/g,'').replace(/\/\*[\s\S]*?\*\//g,'');
  const twins=[];
  function recipe(material){
    if(material.userData.depthTwin!==undefined)return material.userData.depthTwin;
    material.userData.depthTwin=null;
    const src=plain(material.fragmentShader),all=(src.match(/\bdiscard\b/g)||[]).length;
    let rule={at:null,cut:null};
    if(all){
      const found=[...src.matchAll(pattern)].map(m=>m[1].replace(/\s+/g,''));
      rule=KNOWN.find(k=>found.some(k.test));
      // Only shaders whose holes are all understood. The court shader has two more, both on its glass, kind 17.
      if(!rule||all!==(rule.at==='plan'?3:1))return null;
    }
    // Both shaders have to land on exactly the same depth, on every graphics card.
    if(!/invariant\s+gl_Position/.test(material.vertexShader))material.vertexShader='invariant gl_Position;\n'+material.vertexShader;
    return material.userData.depthTwin=new T.ShaderMaterial({name:(material.name||'Room')+' | depth',uniforms:material.uniforms,defines:{...material.defines},
      vertexShader:material.vertexShader,side:material.side,colorWrite:false,
      polygonOffset:material.polygonOffset,polygonOffsetFactor:material.polygonOffsetFactor,polygonOffsetUnits:material.polygonOffsetUnits,
      fragmentShader:rule.cut?`varying vec3 ${rule.at};${rule.tag?'varying vec4 tag;':''}uniform float cut;${rule.extra||''}
        void main(){if(${rule.cut})discard;gl_FragColor=vec4(0.);}`:'void main(){gl_FragColor=vec4(0.);}'});
  }
  function build(scene,{min=6000}={}){
    const list=[];
    scene.traverse(o=>{
      const m=o.material,g=o.geometry;
      if(!o.isMesh||!m||!m.isShaderMaterial||m.transparent||!m.depthWrite||!m.depthTest||!m.colorWrite||m.depthFunc!==T.LessEqualDepth)return;
      if(o.userData.noPrepass||o.isInstancedMesh||g.isInstancedBufferGeometry||o.renderOrder<0||!g.index||g.index.count/3<min)return;
      list.push(o);
    });
    for(const o of list){
      const depth=recipe(o.material);
      if(!depth)continue;
      const t=new T.Mesh(o.geometry,depth),base=o.material;
      t.name=(o.name||'Piece')+' | depth';
      t.renderOrder=-5;t.userData.noPrepass=true;t.frustumCulled=o.frustumCulled;t.layers=o.layers;
      if(Object.prototype.hasOwnProperty.call(o,'onBeforeRender'))t.onBeforeRender=(...a)=>o.onBeforeRender(...a);
      t.matrixAutoUpdate=false;
      let on=true;
      Object.defineProperty(t,'visible',{set(v){on=v},get(){return on&&api.on&&(o.material===base||o.material.like===base)&&base.colorWrite&&base.depthWrite}});
      o.add(t);twins.push(t);
    }
    return twins.length;
  }
  const api=host.SerraDepthFirst={build,twins,on:true};
})(globalThis);
