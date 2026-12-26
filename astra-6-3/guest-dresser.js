// A long tansu on the perpendicular wall, centred between the door and
// bed wall. Each joint, drawer front, pull, leg and bead is in metres.
(function(host){
  'use strict';
  const T=host.THREE,{Batch}=host.SerraEntry;
  const {rod,lathe}=host.SerraLiving.tools;
  const {dresser:d,mirror:m,tray,dish}=host.SerraGuestPlan;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const OAK=7,BLACK=23,BRASS=26,CHINA=15,IRON=5;
  // The reflection, brass-black frame and wall shadow share one aperture.
  const half=m.width*.5,height=m.top-m.bottom;
  function outline(extra=0){
    const s=new T.Shape(),a=half-m.radius,b=m.bottom+m.radius,c=m.top-m.radius,r=m.radius+extra;
    const pi=Math.PI;
    s.moveTo(-a,b-r);s.lineTo(a,b-r);s.absarc(a,b,r,-pi/2,0);
    s.lineTo(a+r,c);s.absarc(a,c,r,0,pi/2);
    s.lineTo(-a,c+r);s.absarc(-a,c,r,pi/2,pi);
    s.lineTo(-a-r,b);s.absarc(-a,b,r,pi,1.5*pi);
    s.closePath();return s;
  }
  function build(g){
    const {wall,z,width:w,depth,top:h,columns,rows}=d;
    const back=wall-.009,face=back-depth;
    const block=(id,x,X,y,Y,u,U,b=.002,wood=OAK)=>
      g.box(wood,(x+X)/2,(y+Y)/2,z+(u+U)/2,X-x,Y-y,U-u,b,id,2);
    // Shadow plinth with inset feet. Tops slightly overhang the end grain.
    block(3.26,face+.042,back-.025,.067,.105,-w/2+.052,w/2-.052,.006);
    for(const q of [-1,0,1])for(const x of [face+.056,back-.078])
      g.box(OAK,x,.054,z+q*(w/2-.096),.051,.086,.056,.005,2.822,2);
    block(3.56,face,back,h-.038,h,-w/2,w/2,.006);
    block(3.22,face+.006,back,.098,.124,-w/2,w/2,.004);
    block(0,face+.039,back,.124,h-.038,-w/2+.027,w/2-.027,0,BLACK);
    for(const q of [-1,1])
      g.box(OAK,back-depth*.5,(h+.086)/2,z+q*(w/2-.016),depth-.006,h-.162,.032,.003,2.87,2);
    const pitch=(w-.071)/columns,rise=(h-.171)/rows;
    for(let col=0;col<columns;col++)for(let row=0;row<rows;row++){
      const c=pitch*(col-(columns-1)/2),bottom=.129+row*rise,y=bottom+rise*.652;
      block(3.11+col*.171+row*.038,face+.005,face+.04,bottom,bottom+rise-.005,c-pitch*.5+.0035,c+pitch*.5-.0035,.003);
      for(const side of [-.113,.113])
        rod(g,BRASS,V(face+.007,y,z+c+side),V(face-.024,y,z+c+side),.007,.005,.3,10);
      block(.4,face-.029,face-.018,y-.005,y+.005,c-.148,c+.148,.003,BRASS);
    }
    // A hollow limestone tray with an amber scent bottle and a lidded
    // stoneware pot. The low celadon bowl leaves the mirror unobstructed.
    const tx=face+tray.x,tz=z+tray.z;
    const shape=new T.LatheGeometry([[0,0],[.127,0],[.142,.006],[.147,.021],[.146,.026],
      [.141,.028],[.133,.025],[.128,.016],[.121,.013],[0,.013]].map(a=>new T.Vector2(...a)),72);
    g.add(shape.scale(1,1,tray.rz/tray.rx),CHINA,1,tx,h,tz);
    const bx=tx+.018,bz=tz-.093,jx=tx-.019,jz=tz+.064,base=h+.013;
    lathe(g,CHINA,bx,base,bz,[[0,0],[.039,0],[.046,.003],[.049,.009],[.049,.115],
      [.047,.124],[.041,.131],[.033,.135],[.022,.138],[.018,.143],[.018,.157],[0,.157]],2,48);
    lathe(g,BRASS,bx,base,bz,[[.018,.146],[.021,.147],[.021,.155],[.019,.156]],0,40);
    lathe(g,OAK,bx,base,bz,[[0,.156],[.028,.156],[.03,.158],[.03,.196],[.028,.199],[0,.199]],3.26,48);
    lathe(g,CHINA,jx,base,jz,[[0,0],[.048,0],[.058,.004],[.064,.013],[.065,.024],
      [.065,.045],[.063,.048],[.058,.049],[.058,.051],[.064,.052],[.065,.055],
      [.064,.061],[.059,.064],[.041,.066],[0,.067]],3,48);
    lathe(g,BRASS,jx,base,jz,[[.058,.049],[.063,.049],[.063,.051],[.058,.051]],0,48);
    lathe(g,CHINA,face+dish.x,h,z+dish.z,[[0,.004],[.061,.004],[.062,0],[.069,0],
      [.072,.008],[.092,.012],[.122,.021],[.146,.034],[.162,.048],[.174,.065],
      [dish.r,.086],[dish.r,.089],[.181,.09],[.178,.088],[.168,.068],[.157,.053],
      [.142,.04],[.12,.028],[.091,.019],[.064,.016],[0,.016]],4,80);

    // The rabbet extends to the wall. A 2 mm arris picks up the window.
    const rim=outline(m.rim-.002);
    rim.holes.push(outline(.001));
    const frame=new T.ExtrudeGeometry(rim,{depth:.053,bevelSize:.002,bevelThickness:.002,bevelSegments:3,curveSegments:10});
    g.add(frame.rotateY(Math.PI/2),IRON,4.08,m.x-.007,0,m.z);
  }

  // Off-axis projection covers only the glass. Its near plane excludes
  // the wall behind the frame, while the room shares the original buffers.
  function reflection(root,mat,compact){
    const w=compact?352:704,h=Math.round(w*height/m.width);
    const rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType});
    const scene=new T.Scene(),vc=new T.PerspectiveCamera();
    scene.background=new T.Color(.87,.72,.53);
    scene.position.copy(root.position);
    for(const o of root.children)scene.add(o.clone());
    const u=mat.uniforms;
    const geo=new T.ShapeGeometry(outline(.001),12);
    const {uv,position:p}=geo.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/m.width,(p.getY(i)-m.bottom)/height);
    const glass=new Batch();glass.add(geo.rotateY(-Math.PI/2),IRON,0,m.x,0,m.z);
    const silver=new T.ShaderMaterial({
      name:'Silver reed | wide mirror',uniforms:{image:{value:rt.texture},phase:u.phase,cut:u.cut,survey:u.survey},
      vertexShader:mat.vertexShader,fragmentShader:`
        varying vec3 p;
        varying vec4 tag;
        uniform sampler2D image;
        uniform vec3 survey;
        uniform float phase,cut;
        ${host.SerraSurvey.field}
        void main(){
          if(p.y>cut)discard;
          vec3 c=texture2D(image,vec2(1.-tag.z,tag.w)).rgb*vec3(.82,.798,.76)+.017;
          gl_FragColor=surveySurface(c,surveyFront(p-vec3(survey.x,.05,survey.y),phase,survey.z));
        }`
    });
    const mirror=glass.mesh(silver,'A5 | reflected garden');
    root.add(mirror);
    const eye=new T.Vector3(),last=new T.Vector3(),projection=new T.Matrix4(),frustum=new T.Frustum();
    let previous=-1;
    return ({camera,renderer},s)=>{
      mirror.visible=s>411&&s<735;
      if(!mirror.visible||u.phase.value<.01)return;
      eye.copy(camera.position).sub(root.position);
      const near=m.x-eye.x;
      if(near<.01||eye.equals(last)&&previous===u.phase.value)return;
      mirror.updateWorldMatrix(true,false);
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!frustum.setFromProjectionMatrix(projection).intersectsObject(mirror))return;
      last.copy(eye);previous=u.phase.value;
      vc.position.set(m.x+near,eye.y,eye.z).add(root.position);
      vc.rotation.y=Math.PI/2;vc.updateMatrixWorld();
      vc.projectionMatrix.makePerspective(eye.z-m.z-half,eye.z-m.z+half,
        m.top-eye.y,m.bottom-eye.y,near,36);
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      const target=renderer.getRenderTarget();
      try{renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,vc)}
      finally{renderer.setRenderTarget(target)}
    };
  }
  host.SerraGuestDresser={build,reflection};
})(globalThis);
