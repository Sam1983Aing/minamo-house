// Cloth that has been lived with. Every room keeps its own weave, colour and
// light. This adds what those smooth forms were missing: long creases that run
// and die out, the soft hollow between them, and the pale fuzz at a grazing
// angle. Pure math on the plan position, so no texture and no seam to hide.
(function(host){
  'use strict';
  const MAIN=/void\s+main\s*\(\s*(void)?\s*\)/;
  const chunk=`
    float drapeShade,drapeFuzz;
    float dpHash(vec3 q){q=fract(q*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
    // Value noise with its own derivative: x is the height, yzw the slope.
    vec4 dpNoise(vec3 q){
      vec3 i=floor(q),f=fract(q);
      vec3 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
      float a=dpHash(i),b=dpHash(i+vec3(1,0,0)),c=dpHash(i+vec3(0,1,0)),d=dpHash(i+vec3(1,1,0)),
        e=dpHash(i+vec3(0,0,1)),g=dpHash(i+vec3(1,0,1)),h=dpHash(i+vec3(0,1,1)),k=dpHash(i+vec3(1,1,1));
      float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+h,k6=a-b-e+g,k7=-a+b+c-d+e-g-h+k;
      return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
        du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));
    }
    // One family of folds: long along 'run', narrow across it, sharp on the crest.
    vec4 dpFold(vec3 q,vec3 run,float width,float len,float seed){
      vec3 s=normalize(cross(run,vec3(.31,.86,.41))),t=cross(run,s);
      vec3 w=vec3(dot(q,run)/len,dot(q,s)/width,dot(q,t)/width)+seed;
      vec4 v=dpNoise(w);
      float m=2.*v.x-1.,r=1.-sqrt(m*m+.012);
      float dr=-2.*m/sqrt(m*m+.012);
      vec3 g=(run*v.y/len+(s*v.z+t*v.w)/width)*dr;
      return vec4(r*r,2.*r*g);
    }
    vec3 drapeNormal(vec3 N,vec3 q,float amp,float size,float hang,vec3 toLight){
      // One smooth field bends the folds and says where each family lives.
      vec4 lay=dpNoise(q*2.05/size+3.);
      vec3 warp=lay.yzw*.085;
      vec3 u=q+warp*size;
      float a=smoothstep(.30,.66,lay.x),b=smoothstep(-.35,.45,lay.y);
      // Where the cloth falls over an edge its own weight pulls the folds upright.
      float drop=hang*(1.-smoothstep(.30,.82,abs(N.y)));
      // A family only reads as creases on cloth it runs along. Cut across, the same field is a net of little loops.
      vec3 r1=normalize(vec3(.90,.16,.41)),r2=normalize(vec3(-.42,.30,.86));
      float along1=1.-smoothstep(.45,.85,abs(dot(r1,N))),along2=1.-smoothstep(.40,.78,abs(dot(r2,N)));
      vec4 f=vec4(0.);
      if(drop<.98){
        if(a>.02||drop<.02)f+=dpFold(u,r1,.088*size,1.25*size,2.)*(.12+.88*a)*.0095*along1;
        f+=dpFold(u,r2,.056*size,.92*size,13.)*(.10+.9*b)*.0066*along2;
        f*=1.-.90*drop;
      }
      if(drop>.02)f+=drop*(dpFold(q+warp*.3,vec3(0,1,0),.115*size,1.6*size,57.)*.0125
        +dpFold(q+warp*.3,vec3(0,1,0),.052*size,.8*size,71.)*(.2+.8*b)*.0042);
      vec3 g=f.yzw*amp;
      g-=N*dot(g,N);
      vec3 M=normalize(N-g);
      float d=dot(M,toLight)-dot(N,toLight);
      drapeShade=clamp(1.+.95*d,.55,1.45)*mix(1.-.17*min(amp,1.2),1.+.05*amp,smoothstep(.0,.0115*size,f.x));
      return M;
    }
  `;
  // rules: [[condition on k and id, crease strength, size of the folds], ...]
  function apply(material,{rules,varying='tag',light=[.5,.78,.38],fuzz=.34}){
    if(material.userData.draped)return material;
    const src=material.fragmentShader,at=src.search(MAIN);
    if(at<0)return material;
    const head=src.slice(0,at),main=src.slice(at);
    if(!main.includes('normalize(n)'))return material;
    material.userData.draped=true;
    const L=new host.THREE.Vector3(...light).normalize(),v=[L.x,L.y,L.z].map(x=>x.toFixed(4)).join();
    const pick=rules.map(([test,amp,size,hang=0])=>`if(${test})return vec3(${amp.toFixed(3)},${size.toFixed(3)},${hang.toFixed(2)});`).join('\n      ');
    material.fragmentShader=head+chunk+`
    vec3 drapeRule(){float k=${varying}.x,id=${varying}.y;
      ${pick}
      return vec3(0.);}
    vec3 drapeOr(vec3 N){
      drapeShade=1.;drapeFuzz=0.;
      vec3 rule=drapeRule();
      if(rule.x<=0.)return N;
      drapeFuzz=1.;
      vec3 M=drapeNormal(N,p,rule.x,rule.y,rule.z,vec3(${v}));
      // Seen almost along the bed, the far flank of a crease leans away from the eye. The room then takes it for the
      // back of the cloth, turns it round and leaves a black slit. It may lean as far as edge on, never past it.
      vec3 E=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      float side=dot(N,E)<0.?-1.:1.,lean=dot(M,E)*side;
      if(lean<.05)M=normalize(M+E*side*(.05-lean));
      return M;
    }
    `+main.replace('normalize(n)','drapeOr(normalize(n))').replace(MAIN,'void drapeMain()')+`
    void main(){
      drapeShade=1.;drapeFuzz=0.;
      drapeMain();
      if(drapeFuzz>0.&&gl_FragColor.a<.5&&gl_FragColor.a>-.02){
        float rim=pow(1.-clamp(abs(dot(normalize(n),normalize(cameraPosition+vec3(30.,0.,24.)-p))),0.,1.),3.2);
        gl_FragColor.rgb*=drapeShade*(1.+${fuzz.toFixed(3)}*rim);
      }
    }`;
    return material;
  }
  host.SerraDrape={apply};
})(globalThis);
