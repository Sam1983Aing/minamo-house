// Draw the rooms of the east wing with a common palette, at plan scale.
// Geometry batches carry a material number and seed alongside their normal.
(function(host){
  'use strict';
  const T=host.THREE;
  const K={plaster:0,floor:1,ceiling:2,oak:3,smoke:4,brass:5,print:6,linen:7,
    cloth:8,rug:9,clay:10,branch:11,leaf:12,book:13,light:14,curtain:15,
    metal:16,leather:17,stone:18,woodY:19,seam:20,woodZ:21,strap:22,
    slate:23,paper:24,glass:25,ink:26,white:27,cedar:28};
  function shadeMap(groups,compact,rect,slope){
    const n=compact?384:768,data=new Uint8Array(n*n*4);
    for(const {p,i,a} of groups){
      const X=new Float32Array(p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      for(let t=0;t<3;t++){
        for(let j=0;j<X.length;j++){
          const x=p[j*3]-rect[0],h=p[j*3+1],z=p[j*3+2]-rect[1];
          X[j]=n*(x+(t===0?h*slope[0]:0))/rect[2];
          Y[j]=n*(z+(t===0?h*slope[1]:0))/rect[3];
          Z[j]=h*63.75;
        }
        host.SerraRaster(i,X,Y,Z,n,t,data,j=>a[j*4]===9||t>0&&Z[j]>(t===1?108:18));
      }
    }
    const texture=new T.DataTexture(data,n,n);
    texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;texture.needsUpdate=true;
    return texture;
  }
  // Every piece in the atlas is painted on a common canvas. Distinct
  // brush pressure, washes and margins keep neighbouring works independent.
  function ink(seed,w,h,paint){
    const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d'),random=host.SerraEntry.random(seed);
    c.fillStyle='#dfd2b4';c.fillRect(0,0,w,h);
    paint(c,random,w,h);
    const t=new T.CanvasTexture(canvas);
    return t;
  }
  function make(RU,compact,stock,params){
    const {name,rect,slope,origin,shade,finish,extra='',art,lights={}}=params;
    const uniforms={cut:RU.uCutY,phase:{value:0},second:{value:0},field:stock.field,
      yarn:stock.yarn,boughs:stock.boughs,plate:{value:art||stock.field.value},
      depthMap:{value:shadeMap(shade,compact,rect,slope)},...lights};
    function vals(list){return list.map(v=>v.toFixed(5)).join(',')}
    const vertexShader=`
      attribute vec4 stock;
      varying vec4 tag;
      varying vec3 p,n;
      void main(){ p=position;n=normal;tag=stock; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `;
    const fragmentShader=`
      uniform float phase,second,cut;
      uniform sampler2D field,yarn,depthMap,plate,boughs;
      varying vec4 tag;
      varying vec3 p,n;
      const vec4 room=vec4(${vals(rect)});
      const vec2 slope=vec2(${vals(slope)});
      const vec3 lamp=vec3(1.,.622,.283);
      const vec3 day=vec3(1.,.924,.83);
      const vec4 door=vec4(${vals(origin)});
      vec4 f(vec2 xy){return texture2D(field,xy);}
      float sat(float x){return clamp(x,0.,1.);}
      float S(float x){return smoothstep(0.,1.,x);}
      float sq(float x){return x*x;}
      float edge(float x,float w,float d){return 1.-S((abs(x)-w)/max(.00001,d)+.5);}
      float ao(float x,float reach,float power){return 1.-power*exp(-max(x,0.)/reach);}
      float boxD(vec2 v,vec2 h){vec2 u=abs(v)-h;return length(max(u,0.))+min(0.,max(u.x,u.y));}
      float spot(vec3 d){return exp(-dot(d,d));}
      ${host.SerraSurvey.field}
      ${host.SerraTimber}
      vec3 paper(vec2 uv){
        vec4 cloud=f(uv*.84);
        vec2 v=uv+.006*(cloud.rg-.5);
        vec4 a=f(v*vec2(1.52,10.91)),b=f(v*vec2(7.12,1.92));
        float thread=.28*(b.g+a.b-.98)+.084*sin(v.y*775.)*(1.-S(113.*fwidth(v.y)));
        float thin=.57+.31*cloud.b-.19*a.r-.23*thread;
        return vec3(thin,thread,cloud.a);
      }
      // Wall and furniture fibres are in metres. Anti-alias the floor
      // joints separately from the sawn grain running along the boards.
      vec3 floorOak(vec2 uv){
        vec2 v=uv*vec2(.408,4.5);v.x+=.353*floor(v.y);
        vec2 seam=.5-abs(fract(v)-.5),fw=fwidth(v);
        vec2 cutline=smoothstep(vec2(0.),fw+vec2(.0007,.005),seam);
        float seed=fract(dot(floor(v),vec2(.251,.471)));
        vec3 oak=timber(uv,seed*15.,.68);
        return oak*vec3(.784,.862,.961)*(.838+.127*seed+.156*cutline.x*cutline.y);
      }
      float contact(vec3 pt){
        vec2 at=(pt.xz-room.xy)/room.zw;
        float above=texture2D(depthMap,at,.81).g*4.-pt.y;
        float wide=texture2D(depthMap,at,2.58).g*4.-pt.y;
        float near=texture2D(depthMap,at,1.6).b*4.-pt.y;
        float o=1.-.38*S((above-.022)*14.)*exp(-above*2.2);
        o*=1.-.277*S((wide-.026)*9.7)*exp(-max(0.,wide)*.68);
        if(pt.y<.055)o*=1.-.644*S((near-.008)*9.);
        return o;
      }
      float sunny(vec3 pt){
        vec2 at=(pt.xz-room.xy+slope*pt.y)/room.zw;
        float top=texture2D(depthMap,at,.241).r*4.;
        return 1.-.946*S((top-pt.y-.032)*16.);
      }
      vec3 textile(vec2 uv,float k,float id,vec4 grit){
        vec3 ink=id<.0?vec3(.056,.045,.04):vec3(.563,.425,.301);
        if(k==9.)ink=vec3(.388,.257,.162);
        if(k==20.)ink*=.66;
        vec4 thread=texture2D(yarn,uv/(k==9.?.16:.056));
        float yarns=.77*(thread.g-.5)+(thread.r-.59)*.66;
        float speckle=f(uv*vec2(8.73,3.81)).r-.5;
        return ink*(1.+yarns+.323*(grit.b-.5)+.263*speckle);
      }
      ${extra}
      void main(){
        if(p.y>cut)discard;
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p),R=reflect(-V,N);
        vec3 absN=abs(N);
        vec2 uv=absN.y>.56?p.xz:absN.x>absN.z?p.zy:p.xy;
        vec3 q=p-vec3(room.x,0.,room.y);
        float k=floor(tag.x+.5),id=tag.y;
        vec4 grit=f(uv*1.043);
        float spec=0.,rim=pow(1.-sat(dot(N,V)),3.);
        vec3 c=(k==0.?vec3(${host.SerraSurvey.chalk}):vec3(.535,.416,.317))*(.875+.147*grit.b+.11*f(uv*4.77).g);
        if(k==1.){c=floorOak(uv);spec=.087;}
        if(k==3.||k==4.||k==19.||k==21.||k==28.){
          vec2 v=(k==19.&&absN.y<.56)||(k==21.&&absN.y>.56)?uv.yx:uv;
          c=timber(v,id,.895);
          if(k==4.)c*=vec3(.109,.161,.185);
          if(k==28.)c*=vec3(.489,.454,.34);
          spec=.049;
        }
        if(k==5.){c=vec3(.254,.142,.059)*(.78+.36*grit.g);spec=.55;}
        if(k==6.)c=pow(texture2D(plate,tag.zw).rgb,vec3(2.2))*(.91+.18*grit.r);
        if(k==7.||k==8.||k==9.||k==20.)c=textile(uv,k,id,grit);
        if(k==10.){c=vec3(.043,.031,.026)*(.44+.36*grit.b+.77*f(uv*7.25).r);spec=.16;}
        if(k==11.)c=vec3(.057,.029,.016);
        if(k==12.)c=mix(vec3(.046,.071,.014),vec3(.332,.348,.057),id)*(.688+.42*tag.z);
        if(k==13.||k==27.)c=vec3(.786,.681,.559)*(.85+.243*grit.r);
        if(k==14.||k==24.)c=vec3(.995,.75,.464);
        if(k==16.||k==26.){c=vec3(.013,.011,.01);spec=k==16.?.263:.058;}
        if(k==17.||k==22.){c=vec3(.025,.019,.016)*(.624+.74*f(uv*23.).g);spec=.102;}
        if(k==18.||k==23.){
          vec4 g=f(uv*.491);
          c=(k==18.?vec3(.484,.434,.364):vec3(.075,.069,.065))*(.43+.42*g.r+.343*grit.a+.326*f(uv*11.38).g);
          c*=1.+.156*edge(g.b+.145*grit.g-.417,.018,.025);spec=.08;
        }
        float occ=contact(p);
        vec3 light=day*(.342+.14*sat(N.y));
        vec3 glow=vec3(0.);
        float scan=surveyFront(p-door.xyz,phase,door.w);
        ${finish}
        vec3 color=light*c*occ+glow;
        color+=spec*(.055+.128*grit.g+.136*rim)*(.23+1.87*sat(dot(R,normalize(vec3(-.489,.472,-.781)))));
        gl_FragColor=surveySurface(color,scan);
      }
    `;
    return new T.ShaderMaterial({name,uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  }
  host.SerraInterior={make,K,ink,shadeMap};
})(globalThis);
