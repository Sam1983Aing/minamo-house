// Surface library for the court. Output is linear in the walk and display
// referred on the plan canvas. All marks are generated in object or sun space.
(function(host){
  'use strict';
  const T=host.THREE;
  const {hinge,jamb,edge,head,benchMid,benchWidth}=host.SerraEntryPlan;
  function grain(random){
    const rand=random(20197), data=new Uint8Array(256*256*4);
    for(let j=0;j<data.length;j++)data[j]=rand()*256;
    const t=new T.DataTexture(data,256,256);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.needsUpdate=true;
    return t;
  }

  // Ink a silhouette of fine twigs and leaves in the sun's projection. Filter
  // the negative like a gobo, with the same branches falling across all faces.
  function canopy(random){
    const rand=random(8704),pi=Math.PI;
    const sheet=typeof OffscreenCanvas==='undefined'?document.createElement('canvas'):new OffscreenCanvas(1024,1024);
    sheet.width=sheet.height=1024;
    const c=sheet.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,1024,1024);
    c.setTransform(64,0,0,64,512,512);
    c.strokeStyle=c.fillStyle='#090909';
    c.lineCap='round';
    function spray(x,y,a,len,r,k){
      const endX=x+Math.cos(a)*len,endY=y+Math.sin(a)*len;
      c.lineWidth=r;c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo((x+endX)*.5,(y+endY)*.5+len*.086,endX,endY);c.stroke();
      if(k>0){
        for(let i=0;i<3;i++){
          const t=i===0?1:.38+rand()*.55;
          spray(x+(endX-x)*t,y+(endY-y)*t,a+(rand()-.43)*(i?1.27:.63),len*(.45+rand()*.25),r*.51,k-1);
        }
      }else{
        c.beginPath();
        for(let i=0;i<13;i++){
          const px=endX+(rand()+rand()-1)*.45,py=endY+(rand()+rand()-1)*.27;
          const l=rand()*.105+.046;
          c.moveTo(px,py);c.ellipse(px,py,l,l*(.13+rand()*.35),a-.82+1.55*rand(),0,pi*2);
        }
        c.fill();
      }
    }
    for(let i=0;i<15;i++)spray(-7.7,7-i*.98,-.05-.54*rand(),2+rand()*2,.05+rand()*.12,4);
    for(let i=0;i<7;i++)spray(7.65,5.87-i*1.92,pi+.42*rand(),1.5+rand()*1.5,.084,4);
    // A few closer boughs break up the pools of light over the doors.
    for(let i=0;i<8;i++)spray(-3.4,4.56-i*.425,-.45+rand()*.2,1.15+rand()*.87,.069,3);
    const t=new T.CanvasTexture(sheet);
    t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;
    t.minFilter=T.LinearMipmapLinearFilter;
    return t;
  }

  const vertex=`
  attribute vec4 stock;
  uniform float travel,cut;
  varying vec3 site,local,N;
  varying vec4 mark;
  #ifdef BREEZE
    uniform vec4 breeze;
    varying float reach_;
    ${host.SerraSway.field}
    // One passing gust crosses the whole bed. Twigs and leaf bases sample
    // the same displacement, with finer movement confined to the tips.
    float reachOf(vec3 p){
      float k=stock.x;
      if(k==14.||k==15.)return 0.;
      // Hakone grass, fringe shoots and low groundcover, in metres.
      if(k>15.5)return stock.w*stock.w*(k<16.5?.046:k<17.5?.004:.009);
      // The trained pine on the east side has a stiffer crown.
      return (p.x>0.?.021:.046)*(.24*smoothstep(.18,1.9,p.y)+.76*smoothstep(.35,4.9,p.y));
    }
  #endif
  void main(){
    local=position;mark=stock;
    vec3 pos=position;
    #ifdef DRAWING
      #ifdef PLANT
        pos.y*=mix(.002,1.,smoothstep(14.,147.,travel));
      #elif defined(COURT)
        // Keep the horizontal outlines above grade from their first
        // drawn frame, without a large flat sheet bursting through y=0.
        pos.y*=mix(.36,1.,smoothstep(82.,125.,travel));
      #else
        #ifdef WALL
          if(position.y>4.535 && stock.x!=1.){
            pos.z=mix(min(pos.z,.194),pos.z,smoothstep(4.29,5.14,cut));
          }
        #endif
        // Preserve the order of all courses. Clamping every top face
        // onto the cut made the soffit fight the wall cap for depth.
        pos.y*=min(1.,cut/5.18)*smoothstep(30.,54.,travel);
      #endif
    #endif
    vec4 wp=modelMatrix*vec4(pos,1.);
    site=wp.xyz+vec3(15.,0.,-2.);
    N=mat3(modelMatrix)*normal;
    #ifdef BREEZE
      // Keep the baked self-shade and survey coordinates on each leaf.
      reach_=breeze.y*reachOf(pos);
      if(reach_>0.)wp.xyz+=reach_*gale(wp.xyz+vec3(30.,0.,24.),breeze.x);
    #endif
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;
  // Same sky radiance at the top of the paper and on the walk dome.
  host.SerraSky=`
    vec3 entrySky(vec3 dir,vec3 tint){
      float air=smoothstep(.04,.81,dir.y);
      return tint*mix(vec3(1.11,1.012,.93),vec3(.316,.484,.721),air);
    }
  `;
  // High, wind-drawn cloud over the ridges. The sheet hangs on a plane, so it narrows and
  // thickens toward the horizon as real cloud does. A second look toward the sun gives each
  // bank a lit edge and a cool underside. Fragment only: the ridges use the plain sky above.
  host.SerraClouds=`
    float skHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float skNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
      return mix(mix(skHash(i),skHash(i+vec2(1.,0.)),f.x),mix(skHash(i+vec2(0.,1.)),skHash(i+vec2(1.)),f.x),f.y);}
    float skBank(vec2 p,float fw){
      // broad weather first, then fibres combed along the wind
      vec2 w=vec2(skNoise(p*.43+7.1),skNoise(p*.43+31.7))-.5;
      float broad=skNoise(p*vec2(.31,.52)+w*1.1);
      vec2 q=p*vec2(1.25,2.3)+w*2.1;
      float s=0.,a=.5,sum=0.;
      for(int i=0;i<5;i++){
        float seen=1.-smoothstep(.35,.9,fw*exp2(float(i))*1.9);
        s+=a*mix(.5,skNoise(q),seen);sum+=a;a*=.52;
        q=mat2(1.62,1.18,-1.18,1.62)*q+3.7;
      }
      return s/sum*.62+broad*.55;
    }
    vec3 skyClouds(vec3 d,vec3 c,vec3 toSun,vec3 lit,float amount){
      float up=smoothstep(.012,.13,d.y);
      if(up<=0.||amount<=0.)return c;
      // A pale sky leaves white cloud nothing to stand against. Deepen the air between the banks.
      float pale=smoothstep(.55,1.,dot(c,vec3(.2126,.7152,.0722)));
      c*=mix(vec3(1.),vec3(.60,.745,.90),pale*smoothstep(-.02,.30,d.y)*amount);
      vec2 p=d.xz/(d.y+.16)*1.55+vec2(4.3,1.7);
      float fw=length(fwidth(p));
      float a=skBank(p,fw),b=skBank(p+normalize(toSun.xz+1e-4)*.34,fw);
      float low=.045*(1.-smoothstep(.06,.4,d.y));
      float body=smoothstep(.575-low,.79-low,a),veil=smoothstep(.44,.70,a)*.20;
      float cover=clamp(body*.86+veil,0.,.92)*up*amount;
      float open=clamp(.62+(a-b)*3.6,0.,1.);
      float toward=max(dot(d,toSun),0.);
      float l=dot(c,vec3(.2126,.7152,.0722));
      vec3 shade=mix(c,vec3(l),.55)*vec3(.80,.83,.90);
      vec3 sunny=lit*(l*1.12+.17)+lit*.42*pow(toward,9.);
      return mix(c,mix(shade,sunny,open*(1.-.35*body)),cover);
    }
  `;
  const palettes={
    morning:[[1.,.792,.613],[.863,1.,1.23],[.871,1.062,1.44],.811],
    noon:[[1.19,1.104,.924],[1.136,1.225,1.42],[.659,1.05,1.72],.429],
    warm:[[1.,.737,.503],[.922,.963,1.091],[.844,1.043,1.283],.92],
    night:[[.047,.077,.156],[.114,.163,.294],[.014,.027,.062],1.36],
    golden:[[1.,.656,.364],[.87,.93,1.12],[.884,1.078,1.285],1.]
  };
  const common=`
  varying vec3 site,local,N;
  varying vec4 mark;
  uniform sampler2D grain,shade,terrain,mask,pebbles;
  uniform highp sampler2DShadow crown;
  uniform mat4 sunView;
  uniform float travel,turn,spots;
  uniform vec4 breeze;
  const vec3 sun=vec3(-.618,.398,.679);
  uniform vec3 afternoon,sky;
  uniform float dusk;
  float sat(float v){return clamp(v,0.,1.);}
  float sq(float x){return x*x;}
  vec4 noise4(vec2 p){return texture2D(grain,p/256.);}
  float n(vec2 p){return noise4(p).x-.5;}
  float clouds(vec2 uv){
    return n(uv)*.62+n(uv*2.21+.34)*.27+n(uv*5.8)*.11;
  }
  float canopyLight(vec3 p){
    vec3 pr=(sunView*vec4(p,1.)).xyz*.5+.5;
    if(min(pr.x,pr.y)<.001||max(pr.x,pr.y)>.999)return 1.;
    pr.z-=.00051;
    vec2 d=vec2(.00043,.00058);
    float a=texture(crown,pr+vec3(d,0.))+texture(crown,pr-vec3(d,0.));
    d.x=-d.x;
    return .25*(a+texture(crown,pr+vec3(d,0.))+texture(crown,pr-vec3(d,0.)));
  }
  float nearOcclusion(vec3 p){
    vec2 uv=vec2(.5,1.)+p.xz*vec2(1.,-1.)/13.;
    if(p.y>.95||uv.y<0.)return 1.;
    float occ=0.;
    vec2 d=vec2(.0023,.003);
    for(int i=0;i<4;i++){
      vec2 dz=vec2(texture2D(terrain,uv+d).r,texture2D(terrain,uv-d).r)-p.y;
      occ+=dot(smoothstep(vec2(.012),vec2(length(d)*11.),dz),vec2(.099));
      d=mat2(.457,1.617,-1.617,.457)*d;
    }
    return max(.1,1.-occ);
  }
  float leaves(vec3 p){
    vec2 projected=p.xy+vec2(.91,-.586)*p.z-breeze.zw;
    vec2 uv=projected*.0625+.5;
    float d=textureLod(shade,uv,2.17).r;
    #ifdef COURT
      float light=canopyLight(p);
    #else
      vec2 coord=(projected+vec2(8.,1.5))/vec2(16.,8.);
      float light=.68*textureLod(mask,coord,2.33).r+.32*textureLod(mask,coord,3.52).r;
    #endif
    return (.089+.911*mix(d,textureLod(shade,uv,3.55).r,.35))*(.06+.94*light);
  }
  // Distance to the five downlight axes. Their penumbras broaden towards
  // the sill. A narrow wall wash reaches the vertical grain behind each lamp.
  float cone(vec3 p){
    float h=max(.05,4.55-p.y);
    vec2 d=vec2(p.x-clamp(floor(p.x/2.04+.5),-2.,2.)*2.04,p.z-1.22+.632*h);
    float g=dot(d,d)/(h*h);
    return spots*exp2(-5.2*g)*min(1.,h*.96)*3.81/(.81+h*h);
  }
  float eave(vec3 p){
    return 1.-smoothstep(4.216,4.742,p.y+(2.33-p.z)*.586);
  }
  float boxD(vec2 p,vec2 h){
    vec2 q=abs(p)-h;return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);
  }
  vec3 metal(vec3 normal,vec3 V,float key,float glint){
    vec3 r=reflect(-V,normal);
    float strip=smoothstep(.08,.287,r.y)*(1.-smoothstep(.31,.66,r.y));
    float rim=pow(1.-sat(dot(normal,V)),4.);
    float card=pow(sat(dot(r,normalize(vec3(-.82,.2,.6)))),14.);
    float spec=pow(sat(dot(r,sun)),128.)*key;
    vec3 light=sky*(.005+.029*sat(r.y)+.054*strip)+afternoon*(card*.254+.78*spec+.026*key+.066*glint);
    light+=vec3(.071,.046,.027)*glint*(.71+.42*dusk);
    return light*(.89+.87*rim)+vec3(.007,.006,.005);
  }
  `;
  const wall=`
    vec3 shadeSurface(vec3 p,vec3 normal,vec3 V,out vec3 paper){
      float x=abs(p.x),y=p.y,z=p.z;
      float skyOcclusion=.2+.8*smoothstep(-.21,1.82,4.6-y);
      float sunLit=leaves(p)*eave(p);
      float spot=cone(p);
      float portal=boxD(vec2(p.x,y),vec2(${edge},4.71));
      float bench=boxD(vec2(p.x-${benchMid},y-.383),vec2(${benchWidth/2},.196));
      float direct=sunLit*smoothstep(-.018,.018,boxD(vec2(p.x-.163,y+.112),vec2(${edge},4.73)));
      float darken=1.-.6*exp(-9.*abs(portal))-.56*exp(-7.*abs(bench));
      darken*=.58+.42*smoothstep(0.,.6,y);
      paper=vec3(.878,.842,.782)*(.85+.15*sat(normal.z+normal.y))*(.82+.18*darken);
      if(mark.x<.5){
        paper*=.41;
        return vec3(.0043,.0037,.0036);
      }
      if(mark.x<1.5){
        float row=mark.y;
        vec2 uv=vec2(p.x+row*5.,y+row*23.);
        bool side=row>20.;
        if(side)uv.x=z+row*5.;
        float across=side?mod(y,.49)-.245:mod(y,.52)-.26;
        float d=.26-abs(across);
        // A wandering pith, eccentric cathedral cut and irregular elongated
        // knots. Vary the growth width on the two sides of each knot.
        float a=clouds(uv*vec2(.58,1.23)),b=clouds(uv*vec2(2.5,7.2));
        float u=uv.x+.3*a;
        float bend=uv.y+.163*a+.065*b+.015*n(uv*vec2(8.,22.));
        float slot=floor(u/1.37);
        vec4 seed=noise4(vec2(slot,floor(row*233.)));
        vec2 eye=vec2(fract(u/1.37)-.28-.44*seed.r,across+.293*(seed.g-.5)+.059*b);
        eye.x*=mix(.72,1.76,seed.a);
        eye.y*=2.67;
        float radius=length(eye);
        float curl=exp(-5.4*radius);
        float field=bend+(.734+.54*seed.b)*eye.y*curl;
        vec2 fibre=vec2(uv.x,field);
        float rings=(field+row*.3)*(.76+.44*fract(row*2.059));
        float phase=296.*rings+9.*n(fibre*vec2(.74,13.44))+3.4*n(fibre*vec2(9.,74.));
        float dx=fwidth(phase);
        float edge=pow(.5+.5*sin(phase),6.)*(1.-smoothstep(1.13,4.28,dx));
        float deep=pow(.5+.5*sin(.41*phase),4.)*(1.-smoothstep(1.6,6.3,dx));
        float fine=n(fibre*vec2(12.,311.));
        float cut=n(uv*vec2(42.,260.));
        vec4 tooth=noise4(uv*vec2(188.,491.));
        float pores=dot(tooth.xyz-.5,vec3(.83,.48,.36));
        float late=n(fibre*vec2(1.24,29.));
        float aged=sat(.52+1.14*n(uv*vec2(3.,7.))+.89*cut+.43*pores);
        float fiber=.35*fine+.32*cut+.34*pores;
        float flake=pow(sat(1.-9.6*abs(cut)),4.)*.14;
        float scar=smoothstep(.006,.094,radius);
        float board=.921+.12*sin(row*15.7)+.17*late;
        float relief=board*max(.18,.84+.41*edge+.28*deep+fiber+.14*a);
        relief*=.38+.62*scar;
        float ao=darken*skyOcclusion*(.64+.36*smoothstep(.0,.014,d));
        float roll=mix(.24,1.,sat(side?normal.x:normal.z))*(1.+.52*cut+fiber);
        // Fire splits the face along the grain first, in long fissures of every width, and then across it, here and there,
        // into plates from a thumb to a hand long. No two rows share a rhythm and many a plate never broke at all.
        // (Rows of one height and one length were drawn at first: from the door the wall was laid in tiny bricks.)
        float strip=field*(58.+26.*seed.r)+1.3*b+1.1*n(vec2(uv.x*2.3,field*21.))+.35*n(vec2(uv.x*17.,field*60.)),line_=floor(strip);
        float h1=fract(sin(line_*12.9898+3.1)*43758.5453),h2=fract(sin(line_*78.233+1.7)*24634.6345);
        float len=mix(7.,30.,h1*h1),along_=uv.x*len+31.*h2+.55*n(uv*vec2(11.,47.)),split=floor(along_);
        float own=fract(sin(dot(vec2(split,line_),vec2(12.9898,78.233)))*43758.5453),torn=fract(own*91.7+h2);
        float fw=max(fwidth(field)*70.,fwidth(uv.x)*24.),near=1.-smoothstep(.30,.95,fw);
        vec2 in_=vec2(fract(along_),fract(strip))-.5;
        float dRow=(.5-abs(in_.y))/70.,dEnd=(.5-abs(in_.x))/len,pix=max(fwidth(field),fwidth(uv.x)*.7)*.7;
        float fissure=1.-smoothstep(.0002,.0008+.0026*h2*h2+pix,dRow-.0010*(tooth.x-.5)),check_=(1.-smoothstep(.0002,.0007+.0012*torn+pix,dEnd))*smoothstep(.28,.62,torn);
        float crack=mix(.16,max(fissure*(.55+.45*h2),check_*.85),near);
        float silver=mix(.42,.16+.62*own*own*(.5+aged),near)*(1.-crack);
        relief*=(1.-.78*crack)*mix(1.,.80+.34*own+.18*in_.y*(torn-.5),near);
        float gloss=pow(sat(edge*.42+deep*.26+.30*silver+fiber),2.);
        vec3 ash=vec3(.0189,.0173,.0155)*relief;
        vec3 pool=vec3(.96,.52,.214)*spot;
        vec3 warm=afternoon*direct;
        vec3 lit=ash*(sky*.983+pool*(.92+.51*dusk)+warm*2.11);
        lit+=max(0.,gloss*(aged+.39)+flake)*(.012*sky+.063*pool+.095*warm);
        paper*=mix(.41,1.,smoothstep(.003,.014,d))*(.898+.051*board+.066*fine);
        return lit*max(.135,ao)*max(.38,roll);
      }
      if(mark.x<2.5){
        vec2 uv=p.xy+p.z*vec2(.9,.55);
        float roll=.96+.31*clouds(uv*5.)+.214*n(uv*427.);
        float facing=sat(normal.z+normal.y*.38);
        float key=sunLit*sat(dot(normal,sun))*(y<4.62?smoothstep(.11,.46,z):1.);
        key+=smoothstep(4.63,4.78,y)*facing*leaves(p)*.91;
        paper*=.69+.18*facing;
        return roll*(vec3(.015,.012,.011)*(.45+.55*facing)*(1.-.75*dusk)+afternoon*(.071*key+.007*spot)+vec3(.084)*pow(sat(dot(normal,normalize(V+sun))),64.));
      }
      if(mark.x<3.5){
        vec2 uv=p.xz;
        if(p.y<4.3)uv=vec2(p.y,p.z);
        float seam=min(abs(fract(uv.x/2.04+.5)-.5),abs(fract(uv.y*2.1)-.5));
        float timber=.89+.32*clouds(uv*vec2(2.,5.))+.33*n(uv*vec2(12.,208.));
        vec2 delta=vec2(mod(p.x+1.02,2.04)-1.02,p.z-1.22);
        float pool=exp(-3.4*length(delta))*spots;
        if(p.y<4.3)return vec3(.103,.053,.026)*timber*(.64+leaves(p)*1.4)*(.64+.51*abs(normal.x));
        paper*=.88;
        return vec3(.082,.023,.009)*timber*(.57+2.06*pool)*(.67+.33*smoothstep(.0,.006,seam));
      }
      if(mark.x<4.5){paper*=.4;return metal(normal,V,0.,.016);}
      if(mark.x<5.5){paper=vec3(.986,.92,.741);return vec3(7.,3.77,1.33)*spots;}
      vec2 uv=vec2(p.x+.52*p.z,y+p.z);
      float mica=n(uv*381.)*.71+n(uv*156.)*.43+n(uv*11.)*.23+clouds(uv)*.18;
      float rock=.86+mica+.071*sin(uv.x*22.+uv.y*26.+12.*n(uv*14.));
      if(mark.y>90.)return vec3(.226,.19,.152)*rock*sky;
      float contact=.73+.27*smoothstep(.28,.63,p.z);
      vec3 c=vec3(.253,.214,.184)*(.53+.54*rock)*contact;
      return c*(.37*sky+afternoon*sunLit*1.48+vec3(.91,.566,.282)*spot*(.18+.37*dusk))*(.78+normal.y*.24);
    }
  `;
  const door=`
    float handleDist(vec2 q){
      return max(abs(length(q)-.312)-.026,.037-abs(q.x));
    }
    vec3 shadeSurface(vec3 p,vec3 normal,vec3 V,out vec3 paper){
      vec2 uv=vec2(local.x+sign(p.x)*${hinge},local.y);
      float y=p.y,x=abs(uv.x);
      float f=dot(normal,sun);
      float gloss=sat(dot(normal,V));
      float openSky=smoothstep(.12,.92,normal.z);
      float shadeFrame=boxD(vec2(p.x-.385,p.y+.253),vec2(${jamb},${head}+.03));
      float key=leaves(p)*eave(p)*(1.-smoothstep(-.146,.02,shadeFrame))*sat(f*1.45);
      float sunbreak=exp(-sq((uv.y-2.18+uv.x*.42)*2.32)-sq(uv.x*1.11));
      key+=sunbreak*sat(f*1.37)*.246;
      float spot=cone(p)*openSky;
      if(mark.x>3.5&&mark.x<4.5){
        paper=vec3(.187,.17,.14);
        // Machining follows the arc of the pull. Suppress lines thinner
        // than the camera pixel. Keep contact at the mounting collars.
        vec2 radius=uv-vec2(0.,1.638);
        float distance=length(radius);
        float azimuth=atan(radius.y,abs(radius.x)+.0001);
        float grain=(n(vec2(distance*435.,azimuth*8.))-.5)
          *(1.-smoothstep(.0006,.0035,fwidth(distance)));
        float rub=smoothstep(.12,.31,abs(radius.x))*(1.-smoothstep(.016,.035,abs(distance-.312)));
        float patina=.86+.11*rub+.10*grain+.086*n(uv*54.);
        return patina*(metal(normal,V,key,spot)*vec3(1.49,1.08,.676)+vec3(.032,.016,.007)*sky
          +sky*vec3(.326,.211,.104)*pow(sat(dot(normal,normalize(V+sun))),39.));
      }
      vec2 h=uv-vec2(0.,1.638);
      float ring=handleDist(h);
      float penumbra=handleDist(h-vec2(.120,-.071));
      float stem=length(abs(h)-vec2(.1244,.2861));
      float shadows=smoothstep(-.01,.015,penumbra);
      float contact=(1.-.64*exp(-14.*max(0.,ring)))*(1.-.77*exp(-32.*max(0.,stem-.024)));
      float jamb=1.-.63*exp(-6.3*max(${hinge}-.005-x,0.))-.42*exp(-8.*max(${head}-y,0.));
      float sill=.55+.45*smoothstep(.013,.62,y);
      float ao=max(.22,jamb)*sill*contact;
      // Thin lacquer, slightly cloudy ground under a quiet satin finish.
      float under=.935+.177*clouds(uv*1.541)+.127*clouds(uv*8.)+.083*n(uv*vec2(340.,51.));
      float dust=.071*n(uv*428.)+.036*n(uv*113.);
      float foot=1.-smoothstep(.05,1.96,y);
      // Muted iron oxide over a timber substrate. The rubbed corners
      // deepen toward the return instead of glowing in grazing light.
      float field=sat(min(x,${hinge}-x)*14.);
      float fibre=n(uv*vec2(47.,.43))-.5;
      vec3 body=vec3(.111,.0158,.0107)*(.84+.16*field)*under*(1.+.031*fibre);
      vec3 amb=vec3(.477,.489,.497)+foot*vec3(.127,.073,.033);
      vec3 light=amb*mix(vec3(1.),sky,dusk)+afternoon*(key*shadows*1.79)
        +vec3(1.,.66,.338)*spot*(.398+dusk*.61);
      vec3 refl=reflect(-V,normal);
      float roll=.5+.5*refl.x;
      vec3 sheen=sky*(.0031+.0035*roll+.018*pow(1.-gloss,4.));
      sheen+=vec3(.015,.006,.002)*spot*sat(.52+refl.y);
      sheen+=afternoon*.024*pow(sat(dot(refl,sun)),6.)*key*shadows;
      float seam=smoothstep(.002,.018,x);
      float lip=.59+.41*smoothstep(.36,.9,abs(normal.z)+turn);
      float hairline=smoothstep(.0,.012,min(x,${hinge}+.001-x));
      paper=mix(vec3(.232,.16,.111),vec3(.836,.767,.686),hairline)*(.76+.24*ao);
      if(mark.x<.5)return vec3(.003);
      float pool=1.-.52*smoothstep(.8,2.53,x)*(1.-smoothstep(.7,1.99,y));
      return (body*light+sheen)*(1.+dust)*ao*lip*(.55+.45*seam)*pool;
    }
  `;
  const court=`
    // One grain at a time, from the tile in garden-stock.js: r,g slope, b tone, a height above the gaps.
    uniform sampler2D sandTile;
    vec4 grainsAt(vec2 q,float which){
      vec2 a=q*3.30;
      vec4 A=texture2D(sandTile,a),B=texture2D(sandTile,mat2(.743,.669,-.669,.743)*a*.817+.37);
      B.xy=mat2(.743,-.669,.669,.743)*(B.xy-.5)+.5;
      return mix(A,B,smoothstep(.44,.56,which));
    }
    vec3 shadeSurface(vec3 p,vec3 normal,vec3 V,out vec3 paper){
      vec2 uv=p.xz;
      float bench=boxD(uv-vec2(${benchMid},.641),vec2(${benchWidth/2}-.023,.336));
      float projected=boxD(uv-vec2(${benchMid}+.375,.114),vec2(${benchWidth/2}+.13,.654));
      float ao=(.57+.43*smoothstep(.19,1.,p.z))*(.055+.945*smoothstep(-.33,.27,bench));
      float key=leaves(p)*smoothstep(-.069,.048,projected);
      float border=abs(p.x);
      float moss=min(length((uv-vec2(-4.13,3.3))*vec2(1.,.84)),length((uv-vec2(4.57,4.51))*vec2(.93,.67)));
      ao*=.35+.65*smoothstep(1.45,2.54,moss);
      float under=sat(.277+.723*normal.y)*(.36+.64*smoothstep(.003,.026,p.y));
      ao*=nearOcclusion(p);
      // The two nearest slabs catch the soft tip of the outer birch.
      float dappling=textureLod(shade,vec2(p.x+.43*p.z,p.z)*.083+vec2(.022,-.096)-breeze.zw*.13,1.4).r;
      key*=1.-.37*(1.-dappling)*smoothstep(6.9,8.71,p.z)*(1.-smoothstep(9.31,10.42,p.z));
      vec3 light=sky*vec3(.339,.357,.381)+key*afternoon*1.105;
      if(dusk>.01){
        vec2 recess=vec2(mod(p.x+1.02,2.04)-1.02,p.z-1.26);
        light+=vec3(.81,.442,.166)*spots*.529*exp(-dot(recess,recess)*.56);
        float closest=min(distance(uv,vec2(-1.89,2.8)),distance(uv,vec2(1.98,7.34)));
        light+=vec3(1.,.68,.31)*spots*.375*exp(-closest*2.76);
      }
      // A slab is stone all the way through: its edges read their own height, not the line above them drawn down.
      vec2 face=abs(normal.y)>.62?uv:vec2(p.x+p.z,p.y*1.6+p.z);
      vec2 id=face+mark.y*31.;
      float chip=n(id*223.), grit=n(id*416.);
      if(mark.x>9.5||mark.x<7.5){
        paper=vec3(.33);
        if(mark.x==5.)return vec3(1.33,.73,.24)*spots;
        return metal(normal,V,key,.01);
      }
      if(mark.x<8.5){
        vec2 base=uv/2.145;
        float macro=clouds(uv*2.1);
        // Crushed granite, a centimetre and a half across, with finer grit washed down into the gaps.
        vec4 chips=grainsAt(uv*.47,macro),crumbs=grainsAt(uv.yx*1.13+4.7,macro);
        vec2 lean=normalize(sun.xz+vec2(1e-4));
        float turned=max(.25,1.+2.3*dot(chips.xy-.5,-lean)),low=(.50+.62*crumbs.b)*(.35+.65*crumbs.a)*(1.+.8*dot(crumbs.xy-.5,-lean));
        float stone=max(.038,mix(low*.72,(.70+1.12*chips.b+.34*smoothstep(.8,1.,chips.b)-.40*(1.-smoothstep(.02,.11,chips.b)))*turned*(.52+.56*chips.a),smoothstep(.16,.80,chips.a))+.30*(macro-.5)+.16*(grit-.5));
        vec2 bed=vec2(.5,1.)+p.xz*vec2(1.,-1.)/13.;
        float h=textureLod(terrain,bed,4.1).r;
        ao*=1.-.71*smoothstep(.007,.137,h);
        // Finer grit and a warm earth contact where the moss laps the gravel.
        float fringe=smoothstep(.012,.069,textureLod(terrain,bed,2.6).r+.012*chip);
        stone*=1.-.26*fringe;
        float joint=mod(uv.y-1.98,1.036);
        float rows=min(joint,.972-joint);
        float casting=1.-smoothstep(1.29,1.53,border);
        ao*=1.-casting*.69*smoothstep(-.069,-.021,rows);
        paper=vec3(.926,.911,.85)*(.95+.055*stone);
        return mix(vec3(.361,.343,.312),vec3(.318,.286,.240),fringe)*light*stone*ao;
      }
      float streak=clouds(id*vec2(4.,14.));
      float streak2=clouds(id*vec2(33.,74.));
      float mottling=clouds(id*2.1)+streak*.45+streak2*.77+n(id*61.)*.40;
      float pits=texture2D(pebbles,face*1.186+.987*mark.y).r;
      float stains=smoothstep(.39,.46,.63*streak+streak2+n(id*22.)*.25);
      float stain=.839+.434*mottling+.234*chip+.16*grit+.037*sin(mark.y*6.1)+.251*(pits-.51)-.159*stains;
      float side=min(mark.z,1.-mark.z)*2.9;
      float lip=min(side,min(mark.w,1.-mark.w));
      stain*=.83+.17*smoothstep(.001,.024,lip);
      paper=vec3(.885,.855,.786)*under;
      return vec3(.561,.528,.487)*light*ao*stain*under;
    }
  `;

  // The two passes share a literal ink formula. The first has no
  // lighting maps, shadow samplers or dependencies on the detailed scene.
  const foliageWash=`
    vec3 leafWash(vec3 N){
      float k=mark.x, id=mark.y;
      float up=clamp(N.y*.57+.46,0.,1.);
      vec3 pigment;
      if(k<11.5) pigment=vec3(.384,.35,.28)+.17*(.34+.66*up);
      else if(k<13.5){
        float sunward=clamp(dot(N,vec3(-.618,.398,.679)),0.,1.);
        pigment=mix(vec3(.286,.361,.249),vec3(.646,.711,.469),clamp(id*.67+mark.w*.32,0.,1.))*(.86+.14*sunward);
      }else if(k<15.5) pigment=(k<14.5?vec3(.704,.761,.565):vec3(.691,.666,.601))*(.73+.27*up);
      else if(k>16.5) pigment=vec3(.575,.645,.395);
      else pigment=mix(vec3(.382,.474,.295),vec3(.848,.823,.519),id);
      float wash=mark.x<11.5?.11:mark.x<13.5?.224:mark.x<14.5?.42:.14;
      return mix(pigment,vec3(.96078,.94509,.90588),wash*(1.-smoothstep(32.,146.,travel)));
    }
  `;
  host.SerraLeafPrint=function(travel,inkAmount){
    return new T.ShaderMaterial({
      uniforms:{travel,inkAmount},defines:{DRAWING:1,PLANT:1},side:T.DoubleSide,vertexShader:vertex,
      fragmentShader:`varying vec3 N;varying vec4 mark;uniform float travel;`
        +foliageWash+host.SerraSurvey.planInk+`
        void main(){
          gl_FragColor=vec4(printSection(leafWash(normalize(N))),1.);
        }`
    });
  };
  const finish=paper=>`
    #ifdef BREEZE
      varying float reach_;
    #endif
    #ifdef DRAWING
    ${paper||host.SerraSurvey.planInk}
    #ifdef PLANT
      ${foliageWash}
    #endif
    ${host.SerraSurvey.arrival}
    ${host.SerraSurvey.print}
    #endif
    void main(){
      vec3 normal=normalize(N);
      vec3 V=normalize(cameraPosition-site-vec3(-15.,0.,2.));
      vec3 pigment;
      vec3 sampleSite=site;
      #if defined(DRAWING) && (defined(WALL) || defined(DOOR))
        // Keep the panel seams and fittings attached to their courses.
        sampleSite.y=local.y;
      #endif
      vec3 c=shadeSurface(sampleSite,normal,V,pigment);
      #ifdef DRAWING
        c=max(vec3(0.),c);
        c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
        c=pow(c,vec3(1./2.2));
        float delta=arrivalFront(site,travel);
        float tooth=n(gl_FragCoord.xy)*.034;
        float ds=clamp(length(fwidth(site))*.75,.001,.09);
        vec3 paper=pigment+tooth;
        #ifdef PLANT
          paper=leafWash(normal);
        #endif
        // The door, paving, planting and facade share a single front.
        vec3 result=surveyPrint(site,normal,printSection(paper),c,delta,0.,ds);
        #ifndef PLANT
          #ifdef COURT
            float reliefInk=smoothstep(85.,143.,travel);
          #else
            float reliefInk=smoothstep(31.,103.,travel);
          #endif
          if(reliefInk<1.){
            vec2 plan=site.xz+vec2(15.,26.);
            vec3 stamp=letter(printAt(plan),plan);
            stamp*=1.-.13*occlusion(site+vec3(-15.,0.,2.));
            result=mix(washi(stamp),result,reliefInk);
          }
        #endif
        gl_FragColor=vec4(result,1.);
      #else
        gl_FragColor=vec4(max(vec3(0.),c),0.);
        #ifdef BREEZE
          ${host.SerraSway.mark(true)}
        #endif
      #endif
    }
  `;
  host.SerraSurfaces=function(drawing,random,plate){
    const query=new URLSearchParams(host.location.search);
    const look=query.get('light');
    const [sun,ambient,horizon,power]=Object.hasOwn(palettes,look)?palettes[look]:palettes.golden;
    // The opening page works its grains out in a quiet moment, so the plan is on screen first. The walk needs them at once.
    const grit=host.SerraGrains,small=!!host.SerraWalk?.size?.compact||host.innerWidth<700,sandTile={value:drawing?grit.plain:grit.tile(small)};
    if(drawing)(host.requestIdleCallback||(f=>setTimeout(f,400)))(()=>{sandTile.value=grit.tile(small)},{timeout:1500});
    const uniforms={
      afternoon:{value:new T.Vector3(...sun)},sky:{value:new T.Vector3(...ambient)},
      dusk:{value:look==='night'?1:0},blue:{value:new T.Vector3(...horizon)},
      grain:{value:grain(random)},shade:{value:canopy(random)},
      sunView:{value:new T.Matrix4()},mask:{value:null},sandTile,pebbles:{value:null},terrain:{value:null},crown:{value:null},
      travel:{value:246},turn:{value:0},cut:{value:6},breeze:{value:new T.Vector4(0,0,0,0)},
      spots:{value:query.get('spots')==='0'?0:power}
    };
    if(plate){
      const {box,sheet,notes,scroll,section,inkAmount,dimensional,res,shadow}=plate.uniforms;
      Object.assign(uniforms,{box,sheet,notes,scroll,section,inkAmount,dimensional,res,shadow});
    }
    function material(name,base,double=false){
      const defines={[name]:1};
      if(name==='PLANT')defines.BREEZE=1;
      if(drawing)defines.DRAWING=1;
      return new T.ShaderMaterial({uniforms,defines,vertexShader:vertex,
        fragmentShader:common+base+finish(plate?.paper),side:double?T.DoubleSide:T.FrontSide});
    }
    function setBreeze(wind){
      const t=wind?.time||0,k=wind?.strength||0;
      // The western canopy casts a soft pattern on the door. Move its
      // projection a few millimetres without rebaking the light maps.
      host.SerraSway.front.value=t;
      uniforms.breeze.value.set(t,k,k*.014*Math.sin(1.62*t+1.2),k*.004*Math.sin(2.53*t+2.1));
    }
    return {wall:material('WALL',wall),court:material('COURT',court),door:material('DOOR',door),setBreeze,
      botanics:base=>material('PLANT',base,true),uniforms};
  };
})(globalThis);
