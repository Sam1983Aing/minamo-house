// Draw the rooms of the east wing with a common palette, at plan scale.
// Geometry batches carry a material number and seed alongside their normal.
(function(host){
  'use strict';
  const T=host.THREE;
  const K={plaster:0,floor:1,ceiling:2,oak:3,smoke:4,brass:5,print:6,linen:7,
    cloth:8,rug:9,clay:10,branch:11,leaf:12,book:13,light:14,curtain:15,
    metal:16,leather:17,stone:18,woodY:19,seam:20,woodZ:21,strap:22,
    slate:23,paper:24,glass:25,ink:26,white:27,cedar:28};
  function shadeMap(groups,compact,rect,slope,fine=1){
    const n=compact?384:768*fine,data=new Uint8Array(n*n*4);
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
    const {name,rect,slope,origin,shade,finish,extra='',art,lights={},seen}=params;
    const uniforms={cut:RU.uCutY,phase:{value:0},second:{value:0},field:stock.field,
      yarn:stock.yarn,boughs:stock.boughs,plate:{value:art||stock.field.value},
      depthMap:{value:shadeMap(shade,compact,rect,slope,params.fine)},...lights};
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
      ${host.SerraCraft.skin}
      ${host.SerraCraft.lookout(seen)}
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
        float near=texture2D(depthMap,at,1.6).b*4.-pt.y;
        float o=1.-.38*roofOver(depthMap,at,1./room.zw,.020,pt.y,.022,14.,2.2);
        o*=1.-.277*roofOver(depthMap,at,1./room.zw,.085,pt.y,.026,9.7,.68);
        if(pt.y<.055)o*=1.-.644*S((near-.008)*9.);
        return o;
      }
      // A body does not shade itself in steps: look from a little way off its skin, and let the light go as it turns away.
      float sunny(vec3 pt){
        vec3 m=normalize(n)*(gl_FrontFacing?1.:-1.);
        float face=dot(m,normalize(vec3(-slope.x,1.,-slope.y)));
        pt+=m*(.010+.026*(1.-abs(face)));
        vec2 at=(pt.xz-room.xy+slope*pt.y)/room.zw;
        float shade=shadeOver(depthMap,at,pt.y+.032,16.);
        // The sun is a disc and it comes through a sheer, so a shadow loses its edge with the height it falls from. The
        // weave of a chair back threw rows of hard bright dots on the floor before this.
        float high=max(0.,max(textureLod(depthMap,at,1.5).r,textureLod(depthMap,at,3.).r)*4.-pt.y),wide=min(.055*high,.075);
        if(wide>.006){
          float soft=0.;
          for(int i=0;i<10;i++){
            float a=2.39996*float(i),r=sqrt((float(i)+.5)*.1)*wide;
            soft+=S((textureLod(depthMap,at+vec2(cos(a),sin(a))*r*vec2(1.+.5*abs(slope.x),1.+.5*abs(slope.y))/room.zw,.8).r*4.-pt.y-.032)*16.);
          }
          shade=mix(shade,soft*.1,smoothstep(.006,.022,wide));
        }
        return (1.-.946*shade)*(.054+.946*smoothstep(-.06,.20,face));
      }
      vec3 textile(vec2 uv,float k,float id,vec4 grit){
        vec3 ink=id<.0?vec3(.056,.045,.04):vec3(.563,.425,.301);
        if(k==9.)ink=vec3(.388,.257,.162);
        if(k==20.)ink*=.66;
        // A pile rug has no threads to show, its loops are grown on top. Clothes are woven far finer than upholstery.
        float yarns=k==9.?1.+.22*(tmNoise(uv*2.3)-.5)+.16*(tmNoise(uv*9.1+4.)-.5):woven(uv,k==7.?.0030:.0015,k==7.?.50:.42,fract(abs(id)*.37));
        float speckle=f(uv*vec2(2.73,1.81)).r-.5;
        return ink*yarns*(1.+.16*(grit.b-.5)+.10*speckle);
      }
      ${extra}
      void main(){
        if(p.y>cut)discard;
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        float k=floor(tag.x+.5),id=tag.y;
        N=worked(N,k,id);
        vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p),R=reflect(-V,N);
        vec3 absN=abs(N);
        vec2 uv=absN.y>.56?p.xz:absN.x>absN.z?p.zy:p.xy;
        vec3 q=p-vec3(room.x,0.,room.y);
        // How much of the room each skin gives back, how blurred, and in which colour.
        float coat=0.,rough=.4;vec3 tint=vec3(1.);
        vec4 grit=f(uv*1.043);
        float spec=0.,rim=pow(1.-sat(dot(N,V)),3.);
        vec3 c=(k==0.?vec3(${host.SerraSurvey.chalk}):vec3(.535,.416,.317))*(.875+.147*grit.b+.11*f(uv*4.77).g);
        if(k==1.){c=floorOak(uv);spec=.087;}
        if(k==3.||k==4.||k==19.||k==21.||k==28.){
          vec2 v=(k==19.&&absN.y<.56)||(k==21.&&absN.y>.56)?uv.yx:uv;
          c=timber(v,id,.895);
          if(k==4.)c*=vec3(.109,.161,.185);
          if(k==28.)c*=vec3(.489,.454,.34);
          spec=.018;coat=.034;rough=.46+.16*grit.g;
        }
        if(k==5.){c=vec3(.040,.023,.010);spec=.05;coat=.70;rough=.26+.05*tmNoise(vec2(uv.x*24.,uv.y*900.));tint=vec3(.80,.56,.31);}
        if(k==6.){
          // Brush edges stay crisp when we stand close: give back what the enlargement blurs away.
          vec3 ink=texture2D(plate,tag.zw).rgb,wash=texture2D(plate,tag.zw,2.6).rgb;
          c=pow(clamp(ink+.55*(ink-wash),0.,1.),vec3(2.2))*(.91+.18*grit.r);
        }
        if(k==7.||k==8.||k==9.||k==20.)c=textile(uv,k,id,grit);
        if(k==10.){
c=glaze(uv,N,id,grit.b,rough);spec=.03;coat=.040;
        }
        if(k==11.)c=vec3(.057,.029,.016);
        if(k==12.){
          // A thin leaf: a pale rib down each lobe, a little gloss, darker towards the stalk.
          float rib=1.-smoothstep(.03,.10+fwidth(tag.w)*1.2,abs(tag.w));
          c=mix(vec3(.040,.066,.014),vec3(.245,.270,.046),id)*(.66+.42*tag.z+.10*(tmNoise(tag.zw*vec2(9.,5.)+id*9.)-.5));
          c=mix(c,c*1.45+vec3(.012,.013,.003),.55*rib);coat=.034;rough=.42;
        }
        if(k==13.||k==27.)c=vec3(.786,.681,.559)*(.85+.243*grit.r);
        if(k==14.||k==24.)c=vec3(.995,.75,.464);
        if(k==16.||k==26.){c=vec3(.013,.011,.01);spec=k==16.?.05:.03;coat=k==16.?.055:.03;rough=.33+.07*tmNoise(uv*41.);}
        if(k==17.||k==22.){c=vec3(.025,.019,.016)*(.80+.30*f(uv*23.).g);spec=.03;coat=.038;rough=.42;}
        if(k==27.){coat=.035;rough=.3;}
        if(k==18.||k==23.){
          vec4 g=f(uv*.491);
          c=(k==18.?vec3(.484,.434,.364):vec3(.075,.069,.065))*(.43+.42*g.r+.343*grit.a+.326*f(uv*11.38).g);
          c*=1.+.156*edge(g.b+.145*grit.g-.417,.018,.025);spec=.03;coat=.030;rough=.44;
          // The crystals of a honed face, only where a pixel is fine enough to hold them.
          c*=1.+(1.-smoothstep(.0005,.0021,length(fwidth(uv))))*(.17*(tmNoise(uv*640.)-.5)-.20*smoothstep(.80,.92,tmNoise(uv*210.+9.)));
        }
        // Look from a little way off the skin, or a crease is taken for a roof over its own flank.
        float occ=contact(p+vec3(N.x,.25*max(N.y,0.),N.z)*.07);
        vec3 light=day*(.342+.14*sat(N.y));
        vec3 glow=vec3(0.);
        float scan=surveyFront(p-door.xyz,phase,door.w);
        ${finish}
        vec3 color=light*c*occ+glow;
        if(coat>0.){
          float fr=coat+(1.-coat)*pow(1.-sat(dot(N,V)),5.)*sq(1.-rough);
          color+=tint*fr*lookout(p,R,rough)*(.30+.70*occ);
        }
        color+=(coat>0.?.22:1.)*spec*(.055+.128*grit.g+.136*rim)*(.23+1.87*sat(dot(R,normalize(vec3(-.489,.472,-.781)))));
        gl_FragColor=surveySurface(color,scan);
      }
    `;
    return new T.ShaderMaterial({name,uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  }
  host.SerraInterior={make,K,ink,shadeMap};
})(globalThis);
