// Display-referred print inks. Both the plan and the cut faces sample the same
// projection. Texture coordinates always follow ground metres, never camera UV.
import '../shared/survey.js';

export const memberVertex = `
attribute vec4 centre;
attribute vec4 sizeAngle;
uniform float section, relief;
varying vec3 world;
varying vec3 N;
varying vec3 local;
varying vec3 extent;
varying float kind;
void main(){
  float k=centre.w;
  kind=k;
  vec3 dim=sizeAngle.xyz;
  float bottom=centre.y-dim.y;
  float top=centre.y+dim.y;
  // One vertical transform for every course of a piece. A timber base
  // must never overtake its own mattress, counter, glass or table top.
  bool piece=(k==6.||k==7.||k==12.||k==15.||k==17.);
  float h=min(top,section);
  float low=bottom;
  if(piece){h=top*relief;low=bottom*relief;}
  if(h<=low+.00005){gl_Position=vec4(2.,2.,2.,1.);return;}
  // Overhead spans first read as a hairline at the moving section.
  // Widen them in place instead of snapping in a full strip of black.
  if(!piece && bottom>2. && (k==1.||k==2.||k==14.||k==13.)){
    float width=smoothstep(bottom,bottom+min(.36,top-bottom),section);
    if(dim.x<dim.z)dim.x*=width;else dim.z*=width;
  }
  dim.y=.5*(h-low);
  vec3 q=position*dim*2.;
  if(k==15.)q.x=position.x*dim.z*2.+sign(position.x)*(dim.x-dim.z);
  float angle=sizeAngle.w;
  float a=cos(angle),b=sin(angle);
  mat2 rot=mat2(a,b,-b,a);
  local=q;
  extent=dim;
  N=normal;
  N.xz=rot*normal.xz;
  q.xz=rot*q.xz+centre.xz;
  q.y+=low+dim.y;
  world=q;
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`;
export const shadowVertex = memberVertex.replace('gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);',`
  vec2 pos=q.xz+vec2(.46,.54)*q.y;
  gl_Position=vec4(pos/vec2(33.,28.),.87-q.y*.3,1.);
`);
export const shadowFragment=`varying vec3 world;
  void main(){gl_FragColor=vec4(vec3(world.y*.16),1.);}`;

export const paper = `
uniform vec4 box;
uniform sampler2D sheet;
uniform sampler2D notes;
uniform float scroll;
uniform sampler2D shadow;
uniform vec2 res;
uniform float section, relief, dimensional, approach;
const vec3 base=vec3(.96078,.94509,.90588);
const vec3 ink=vec3(.139,.148,.146);
float rand2(vec2 uv){
  vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 x){
  vec2 p=floor(x),r=fract(x);
  r=r*r*(3.-2.*r);
  return mix(mix(rand2(p),rand2(p+vec2(1,0)),r.x),mix(rand2(p+vec2(0,1)),rand2(p+1.),r.x),r.y);
}
// Same fibre field and physical pixel phase as the detailed walk's paper
// in shared/fx-post.js. Vary the paper gradually under the canopy.
float pulp(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float fibre(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(pulp(i),pulp(i+vec2(1,0)),f.x),
             mix(pulp(i+vec2(0,1)),pulp(i+vec2(1,1)),f.x),f.y);
}
${globalThis.SerraSurvey.planInk}
vec3 washi(vec3 col){
  // Fibres and grain form a steady screen over the drawing. The low frequency
  // field is separate from the laid fibres and the occasional bark fragment.
  vec2 px=gl_FragCoord.xy;
  vec2 uv=px/res;
  float warp=noise(px*.009)-.5;
  vec2 v=px+3.*warp;
  float thread=(noise(v*vec2(.073,.542))+.55*noise(v*vec2(.65,.053))-.775);
  float tooth=rand2(px)-.5;
  float fleck=max(0.,noise(v*.334)-.919)*.46;
  float paper=(warp*.014+thread*.035+tooth*.03-fleck);
  float side=dot(uv-.5,uv-.5);
  float light=.011-.054*side+.015*(uv.y-.5)+.01*(noise(px*.003)-.5);
  vec3 c=col*(1.+light+paper)+.002;
  if(scroll>158.){
    vec2 q=(uv-.5)*vec2(res.x/res.y,1.);
    float grain=.5*(fibre(px*vec2(.15,.55))+fibre(px*.012));
    float v=1.-.28*smoothstep(.2,1.15,length(q));
    vec3 next=col*vec3(.937,.922,.886)/base;
    c=mix(c,next*v*(1.-.12*(grain-.5)),smoothstep(158.,237.,scroll));
  }
  return printSection(c);
}
vec3 letter(vec3 c, vec2 p) {
  vec2 uv=(p-box.xy)/box.zw;
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec2 q=.125*dx+.375*dy, u=.375*dx-.125*dy;
  vec4 text=.25*(texture2D(notes,uv+q,-.94)+texture2D(notes,uv-q,-.94)+
     texture2D(notes,uv+u,-.94)+texture2D(notes,uv-u,-.94));
  bool margin=p.x>46. && p.y<31.;
  bool dimension=p.x<0.||p.y<0.||p.y>50.||p.x>44.&&p.y<32.;
  bool pocket=p.y<8.&&p.x>29.||p.x>41.||p.x>18.&&p.x<21.&&p.y>17.||p.x<4.55&&p.y>14.5&&p.y<17.5;
  bool garden=(p.y>26.&&p.x<21.)||(p.y>31.&&p.x<41.)||(p.x>21.&&p.x<41.&&p.y>10.&&p.y<25.);
  float end=margin?88.:dimension?94.:pocket?86.:garden?99.:137.;
  float fade=(1.-smoothstep(end-39.,end,scroll))*smoothstep(.0,.012,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  // The label texture is premultiplied to preserve thin ink and prevent
  // black halos along translucent sumi washes and foliage.
  return c*(1.-fade*text.a)+text.rgb*fade;
}
vec3 printAt(vec2 p) {
  vec2 uv=(p-box.xy)/box.zw;
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec2 q=.125*dx+.375*dy, u=.375*dx-.125*dy;
  vec3 mark=.25*(texture2D(sheet,uv+q,-.92).rgb+texture2D(sheet,uv-q,-.92).rgb+
     texture2D(sheet,uv+u,-.92).rgb+texture2D(sheet,uv-u,-.92).rgb);
  float l=dot(mark,vec3(.28,.57,.15));
  vec3 warm=vec3(l)*vec3(1.018,1.,.96);
  float pigment=mix(.87,.52,dimensional);
  return mix(mix(warm,mark,pigment),mark,1.-smoothstep(.0,.045,length(mark-base)));
}
float pen(float d,float width){
  return 1.-smoothstep(max(0.,width-.6),width+.55,abs(d)/max(.00001,fwidth(d)));
}
float groove(float x,float pitch,float w){
  float a=abs(fract(x/pitch+.5)-.5)*pitch,ft=max(1e-5,fwidth(x));
  return (1.-smoothstep(.0,w,a/ft))*(1.-smoothstep(.18,.6,ft/pitch));
}
float occlusion(vec3 p){
  vec2 uv=(p.xz+vec2(.46,.54)*p.y)/vec2(66.,56.)+.5;
  // Soft edge of the sun's projection. No scene-wide PBR render required.
  float v=0.;
  for(int j=0;j<8;j++){
    float k=float(j)*2.399964;
    vec2 q=vec2(cos(k),sin(k))*(.2+float(j)*.143)*.00088;
    float r=texture2D(shadow,uv+q).r;
    v+=smoothstep(.008,.052,r-p.y*.16);
  }
  // The east wall of the private garden reaches the edge of the map.
  // Don't stretch its last texel across the empty drawing paper.
  vec2 border=min(uv,1.-uv);
  return v*.125*dimensional*smoothstep(.0,.004,min(border.x,border.y));
}
`;
export const stock = paper+`varying vec3 world;\n`;
export const groundVertex=`
varying vec3 world;
void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`;
export const groundFragment=stock+`
void main(){
  vec2 p=world.xz+vec2(30.,24.);
  vec3 col=letter(printAt(p),p);
  col=mix(base,col,1.-smoothstep(70.,128.,length(world.xz)));
  float join=smoothstep(118.,176.,scroll);
  // At low angles the three-dimensional pavers cover the ink edges.
  col=mix(col,base,join);
  float s=occlusion(world)*(1.-join*.82);
  col*=1.-vec3(.123,.13,.13)*s;
  gl_FragColor=vec4(washi(col),1.);
}
`;
export const memberFragment=stock+`
varying vec3 N;
varying vec3 local;
varying vec3 extent;
varying float kind;
void main(){
  vec3 p=world+vec3(30.,0.,24.);
  vec3 a=extent-abs(local);
  vec3 r=a/max(fwidth(local),vec3(.00001));
  // The middle distance is the nearest true arris. The smallest distance
  // is zero on the face itself.
  float px=max(min(r.x,r.y),min(max(r.x,r.y),r.z));
  float edge=1.-smoothstep(.03+.49*approach,1.32+.51*approach,px);
  bool top=N.y>.8;
  float k=kind;
  vec2 q=vec2(abs(N.x)>.5?p.z:p.x,p.y);
  float side=max(0.,dot(N,vec3(.72,0,.28)));
  vec3 col=base;
  float fine=groove(q.x+q.y,.111,1.4);
  float sh=occlusion(world)*(1.-approach);
  float edgeK=.82+.16*approach, alpha=1.;
  if(k==1.||k==14.||k==13.){ // the live section, plaster and soffits
    if(top && k!=13.){
      col=ink;edgeK=0.;
    } else {
      float screen=1.-smoothstep(.013,.066,fwidth(q.x)+fwidth(q.y));
      vec2 pos=mod(q,.60)-.30;
      float d=length(pos);
      float dotK=(1.-smoothstep(.012,.021+max(.001,fwidth(d)*.55),d))*screen;
      if(k==13.)dotK=0.;
      float c=(1.-approach)*(.038+.092*side+.079*sh+.084*side*fine);
      col*=1.-c-dotK*.635;
      if(k==14. && abs(N.z)>.8){
        // No spurious vertical joints where the bay changes height.
        bool jamb=abs(p.x-15.)<1.225&&p.y<4.226;
        if(!jamb && p.y>.02 && p.y<extent.y*2.-.018){
          if(p.y<3.90 || abs(p.x-15.)<4.108)edgeK=0.;
        }
        if(p.y>4.20&&p.y<4.222 && abs(p.x-15.)<1.21)edgeK=1.;
        if(p.y>4.222 && abs(p.x-15.)<2.81 && r.x<r.y)edgeK=0.;
      }
      if(k==13.){
        float eave=smoothstep(4.27,4.55,section);
        if(!top)col*=1.-.055*eave*(1.-smoothstep(204.,234.,scroll));
        if(N.y<-.8 && p.z>26.1)col=mix(col,ink,eave*.925*pen(p.z-26.20,.79));
        edgeK*=eave;
      }
    }
  }else if(k==11.){ // translucent glazing
    col=vec3(.59,.689,.69);edgeK=.35;alpha=dimensional*.185;
  }else if(k==2.){ // mullions
    col=mix(ink,base*.69,dimensional*.54);edgeK=.88;
  }else if(k==17.){
    // As the ink lifts away, leave an unmarked floor with the contact
    // shadow of the actual legs. Fabric under the armchairs stays warm.
    bool rug=(p.x<7.&&p.z<7.)||(p.x>38.3&&p.x<42.2&&p.z<5.)||
             (p.x>18.8&&p.x<21.&&p.z>9.&&p.z<16.)||
             (p.x<3.&&p.z>18.&&p.z<22.)||(p.x>44.&&p.x<50.&&p.z>35.&&p.z<36.5);
    vec3 clear=rug?vec3(.899,.862,.804):base;
    if(p.x>12.&&p.x<18.&&p.z>10.&&p.z<15.)clear=vec3(.87,.814,.707);
    col=mix(printAt(p.xz),clear,smoothstep(14.,66.,scroll));
    col*=1.-.13*sh;
    edgeK=0.;
  }else if(k==6.||k==7.||k==12.||k==15.){ // furniture relief
    vec3 topInk=printAt(p.xz);
    if(top && p.x>19. && p.x<21. && p.z>17.96 && p.z<20.30)topInk=letter(topInk,p.xz);
    vec3 sideInk=mix(base*.80,topInk,.19);
    col=top?topInk:sideInk;
    if(!top && k==12.)col=mix(sideInk,vec3(.63,.554,.453),dimensional*.67);
    if(k==7. && !top)col*=.81;
    if(k==15.){
      float arc=length(vec2(max(0.,abs(local.x)-extent.x+extent.z),local.z));
      float rim=(extent.z-arc)/max(.00001,fwidth(arc));
      edge=1.-smoothstep(.046,1.19,top?rim:r.y);
    }
    col*=1.-.1*sh;
    edgeK=(top?.245:.65)*relief;
  }else if(k==9.||k==8.){
    float flutes=groove(q.x-30.,k==9.?.107:.16,1.41);
    col=mix(vec3(.77,.703,.60),base,approach);
    if(k==9.)col*=.84;
    if(top || k==8.)col=mix(ink,col,dimensional*.69);
    else col*=1.-.57*flutes;
    col*=1.-.08*sh;
  }else{
    col=mix(vec3(.53,.51,.46),base,approach);
    col*=1.-.1*sh;
  }
  col=mix(col,ink,edge*edgeK);
  gl_FragColor=vec4(washi(col),alpha);
}
`;
