// Sun on a floor of ash, a second sky source through the north lights,
// and an unlit television. All distances and material repeats in metres.
(function(host){
  'use strict';
  const T=host.THREE;
  const vertexShader=`
    attribute vec4 stock;
    varying vec3 p,n;
    varying vec4 tag;
    void main(){
      p=position;n=normal;tag=stock;
      if(tag.x==12.)tag=vec4(12.,tag.y/255.,(tag.z-128.)/127.,tag.w/255.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const fragmentShader=`
    varying vec3 p,n;
    varying vec4 tag;
    uniform float cut,phase;
    uniform vec3 origin;
    uniform sampler2D field,yarn,boughs,depthMap;
    ${host.SerraSurvey.field}
    ${host.SerraRock.glsl}
    float S(float t){ return smoothstep(0.,1.,t); }
    float sat(float t){return clamp(t,0.,1.);}
    float sq(float t){return t*t;}
    float h(float t){return fract(sin(t*12.11+1.22)*12454.31);}
    vec4 f(vec2 q){return texture2D(field,q);}
    float pool(vec2 q){return exp(-dot(q,q));}
    float band(float d,float r,float b){return 1.-smoothstep(r-b,r+b,abs(d));}
    float ao(float d,float w,float k){return 1.-k*exp(-max(0.,d)/w);}
    float edge(float d,float w){
      float feather=max(.00018,.58*fwidth(d));
      return band(d,w,feather)*min(1.,w/feather);
    }
    float rect(vec2 v,vec2 size){vec2 d=abs(v)-size;return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);}
    vec2 uv(vec3 N){return abs(N.y)>.65?p.xz:abs(N.z)>.68?p.xy:p.zy;}
    ${host.SerraTimber}
    vec3 floorboard(){
      float lane=p.z/.186,i=floor(lane),u=(p.x+8.7*h(i))/2.59;
      float s=h(i*103.6+floor(u));
      vec3 c=timber(p.xz,s,.56)*vec3(1.,1.046,.937);
      float d=(fract(lane+.5)-.5)*.186;
      return c*(.923+.173*s-.412*edge(d,.0016)+.156*edge(d-.0028,.0009)-.318*edge((fract(u+.5)-.5)*2.59,.0011));
    }
    vec3 cypress(vec3 N){
      // Cut the slab through a single system of rings. The cathedrals on
      // top and the end grain are sections of the same displaced cylinders.
      vec3 d=p-vec3(3.64,.081,4.918);
      vec4 drift=f(d.xz*vec2(.212,1.34));
      float v=d.z+.033*sin(4.2*d.x)+.042*drift.x;
      float u=d.y+.013*sin(7.1*d.x+v*8.)+.026*drift.z;
      float r=length(vec2(u*.78+.062,v*.67))+.012*drift.y;
      // Years, not bands: a few millimetres each, good years wide and poor ones narrow. Pale spring wood darkens slowly
      // into a hard summer line. From across the room only the slow change from decade to decade is left.
      float cycle=196.*r+1.9*sin(23.*r+drift.g*3.)+.75*sin(71.*r),w=fwidth(cycle);
      float t=fract(cycle),year=smoothstep(.10,.80,t)*(1.-smoothstep(1.-max(.10,1.2*w),1.,t));
      float seen=1.-S((w-.22)*2.1),age=.5+.5*sin(11.7*r+2.*drift.r);
      vec2 along=vec2(d.x,(v+u));
      float hair=tmNoise(along*vec2(9.,1450.))-.5,strand=tmNoise(along*vec2(2.6,190.))-.5;
      float fine=1.-smoothstep(.0004,.0016,fwidth(along.y));
      float end=smoothstep(.6,.9,abs(N.x));
      vec3 c=mix(vec3(.640,.420,.236),vec3(.455,.262,.128),seen*year*(.62+.3*age)+(1.-seen)*.30*(.7+.3*age));
      c*=.965+.13*(age-.5)+.20*(drift.g-.46)+(1.-end)*(.11*strand+.15*fine*hair);
      return c*mix(1.,.72,end);
    }
    vec3 fabric(float k,vec3 N,vec3 V,float id){
      vec2 q=uv(N);
      vec4 grain=f(2.98*q+id);
      bool rug=k==9.;
      vec4 twill=texture2D(yarn,q*(rug?6.8:16.02));
      float w=.933+.354*(grain.r-.5)+.244*(grain.g-.5)+.658*(twill.r-.5)+.264*(twill.g-.5);
      if(rug){
        vec2 d=abs(p.xz-vec2(3.64,4.59))-vec2(2.845,2.47);
        float selvedge=-max(d.x,d.y);
        float marks=.5+.5*sin(p.z*211.+sin(p.x*161.)*1.74);
        w+=.18*(marks-.5)*(1.-S(.65*fwidth(p.z)*76.));
        w+=1.06*(f(q*vec2(18.6,.866)).g-.5)-.277*edge(selvedge-.024,.005);
        w*=.877+.116*S(selvedge*18.);
        return vec3(.491,.335,.222)*w;
      }
      if(k==6.){
        float d=length(vec2(p.x-(p.x<3.?1.255:6.025),p.y-.997));
        return vec3(.012,.011,.013)*w*(1.-.242*band(d,.122,.018)+.124*edge(d-.119,.004));
      }
      if(k==8.||k==20.){
        // Melton wool: an even body with a fleck of paler and darker fibre in it. (Broad clouds of tone read as stains.)
        vec4 fleck=f(q*13.7+id*3.1),lint=f(q.yx*31.3-id);
        w=.955+.075*(grain.r-.5)+.30*(twill.r-.5)+.12*(twill.g-.5)+.36*(fleck.g-.5)+.30*(lint.r-.5);
        w+=.20*smoothstep(.70,.86,fleck.b);
      }
      if(k==18.){
        float wave=sin((tag.y>.5?p.z:p.x)*1231.)*(1.-S(fwidth(p.x+p.z)*343.));
        return vec3(.788,.642,.513)*(.96+.12*(w-.93)+.054*wave);
      }
      vec3 col=id<1.?vec3(.099,.086,.074):id<2.?vec3(.026,.034,.062):vec3(.628,.464,.319);
      if(k==20.)return col*w*.655;
      float rim=pow(sat(1.-dot(N,V)),3.);
      float fold=sin(tag.z*33.+3.*sin(tag.w*5.+id))+.466*sin(tag.w*42.+id);
      float corner=1.-S(min(1.-abs(tag.z),1.-abs(tag.w))*5.);
      return col*(w+corner*fold*.049)+vec3(.038,.034,.032)*rim;
    }
    vec3 offScreen(vec3 V){
      // Diffuse low-contrast window reflection on a powered-off panel.
      vec3 ray=vec3(-V.x,-V.y,V.z);
      vec2 north=p.xy+ray.xy*p.z/max(-ray.z,.001);
      float glow=pool((north-vec2(3.8,2.81))/vec2(4.8,1.699));
      float mullion=band(mod(north.x-1.,1.4)-.7,.57,.219);
      vec3 panel=vec3(.011,.013,.017);
      panel+=vec3(.035,.038,.041)*glow*(.69+.31*mullion)*band(north.x-4.5,3.5,.62);
      return panel+vec3(.035,.029,.023)*sq(1.-abs(V.z));
    }
    vec3 batten(vec3 N,vec3 V,float id){
      vec3 base=timber(vec2(p.y,p.x+.36*p.z),max(.0,id),.491)*vec3(1.,1.08,.886);
      float d=abs(fract((p.x-.187)*(115./6.926))-.5);
      float relief=id<0.?.29:(.934+.127*id-.235*smoothstep(.245,.404,d))*(.812-.265*N.x-.172*N.z);
      float detail=1.-smoothstep(.017,.041,fwidth(p.x));
      vec3 tv=p-vec3(3.64,1.71,7.66);
      float screen=rect(tv.xy,vec2(1.727,.972));
      float shelf=rect(p.xy-vec2(3.64,.34),vec2(2.04,.151));
      float speaker=rect(vec2(abs(tv.x)-2.385,p.y-.645),vec2(.171,.646));
      float tint=ao(screen,.114,.596)*ao(shelf,.108,.59)*ao(speaker,.145,.293);
      tint*=ao(min(p.y,3.545-p.y),.122,.512)*ao(min(7.13-p.x,p.x-.18),.26,.388);
      float shade=pool((p.xy-vec2(.854,1.03))/vec2(.438,.859));
      return base*(.852+.126*max(0.,N.y))*mix(.665,relief,detail)*tint*(1.-.439*shade);
    }
    // The sun projects through the west lights. Both the projected
    // foliage and the occluder test use this ray, including on the seats.
    const vec2 dir=vec2(1.934,.643);
    float beams(vec3 N){
      vec2 pane=p.zy+vec2(-dir.y,1.)*((p.x-.18)/dir.x);
      float aperture=band(pane.x-4.,2.318,.116)*band(pane.y-1.78,1.683,.131);
      float mullion=band(mod(pane.x-1.5,5./3.)-5./6.,.784,.056);
      float leaf=texture2D(boughs,pane*vec2(.372,.394)+vec2(.527,.043),1.6).r;
      float canopy=S((leaf-.402)*2.68)*(.365+.635*S((f(pane*.452).b-.379)*4.92));
      // Eight looks at the map on a small spiral, a sun's width across: one look drew the map's own squares along the edge.
      float hidden=0.;
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996,r=.052*sqrt((float(i)+.5)/8.);
        hidden+=S((texture2D(depthMap,(p.xz+dir*p.y+r*vec2(cos(a),sin(a)))*.1).r*4.-p.y-.031)*13.);
      }
      float vis=1.-.986*hidden/8.;
      float cosine=max(0.,dot(N,normalize(vec3(-dir.x,1.,-dir.y))));
      return aperture*mullion*vis*cosine*(.077+.923*canopy);
    }
    float contact(){
      vec2 q=p.xz-vec2(3.64,3.33);
      float seat=min(rect(q,vec2(2.15,.56)),rect(vec2(abs(q.x)-1.67,q.y-.699),vec2(.485,.966)));
      float coffee=rect(p.xz-vec2(3.64,4.918),vec2(.921,.412));
      float console=rect(p.xz-vec2(3.64,7.525),vec2(2.04,.251));
      float sp=rect(vec2(abs(q.x)-2.385,p.z-7.38),vec2(.183,.222));
      float pot=length(p.xz-vec2(.653,7.013))-.225;
      float d=min(min(sp,seat),min(pot,coffee));
      float a=ao(d,.106,.754)*ao(d,.391,.216)*ao(console,.302,.628);
      a*=ao(min(min(p.x-.155,8.86-p.x),min(p.z-.119,7.789-p.z)),.167,.492);
      return a;
    }
    vec3 inside(vec3 N,vec3 V,float k,float id){
      if(k==4.)return offScreen(V);
      float west=pool(vec2(p.x*.184,(p.z-4.)*.224));
      float north=pool(vec2((p.x-4.5)*.1,p.z*.208));
      vec3 c=k==0.?vec3(${host.SerraSurvey.chalk}):vec3(.563,.42,.318);
      float shade=1.;
      vec3 gloss=vec3(0.);
      vec3 R=reflect(-V,N);
      if(k<1.5){
        c*=.981+.112*(f(uv(N)*.89).r-.5)+.058*(f(uv(N)*7.).a-.5);
        shade*=ao(min(p.y,3.556-p.y),.197,.326);
        if(k==1.){
          shade=ao(min(min(p.x-.163,8.87-p.x),min(p.z-.14,7.824-p.z)),.239,.323);
          c*=1.193;
        }else if(p.x>7.&&p.z>6.)shade*=ao(abs(p.z-7.764),.16,.263);
      }else if(k==2.){
        c=floorboard()*vec3(.84,.802,.799);
        float hi=pow(sat(1.-V.y),3.);
        gloss=vec3(.282,.222,.156)*hi*(.82*west+.33*north+.119);
      }else if(k==3.)c=batten(N,V,id);
      else if(k==5.){
        c=vec3(.014,.013,.014)*(.862+.87*id);
        float shine=pow(sat(dot(R,normalize(vec3(-.58,.61,-.679)))),16.);
        gloss=vec3(.078,.068,.058)*(shine+.211*sq(sat(1.-dot(V,N))));
      }else if(k==7.){
        vec2 q=id>=3.?p.zy:id>=2.?vec2(p.y,p.x+p.z):uv(N);
        c=timber(q,id,.48);
      }else if(k==19.)c=cypress(N);
      else if(k==10.){
        c=vec3(.094,.067,.045)*(.41+1.16*f(uv(N)*8.62).b);
        gloss=vec3(.049,.044,.035)*sq(1.-sat(dot(V,N)));
      }else if(k==11.)c=vec3(.099,.058,.028)*(.388+f(uv(N)*3.).r);
      else if(k==13.)c=vec3(.079,.106,.019)*(.67+id);
      else if(k==21.)c=mix(vec3(.015,.035,.007),vec3(.16,.212,.036),id)*(.59+tag.w);
      else if(k==22.){
        vec2 q=id>1.?vec2(p.y,p.x+p.z):uv(N);
        c=timber(q,id,.47)*(id>1.?vec3(.29,.22,.19):vec3(.344,.281,.237));
        shade*=ao(p.y-.192,.097,.16);
      }else if(k==23.||k==24.){
        float rim=pow(1.-sat(dot(N,V)),3.);
        float softbox=pool((R.xy-vec2(-.36,.32))*2.8);
        float brush=f(uv(N)*vec2(3.,164.)).g;
        if(k==23.){
          c=vec3(.416,.306,.196)*id*(.84+.32*brush);
          gloss=vec3(.55,.452,.296)*(.73*softbox+.28*rim+.094);
        }else{
          c=vec3(.125,.129,.138)*id*(.81+.25*brush);
          gloss=vec3(.087,.092,.101)*(.66*softbox+.32*rim);
        }
      }else if(k==25.){
        vec2 q=p.xy;
        float weave=texture2D(yarn,q*6.4).g;
        float thread=sin(q.x*840.)*(1.-smoothstep(.001,.004,fwidth(q.x)));
        c=vec3(.235,.181,.123)*(.67+.61*weave+.17*thread);
        if(p.z<6.){
          c=(id>1.?vec3(.65,.58,.471):id<.5?vec3(.058,.069,.078):vec3(.282,.136,.064))*(.71+.47*weave);
        }else shade*=ao(.123-abs(p.y-.342),.027,.44);
      }
      else c=fabric(k,N,V,id);
      if(p.y<.038)shade*=contact();
      else{
        shade*=ao(p.y-.03,.086,.66);
        if(N.y>.57&&p.y<1.1){
          float y=4.*texture2D(depthMap,p.xz*.1,1.).g;
          float d=y-p.y;
          shade*=1.-.474*S((d-.013)*12.)*exp(-max(0.,d)*1.18);
        }
      }
      if(k==19.){
        shade*=.757+.134*max(0.,N.y);
        shade*=ao(rect(p.xz-vec2(3.15,4.982),vec2(.153,.12)),.022,.46);
        shade*=ao(rect(p.xz-vec2(4.252,4.765),vec2(.027,.094)),.012,.54);
      }
      if(k==5.&&p.z>7.17)shade*=ao(p.y-.036,.127,.36);
      if(k==8.||k==20.){
        if(id>1.)shade*=ao(p.y-.397,.067,.674);
        else{
          shade*=ao(p.y-.09,.124,.44);
          if(p.z>3.06)shade*=ao(p.z-3.066,.16,.539);
        }
      }
      float key=west*(.566-.522*N.x)+north*(.521-.449*N.z);
      vec3 light=vec3(.575,.409,.321)*(.928+.258*N.y-.198*N.x-.129*N.z);
      light+=vec3(.718,.77,.853)*(.169+key);
      if(k==18.)light+=vec3(.642,.552,.473)*(.633+.457*cos(tag.z*43.));
      float sun=beams(N);
      light+=vec3(1.,.79,.583)*sun*(k==19.?2.45:4.79);
      return (c*light+gloss)*shade;
    }
    vec3 outside(vec3 N,vec3 V,float k,float id){
      vec2 q=p.xz+dir*p.y;
      vec4 sunspot=f(q*.52);
      float dap=.112+.888*S((sunspot.b-.36)*4.72);
      vec4 grain=f(uv(N)*8.94);
      vec3 c;
      if(k==17.){
        vec2 uv=vec2((p.z+p.x)*.157,p.y*.169);
        float line=texture2D(boughs,uv).r;
        float haze=S((p.y-1.37)*.342);
        return mix(vec3(.273,.321,.101),vec3(2.63,2.382,1.89),haze*(.21+.79*line));
      }
      if(k==16.)c=vec3(.438,.342,.243)*(.818+.267*grain.g);
      else if(k==15.)c=vec3(.71,.619,.49)*(.33+.96*grain.r+.348*grain.a);
      else if(k==14.){
        vec2 u=vec2(p.x+.614*p.z,p.y-.24*p.x+.5*p.z);
        float vein=f(u*vec2(1.13,3.18)).b;
        float wash=f(u*16.9).r;
        float lichen=S((vein+.27*wash-.61)*14.);
        c=mix(vec3(.204,.183,.151),vec3(.312,.286,.247),lichen);
        c=rockSkin(p,N,id,vec3(.083,.078,.070),vec3(.335,.305,.260),.9);
        c=mix(c,vec3(.056,.083,.016),S((.409-p.y+.211*(vein-.66)+.342*(wash-.5))*6.));
      }else if(k==13.){
        // Cushions within cushions, read in the round so nothing stretches down the side of a mound.
        float mass=tmNoise(p.xz*2.7+p.y*2.1),cushion=tmNoise(p.xz*19.+p.y*15.),nap=tmNoise(p.xz*127.+p.y*83.);
        N=normalize(N+.46*vec3(tmNoise(p.xz*21.+p.y*9.)-.5,0.,tmNoise(p.zx*21.+p.y*9.+7.)-.5));
        c=mix(vec3(.026,.046,.009),vec3(.190,.222,.036),sat(.42*id+.78*mass-.12+.30*(cushion-.5)));
        c*=.52+.62*cushion+.44*(nap-.5);
      }
      else if(k==11.)c=barkSkin(p,tag.z,tag.w,N,.4,vec3(.052,.038,.027),vec3(.215,.158,.104));
      else{
        // A pale rib and side veins, a darker blade near the stalk.
        c=mix(vec3(.026,.051,.006),vec3(.287,.371,.041),id)*(.66+tag.w*.50);
        float near=1.-smoothstep(.25,.9,fwidth(tag.w)*9.);
        float veins=1.-smoothstep(.0,.16,abs(fract(tag.w*7.-abs(tag.z)*1.5)-.5));
        c*=1.+near*(.34*(1.-smoothstep(.0,.13,abs(tag.z)))+.10*veins);
      }
      float cosA=sat(dot(N,normalize(vec3(-dir.x,1.,-dir.y))));
      float lift=.264+.736*S(p.y*1.713);
      if(k==15.){
        float near=min(abs(p.x),abs(p.z));
        float d=min(length(p.xz-vec2(-1.83,5.12)),length(p.xz-vec2(2.12,-2.1)));
        lift=(.41+.563*S((d-.81)*1.63))*(.76+.24*S(near*2.1));
      }
      if(k==12.)cosA=.316+.661*cosA;
      if(k==14.||k==13.)cosA=.266+.516*cosA;
      c*=lift*(vec3(.71,.707,.693)+vec3(5.53,4.035,2.26)*cosA*dap);
      // Fresnel glint on clear glazing. No second sunset reflected here.
      float w=abs(p.x<0.?V.x:V.z);
      return c+vec3(.321,.319,.284)*(.057+.419*pow(1.-w,4.));
    }
    void main(){
      if(p.y>cut)discard;
      if(phase<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p),N=normalize(n);
      if(dot(V,N)<0.)N=-N;
      bool yard=p.x<0.||p.z<0.;
      vec3 c=yard?outside(N,V,tag.x,tag.y):inside(N,V,tag.x,tag.y);
      vec3 d=max(p,vec3(0.,-1.,0.))-vec3(origin.x,.05,origin.y);
      gl_FragColor=surveySurface(c,surveyFront(d,phase,origin.z));
    }
  `;
  // One height atlas, two projections. Red stores the highest occluder
  // on each oblique ray. Green measures contact beneath the actual pieces.
  function visibility(pieces,compact){
    const size=compact?384:768,data=new Uint8Array(size*size*4);
    for(const {p,i,a} of pieces){
      const X=new Float32Array(p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      for(let j=0;j<X.length;j++){
        const h=p[j*3+1];
        X[j]=size*(p[j*3]+h*1.934)/10;
        Y[j]=size*(p[j*3+2]+h*.643)/10;
        Z[j]=h*63.75;
      }
      host.SerraRaster(i,X,Y,Z,size,0,data);
      for(let j=0;j<X.length;j++){
        X[j]=size*p[j*3]/10;Y[j]=size*p[j*3+2]/10;
      }
      host.SerraRaster(i,X,Y,Z,size,1,data,j=>a[j*4]===9);
    }
    const atlas=new T.DataTexture(data,size,size);
    atlas.generateMipmaps=true;
    atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
    atlas.needsUpdate=true;return atlas;
  }
  host.SerraCinemaFinish=(uniforms,compact,sofa,tree)=>{
    uniforms.depthMap={value:visibility([sofa,tree],compact)};
    return new T.ShaderMaterial({name:'S2 | west light',uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  };
})(globalThis);
