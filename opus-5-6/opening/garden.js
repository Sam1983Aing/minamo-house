// A botanical layer for the section model. The same planted points used by
// the flat drawing anchor all of the trunks, stones and grass in this relief.
// Tapered branches, tiered pine boughs and folded maple leaves are one mesh.
import {stock, shadowFragment} from './materials.js';
const T=globalThis.THREE, tau=Math.PI*2;
export function plantGarden(plan,scene,shadowScene,uniforms){
  const coords=[],colors=[],info=[],indices=[];
  let seed=81, tag=0;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function point(p,c,shade=1,leaf=0){
    coords.push(p[0]-30,p[1],p[2]-24);
    colors.push(c[0]*shade,c[1]*shade,c[2]*shade);
    info.push(tag,leaf);return coords.length/3-1;
  }
  const bark=[.286,.254,.2],green=[.49,.59,.41],pine=[.267,.368,.305];
  const stone=[.619,.601,.54], maple=[.705,.267,.136];
  function limb(a,b,r0,r1){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const yaw=Math.atan2(dz,dx),m=Math.sin(yaw),n=Math.cos(yaw);
    const len=Math.hypot(dx,dy,dz)||1,c=dy/len,d=Math.hypot(dx,dz)/len;
    const k=coords.length/3;
    for(let j=0;j<7;j++){
      const t=tau*j/7,h=Math.cos(t),u=Math.sin(t);
      for(const [p,r] of [[a,r0],[b,r1]])
        point([p[0]+r*(m*h+n*c*u),p[1]-r*d*u,p[2]+r*(-n*h+m*c*u)],bark,.76+.3*h);
      const i=k+j*2,o=k+(j+1)%7*2;indices.push(i,o,i+1,o,o+1,i+1);
    }
  }
  function dome(cx,cy,cz,w,h,z,c,sides=12,ringCount=5,rock=false){
    const k=coords.length/3,phase=rnd()*tau;
    for(let i=0;i<=ringCount;i++){
      const t=Math.PI*(i/ringCount-.5),sn=Math.sin(t),co=Math.cos(t);
      for(let j=0;j<sides;j++){
        const u=j/sides*tau+phase;
        const r=co*(.888+rnd()*.2);
        const dx=w*r*Math.cos(u),dz=z*r*Math.sin(u);
        const shade=.87+sn*.128-dx/w*.073-dz/z*.084+.1*rnd();
        point([cx+dx,cy+h*(sn+rnd()*.13*co),cz+dz],c,shade,rock?0:.5);
        if(i!==ringCount){
          const first=k+i*sides+j,next=k+i*sides+(j+1)%sides;
          indices.push(first,first+sides,next,next,first+sides,next+sides)
        }
      }
    }
  }
  // A spray is a little fan of leaves, not a quad facing the lens.
  function spray(p,a,w,dy,c,n,brightness){
    const first=point(p,c,brightness*.91,1);
    for(let j=0;j<n;j++){
      const angle=a+(j/(n-1)-.5)*2.17,dirX=Math.cos(angle),dirZ=Math.sin(angle);
      const len=w*(.57+rnd()*.59), half=len*(.16+.095*rnd());
      const Y=dy+len*(rnd()-.5)*.68;
      const i=point([p[0]+len*dirX,p[1]+Y,p[2]+len*dirZ],c,brightness*1.05,1);
      for(const side of [-1,1])
        point([p[0]+.46*len*dirX+side*dirZ*half,p[1]+.47*Y+half*.68,p[2]+.46*len*dirZ-side*dirX*half],c,brightness*(.98+.08*side),1);
      indices.push(first,i+1,i,first,i,i+2)
    }
  }
  function crown(p,w,h,c,red,detail){
    dome(...p,w*.945,h,w*.888,c);
    for(let r=0;r<detail;r++){
      const a=tau*r/detail+rnd()*.26;
      const z=(rnd()-.33)*1.42,rr=(.74+rnd()*.25)*Math.sqrt(Math.max(.12,1.-z*z));
      const q=[p[0]+Math.cos(a)*rr*w,p[1]+z*h,p[2]+Math.sin(a)*rr*w*.84];
      spray(q,a,w*(red?.361:.293),(rnd()-.61)*h*.45,c,red?5:3,.88+.42*rnd()+z*.117);
    }
  }
  function tree({x,y,k,a,id}){
    const red=id==='maple',evergreen=id==='pine',tall=evergreen||red;
    const c=red?maple:evergreen?pine:green;
    const height=k*(red?1.96:evergreen?1.86:1.12);
    let from=[x,0,y],axis=a;
    const steps=tall?7:4;
    for(let j=0;j<steps;j++){
      axis+=(rnd()-.49)*1.74;
      const t=(j+1)/steps;
      const to=[x+k*(Math.cos(axis)*.146+.06*Math.sin(j*1.77)),height*t,y+k*(Math.sin(axis)*.131+.03*Math.cos(j))];
      limb(from,to,k*.054*(1.-.75*(t-1/steps)),k*.054*(1.-.75*t));
      if(t>.29 || !tall){
        const b=a+2.38*j, spread=k*(1.06-.64*t)*(.84+rnd()*.24);
        const shoulder=[to[0]+spread*.48*Math.cos(b),to[1]+.044*k,to[2]+spread*.48*Math.sin(b)];
        limb(to,shoulder,k*.033*(1.-.61*t),k*.021*(1.-.61*t));
        const tips=red?3:2;
        for(let l=0;l<tips;l++){
          const angle=b+(l-.5*(tips-1))*.78;
          const reach=spread*(.48+rnd()*.34);
          const tip=[shoulder[0]+reach*Math.cos(angle),shoulder[1]+k*(.034+rnd()*(evergreen?.121:.271)),shoulder[2]+reach*Math.sin(angle)];
          limb(shoulder,tip,k*.017,.006);
          const w=k*(.39+rnd()*.143)*(1-.37*t);
          crown(tip,w,w*(evergreen?.39:red?.78:1.05),c.map(v=>v*(.9+.163*rnd())),red,11);
        }
      }
      from=to;
    }
    crown(from,.4*k,(evergreen?.157:.276)*k,c,red,16);
  }
  for(const obj of plan.plantings){
    const {x,y,k,a,id}=obj;
    tag=0;
    if(id==='rock')dome(x,k*.156,y,k,.48*k,.684*k,stone,9,4,true);
    else if(id==='grass'){
      for(let j=0;j<9;j++)spray([x,.045,y],a+j*tau/9,k*.65,k*(.55+.71*rnd()),green,3,.79+.37*rnd());
    }else if(id==='shrub'||k<.69)crown([x,k*.448,y],k,.57*k,green,false,18);
    else tree(obj);
  }
  // Continue the two plan silhouettes as bent paper with a glazed cabin.
  // Give the roof a small crown and the nose and tail different profiles.
  tag=3;
  function loft(x,rows){
    const start=coords.length/3,steps=32;
    for(const [j,[y,w,front,rear,r,shade]] of rows.entries()){
      for(let i=0;i<steps;i++){
        const corner=Math.floor(i/8), t=(corner+(i%8)/7)*tau/4;
        const east=corner===0||corner===3, south=corner<2;
        const xx=(east?w-r:r-w)+r*Math.cos(t);
        const z=(south?rear-r:front+r)+r*Math.sin(t);
        const k=point([x+xx,y,25.62+z],[1,1,1],shade,j);
        if(j){
          const m=start+j*steps+(i+1)%steps;
          indices.push(k,m,k-steps,m,m-steps,k-steps);
        }
      }
    }
    const first=start+(rows.length-1)*steps;
    for(let j=1;j<steps-1;j++)indices.push(first,first+j,first+j+1);
  }
  for(const x of [2.655,6.30]){
    loft(x,[[.122,.798,.07,4.57,.32,.37],[.224,.87,0,4.665,.312,.765],
      [.34,.887,0,4.67,.311,.93],[.636,.89,.02,4.65,.32,.985],
      [.718,.883,.038,4.61,.33,.72],[.774,.844,.142,4.55,.346,.97],
      [.867,.789,.866,4.383,.3,.989]]);
    loft(x,[[.852,.765,1.02,3.93,.255,.57],[.94,.75,1.11,3.86,.21,.67],
      [1.308,.682,1.59,3.45,.17,.72],[1.37,.668,1.64,3.42,.135,.982],
      [1.398,.603,1.69,3.372,.125,1.]]);
    for(const sign of [-1,1])for(const z of [.844,3.82])
      dome(x+sign*.805,.333,25.62+z,.113,.327,.334,[.33,.327,.32],16,8,true);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('pigment',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('part',new T.Float32BufferAttribute(info,2));
  geometry.setIndex(indices);
  const vertexShader=`
  attribute vec2 part;
  attribute vec3 pigment;
  varying vec3 world,colour,unfolded;
  varying vec2 form;
  uniform float scroll;
  void main(){
    // A few millimetres of depth order the layers on paper. Only the
    // vertical coordinate changes as the drawn silhouettes lift.
    float height=mix(.002,1.,smoothstep(13.,part.x>2.5?94.:125.,scroll));
    world=position;unfolded=position;
    form=part;
    colour=pigment;
    world.y*=height;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;
  const fragmentShader=stock+`
  varying vec3 colour,unfolded;varying vec2 form;
  void main(){
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float rim=pow(1.-abs(dot(n,normalize(cameraPosition-world))),2.);
    vec3 col=colour;
    // Let ink at the wall base and the bowls show through the final few
    // pale leaves. Fix the stipple to the paper rather than the clock.
    if(form.x>2.5){
      vec3 plan=printAt(world.xz+vec2(30.,24.));
      float side=.76+.24*max(n.y,0.);
      vec3 body=plan*col*side*(1.-.105*occlusion(world));
      col=mix(plan,mix(body,ink,rim*.36),smoothstep(42.,85.,scroll));
    }else{
      float grace=smoothstep(18.,107.,scroll);
      float exitW=smoothstep(153.,213.,scroll);
      float l=dot(col,vec3(.24,.62,.14));
      // Soft mineral wash with a darker rim over the same projected mesh.
      vec3 face=normalize(cross(dFdx(unfolded),dFdy(unfolded)));
      float edge=1.-smoothstep(.04,.49,abs(face.y));
      float shading=dot(face,vec3(-.088,0.,-.074));
      vec3 paperInk=mix(ink,base,clamp(.286+.84*l+shading-.19*edge,.20,.865));
      col=mix(col,vec3(l)*base,.255);
      col*=1.-.112*occlusion(world);
      col=mix(col,base,.081);
      col=mix(col,ink,rim*.44);
      // Let the colour drain from the paper. Keep silhouettes upright
      // and registered as the drawn front elevation takes over.
      float pencil=.08+.24*rim+.07*(1.-l);
      if(form.y==0.)pencil+=.21;
      col=mix(col,mix(base,ink,pencil),exitW);
      col=mix(paperInk,col,grace);
      col=mix(col,base,.985*smoothstep(201.,237.,scroll));
    }
    gl_FragColor=vec4(washi(col),1.);
  }`;
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide}));
  scene.add(mesh);
  const shadow=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:vertexShader.replace('gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);',
      'gl_Position=vec4((world.xz+vec2(.46,.54)*world.y)/vec2(33.,28.),.87-world.y*.3,1.);'),fragmentShader:shadowFragment}));
  shadowScene.add(shadow);
  return {mesh,shadow}
}
