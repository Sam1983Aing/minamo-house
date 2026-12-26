// Forested foothills and layered passes beyond the property. Each ridge
// has its own distance, so the courtyards and water see the same valley.
(function(host){
  'use strict';
  const T=host.THREE, {sin,cos,PI,max,min}=Math;
  function create(FX,sky,entry,compact){
    const pos=[],tint=[],air=[],idx=[],random=FX.rng(81263);
    const tau=2*PI;
    // radius, elevation ratio, amplitude, phase, linear RGB on the crest
    const belts=[
      [83,.029,.014,2.1,[.082,.112,.067]],
      [157,.075,.035,5.2,[.136,.192,.156]],
      [305,.119,.047,.26,[.268,.334,.315]],
      [590,.163,.054,3.64,[.418,.496,.502]],
      [1110,.209,.049,2.35,[.616,.682,.704]]
    ];
    for(let j=0;j<belts.length;j++){
      const [r,base,amp,phase,ink]=belts[j];
      const steps=compact?768:1536;
      const crest=(a)=>{
        const u=sin(a),v=cos(a),n=f=>FX.noise3(127+f*u,33+j,102-f*v)-.5;
        const shape=.57*cos(4*a+phase)+.45*sin(7*a-phase)+.27*cos(12*a+.8*phase)+.18*sin(23*a+phase)
          +.38*n(12)+.23*n(33)+.14*n(85)+.076*n(182);
        const radius=r*(1+.067*cos(5*a-phase)+.024*sin(14*a+phase));
        return [radius,r*(base+amp*shape)*(j>=2?.861:1.)];
      };
      const point=(a,d,h,shade,fog)=>{
        air.push([.06,.16,.39,.56,.74][j]);
        pos.push(sin(a)*d,h,-cos(a)*d);
        for(let k=0;k<3;k++)tint.push(ink[k]*shade*(1-fog)+[.832,.85,.815][k]*fog);
      };
      // A pleated slope under the ridge. Leave the intervening valleys
      // lighter than the high points, as in the ink wash on the first sheet.
      for(let i=0;i<=steps;i++){
        const a=i*tau/steps,[d,h]=crest(a),start=pos.length/3;
        const light=.98+.032*cos(11*a-phase)+.015*sin(39*a+phase)+.008*sin(a*247);
        const mist=j===0?.048:.145+.013*j;
        point(a,d,h,light,0);
        point(a,d*.96,h-r*.034,light+.039,mist*.29);
        point(a,d*.834,max(-1,h-r*.115),1.01,mist);
        point(a,d*.806,-13,.93,mist);
        if(i)for(let l=start;l<start+3;l++)idx.push(l-4,l,l+1,l+1,l-3,l-4);
      }
      // Staggered stands of sugi. Make the outermost silhouettes smaller
      // than the window mullions. Draw nothing individually on far summits.
      if(j>=3)continue;
      const count=(compact?670:974)+j*191,levels=compact?5:8;
      for(let i=0;i<count;i++){
        const a=tau*(i+.74*random())/count;
        const [d,h]=crest(a),D=d*(.996-random()*.025);
        const stand=.5+.23*cos(a*24+phase)+.15*sin(a*49)+.12*sin(a*5-phase);
        const height=(.35+stand)*(.55+.62*random())*[4.4,4.8,3.7][j];
        const s=.73+random()*.43,foot=h-.007*r-.21*height,drift=(random()-.5)*.00083;
        const spread=(.127+.181*random())*height/D;
        for(let l=0;l<=levels;l++){
          const t=l/levels,k=pos.length/3,u=a+drift*t;
          const w=Math.pow(1-t,.7)*spread*(l%2?.58:.83),y=foot+t*height;
          point(u-w*(.65+.88*random()),D,y,s-.06,.034);
          point(u+w*(.65+.88*random()),D,y,s+.07,.042);
          if(l)idx.push(k-2,k-1,k,k,k-1,k+1);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('shade',new T.Float32BufferAttribute(tint,3));
    g.setAttribute('air',new T.Float32BufferAttribute(air,1));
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
        attribute float air;
        uniform vec3 skyLow,skyHigh,blue,tint;
        uniform float intensity,mixK,uNight;
        uniform sampler2D map,map2;
        varying vec3 pigment;
        uniform float porch,dusk;
        void main(){
          vec3 d=normalize(position-cameraPosition);
          vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
          vec3 skyLight=mix(textureLod(map,uv,2.).rgb,textureLod(map2,uv,2.).rgb,mixK)*intensity*tint;
          skyLight*=mix(skyLow,skyHigh,smoothstep(-.02,.36,d.y));
          vec3 haze=mix(min(skyLight,vec3(1.4,1.23,1.16)),entrySky(d,blue),porch);
          vec3 forest=shade*mix(vec3(.41,.422,.456),vec3(.83,.91,.93),porch);
          forest*=mix(vec3(1.),vec3(.022,.034,.066),max(dusk,uNight));
          pigment=mix(forest,haze,air*(.83-.38*porch));
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 pigment;
        uniform float paper;
        void main(){gl_FragColor=vec4(pigment*(1.-smoothstep(.985,.993,paper)),paper);}`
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
        void main(){
          float d=length(cameraPosition-p);
          float meadow=texture2D(field,p.xz*.013).r;
          float growth=texture2D(field,p.xz*.072).g;
          float grass=texture2D(field,p.xz*.259).a;
          float mottling=clamp(meadow+.8*growth+.38*grass-.62,0.,1.);
          vec3 green=mix(vec3(.049,.077,.031),vec3(.157,.192,.078),mottling)*slope;
          green=mix(green,vec3(.072,.113,.081),.75*smoothstep(16.,57.,d));
          green*=mix(vec3(1.),vec3(.038,.048,.081),dusk);
          gl_FragColor=vec4(green*(1.-smoothstep(.985,.993,paper)),paper);
        }`
    });
    const mesh=new T.Mesh(geo,material);
    mesh.name='Minamo | outer meadow';
    mesh.userData.ground=mesh.userData.noPrepass=true;
    return mesh;
  }
  host.MinamoHorizon={create,verge};
})(globalThis);
