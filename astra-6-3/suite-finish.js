// M3. The screen is drawn stroke by stroke in memory. It never fetches
// a bitmap. Colour is evaluated in linear space before the house grade.
(function(host){
  'use strict';
  const T=host.THREE;
  // The three portrait scrolls retain their original paper texture and coordinates.
  function scrolls(compact){
    const w=compact?1280:2560,h=w;
    const paper=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    paper.width=w;paper.height=h;
    const c=paper.getContext('2d'),R=host.SerraEntry.random(13365);
    c.scale(w/1500,h/1500);c.fillStyle='#e7d4b4';c.fillRect(0,0,1500,1500);
    for(let i=0;i<19000;i++){
      c.fillStyle=R()<.5?'#80593c':'#fffae9';c.globalAlpha=.013+.052*R();
      c.fillRect(1500*R(),1500*R(),1+11*R(),.9+R()*2);
    }
    c.strokeStyle='#332823';c.lineCap='round';c.fillStyle='#292521';
    function brush(x,y,X,Y,w,a){
      c.globalAlpha=a;c.lineWidth=w;c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+(X-x)*.58,y+(Y-y)*(.26+.6*R()),X,Y);c.stroke();
    }
    function pine(x,y,size,dir){
      let xx=x,yy=y;
      for(let j=0;j<9;j++){
        const k=j/9,X=xx+dir*(.03+.12*R())*size,Y=yy-size*(.028+.094*R());
        brush(xx,yy,X,Y,size*(.033-.003*j),.861);
        const side=j%2?1:-1;
        const t=X+side*size*(.16+.3*R())*(1-.66*k),u=Y-size*.1;
        brush(X,Y,t,u,.009*size,.91);
        for(let m=0;m<67;m++){
          let a=t+(R()-.5)*size*.27,b=u+(R()-.5)*size*.098;
          brush(a,b,a+(R()-.5)*size*.073,b-R()*size*.089,.0032*size+.61,.31+.53*R());
        }
        xx=X;yy=Y;
      }
    }
    for(let j=0;j<3;j++){
      c.save();c.translate(j*500,0);c.beginPath();c.rect(0,0,500,850);c.clip();
      for(let b=0;b<5;b++){
        let noise=0,peak=100+300*R();
        for(let x=-2;x<504;x+=1.35){
          noise=noise*.938+(R()-.5)*12;
          const y=226+b*105+noise+32*Math.sin(x*.028+b)+48*Math.cos(x*.012-j)
            -Math.exp(-(((x-peak)/98)**2))*(j===1?54:129);
          const fall=c.createLinearGradient(0,y,0,y+153);
          fall.addColorStop(0,'#48382a');fall.addColorStop(1,'rgba(130,106,74,0)');
          c.fillStyle=fall;c.globalAlpha=.092+b*.076;c.fillRect(x,y,2,156);
          brush(x,y,x-28*R(),y+R()*85,.5+1.2*R(),.051+.061*b);
          if(R()<.115)brush(x,y,x+3,y-8*R(),3,.091+.095*b);
        }
      }
      if(j!==1)pine(j?427:13,734,314,j?-1:1);
      else{pine(84,761,142,1);pine(375,697,112,-1)}
      c.globalAlpha=.78;c.fillStyle='#993824';c.fillRect(439,771,21,27);
      c.fillStyle='#ead8b9';for(let n=0;n<15;n++)c.fillRect(441+15*R(),773+20*R(),3,4);
      c.restore();
    }
    const tex=new T.CanvasTexture(paper);tex.anisotropy=4;return tex;
  }
  // Three projections share one small depth atlas. Map direct light
  // through the side window and indirect contact onto the rug and walls.
  function lightMap(list,compact){
    const n=compact?384:768,bytes=new Uint8Array(4*n*n);
    for(const {p,i,a} of list){
      const X=new Float32Array(p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      for(let t=0;t<3;t++){
        for(let j=0;j<X.length;j++){
          const x=p[j*3]-41,y=p[j*3+1],z=p[j*3+2]-32;
          X[j]=n*(x+(t===0?1.86*y:0))/10;
          Y[j]=n*(t===2?y/3.6:(z+(t===0?.734*y:0))/10);
          Z[j]=t===2?z*259:y*63.75;
        }
        host.SerraRaster(i,X,Y,Z,n,t,bytes,j=>a[4*j]===9||(t===2&&p[3*j+2]>33.16));
      }
    }
    const m=new T.DataTexture(bytes,n,n);
    m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true;
    return m;
  }
  const vertexShader=`
    attribute vec4 stock;
    varying vec4 tag;
    varying vec3 p,n;
    void main(){
      p=position;n=normal;tag=stock;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `;
  const fragmentShader=`
    uniform float cut,phase;
    uniform sampler2D silk,shade,field,yarn,boughs;
    varying vec4 tag;
    varying vec3 p,n;
    vec4 f(vec2 q){return texture2D(field,q);}
    float S(float x){return smoothstep(0.,1.,x);}
    float sat(float x){return clamp(x,0.,1.);}
    float sq(float x){return x*x;}
    float edge(float x,float w,float d){return 1.-S((abs(x)-w)/d+.5);}
    float ao(float gap,float dist,float a){return 1.-a*exp(-max(gap,0.)/dist);}
    float boxD(vec2 uv,vec2 h){vec2 q=abs(uv)-h;return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);}
    const vec3 gold=vec3(1.,.624,.283);
    const vec3 sky=vec3(1.,.928,.82);
    const float cx=47.215;
    ${host.SerraSurvey.field}
    ${host.SerraTimber}
    ${host.SerraSurvey.travertine}
    ${host.SerraSurvey.limeFinish}
    const float axis=${host.SerraSuitePlan.writingAxis};
    const float deskX=${host.SerraSuitePlan.console[0]};
    vec2 axisUV(vec3 a){
      return a.y>.56?p.xz:a.z>a.x?p.xy:p.zy;
    }
    float heat(vec3 q){
      return exp(-1.9*length(q*vec3(1.,1.179,1.12)));
    }
    vec3 lampVector(){
      return vec3(abs(p.x-cx)-2.3,p.y-.986,p.z-32.717);
    }
    vec3 textile(vec3 N,vec3 V,vec2 uv,float k,float id){
      bool rug=k==9.,down=k==17.||k==18.;
      bool pillow=k==8.||k==20.;
      vec2 q=down&&id<.5?tag.zw:uv;
      vec3 c=vec3(.43,.333,.271);
      if(rug)c=vec3(.392,.292,.224);
      else if(pillow){
        if(id<0.)c=vec3(.579,.475,.383);
        else if(id>2.)c=vec3(.137,.081,.057);
        else if(id>1.)c=vec3(.171,.078,.039);
        else c=id>.8?vec3(.373,.267,.174):vec3(.331,.255,.197);
      }else if(k==18.)c=vec3(.178,.076,.042);
      else if(k==7.&&id>.14)c=id>.95?vec3(.176,.134,.091):vec3(.618,.39,.211);
      vec4 weave=texture2D(yarn,q/(rug?.176:k==18.?.078:.041));
      vec4 soft=f(q*vec2(.657,1.163));
      float rough=f(q*vec2(5.44,2.71)).r-.5;
      float grain=1.+(weave.r-.604)*(rug?.81:.44)+(weave.g-.5)*.261;
      grain+=(soft.b-.5)*.24+rough*(rug?.299:.125);
      if(rug){
        vec2 v=q+(soft.gb-.5)*.005;
        float fiber=f(v*vec2(7.74,.41)).a-.5;
        float border=boxD(q-vec2(cx,34.557),vec2(2.937,1.879));
        grain+=.54*fiber+.092*cos(v.x*450.)*(1.-S(fwidth(v.x)*120.));
        grain+=.075*(f(v*vec2(2.08,21.46)).r-.5)-.16*edge(border,.003,.006);
      }else if(down){
        vec2 v=q+(soft.rg-.5)*.008;
        float f1=sin(v.y*87.+2.8*soft.b+v.x*5.);
        grain+=.041*f1*(1.-S(fwidth(v.y)*37.))+.042*rough;
        if(k==18.){
          float hem=abs(v.y-1.64);
          grain+=.119*edge(hem-.413,.003,.005)-.119*edge(hem-.403,.003,.007);
        }
      }
      float rim=pow(1.-sat(dot(N,V)),3.);
      if(k==20.)grain*=.72;
      return c*(grain+.148*rim);
    }
    vec3 washi(){
      vec2 u=tag.zw;
      vec3 image=texture2D(silk,u).rgb;
      float tooth=.871+.146*f(u*11.58).r+.113*texture2D(yarn,u*46.).g;
      return pow(max(image,vec3(.002)),vec3(2.18))*tooth;
    }
    float daylight(vec3 q){
      // The window is 8 metres long. The sun rakes across the western
      // quarter of the rug, filtered through the trees and the sheer.
      vec2 q0=vec2(q.z-.3946*q.x,p.y+.53763*q.x);
      float aperture=edge(q0.x-4.5,3.941,.16)*edge(q0.y-1.63,1.51,.13);
      float blade=edge(fract((q0.x-.5)*.5)-.5,.452,.071);
      float leaf=texture2D(boughs,vec2(.254*q0.x,.387+.132*q0.y),.6).r;
      float spots=S((f(q0*.523).b+.33*f(q0*1.613).g-.603)*5.5);
      float transmission=.118+.882*leaf*(.374+.626*spots);
      vec2 uv=(q.xz+vec2(1.86,.734)*p.y)*.1;
      float z=texture2D(shade,uv,.51).r*4.;
      float sun=1.-.965*S((z-p.y-.046)*13.);
      return aperture*blade*transmission*sun;
    }
    vec3 stone(vec3 V){
      vec2 u=p.xz*vec2(.728,.93),s=fract(u),fw=max(fwidth(u),vec2(.001));
      vec2 gap=vec2(.5)-abs(s-.5);
      float seam=max(1.-S(gap.x/(.0017+fw.x)),1.-S(gap.y/(.0017+fw.y)));
      float key=fract(dot(floor(u),vec2(.3413,.783)));
      vec4 a=f(p.xz*.441+key),b=f(p.xz*2.17+key);
      vec3 c=vec3(.154,.119,.092)*(.419+.39*a.r+.41*b.g+.251*key-.25*seam);
      c+=.041*sky*edge(a.b+.06*b.a-.362,.008,.012);
      float west=exp(-.69*(p.x-41.));
      float streak=edge(fract(p.z*.577+.13*p.x+.024*b.y)-.5,.29,.193);
      c+=sky*(.126+streak*.304)*west*(.38+.69*a.r);
      c+=.082*gold*exp(-sq(2.*(abs(p.x-cx)-2.12)))*sat(1.-V.y);
      return c;
    }
    void main(){
      if(p.y>cut)discard;
      if(phase<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      vec3 q=p-vec3(41.,0.,32.);
      vec3 d=lampVector();
      float k=floor(tag.x+.5),id=tag.y;
      vec2 uv=axisUV(abs(N));
      vec4 noise=f(uv*1.713);
      vec3 c=vec3(.54,.416,.296);
      float style=0.;
      if(k==0.||k==2.){
        c=(k==0.?vec3(${host.SerraSurvey.pearlSand}):vec3(.726,.562,.432))*(.94+.074*noise.a+.088*f(uv*5.93).g);
        if(k==0.)c*=limeFinish(uv,1.-sat(dot(N,V)));
      }else if(k==1.)c=stone(V);
      else if(k==3.||k==4.||k==19.){
        vec2 g=k==19.?uv.yx:uv;
        bool grainZ=k==3.&&q.x>9.1&&q.z>2.6;
        if(grainZ&&N.y>.56)g=g.yx;
        bool end=k==19.?abs(N.y)>.74:grainZ?abs(N.z)>.74:abs(N.x)>.74;
        c=timber(g*vec2(.863,1.13),id, .744);
        if(end)c*=.85+.2*noise.y;
        if(k==19.&&id>100.){
          c*=vec3(.347,.297,.252)*(.63+.39*sat(N.z));
          c*=1.-.44*exp(-max(.0,boxD(vec2(mod(p.x-cx+.622,1.244)-.622,p.y-2.321),vec2(.534,.826)))*17.)*step(abs(p.x-cx),1.832);
        }
        if(k==4.)c*=vec3(.133,.159,.169)*(.772+.387*noise.g);
        style=k==4.?.025:.048;
      }else if(k==5.){c=vec3(.369,.192,.056);style=.31;}
      else if(k==6.)c=washi();
      else if(k==7.||k==8.||k==9.||k==17.||k==18.||k==20.)c=textile(N,V,uv,k,id);
      else if(k==10.){
        c=id>2.&&id<10.?vec3(.023,.021,.018):vec3(.118,.067,.037);
        c*=.514+.215*noise.b+.721*f(uv*12.).g;
        c+=gold*.13*edge(tag.w-.525,.016,.032)*(.4+.53*noise.a);
        if(id==293.){
          float ring=(1.-smoothstep(.0015,.005,fwidth(p.y)))*sin(1321.*p.y+.5*noise.g);
          vec4 slip=f(uv*vec2(4.11,8.86));
          float iron=smoothstep(.44,.79,slip.g+.29*noise.b);
          float body=1.-smoothstep(1.031,1.074,p.y);
          c*=vec3(1.12,.911,.857)*(.82+.16*noise.r+.059*ring+.13*iron);
          c+=vec3(.012,.008,.004)*smoothstep(.42,.86,slip.r)*body;
          style=.048+.048*iron+.041*body;
        }
        if(id!=293.)style=.123;
      }else if(k==11.)c=vec3(.067,.031,.014);
      else if(k==12.){
        if(id>10.){
          float vein=edge(tag.w,.034,max(.054,fwidth(tag.w)));
          c=mix(vec3(.107,.008,.002),vec3(.473,.069,.018),id-10.)*(.735+.452*tag.z);
          c+=vec3(.069,.024,.008)*vein*(1.-S(fwidth(tag.w)));
        }else c=mix(vec3(.086,.009,.004),vec3(.442,.067,.017),id)*(.735+.452*tag.z);
      }
      else if(k==13.){
        c=vec3(.743,.634,.514)*(.82+.173*noise.r);
        if(id>90.){
          float deckle=4141.*p.y+noise.g*.81;
          c*=.965+.107*sin(deckle)*(1.-smoothstep(.69,2.94,fwidth(deckle)))+.068*noise.b;
        }
      }
      else if(k==16.){c=vec3(.018,.015,.012);style=.035;}
      else if(k==21.){
        vec3 arch=p-vec3(deskX,0.,axis);
        float sheen;
        vec2 bed=vec2(arch.x+.77*abs(arch.z),arch.y+.237*arch.x-.156*abs(arch.z));
        vec3 upright=abs(N);
        vec2 plane=upright.y>.61?arch.xz:upright.z>.67?arch.xy:arch.zy;
        float edgePolish=smoothstep(.025,.21,1.-max(upright.x,max(upright.y,upright.z)));
        c=travertine(bed,plane,sheen)*(1.+.068*edgePolish);style=(.051+.027*edgePolish)*sheen;
      }
      else if(k==22.){
        vec2 fibers=id==3.?vec2(p.y,p.z+p.x):N.y>.55?uv.yx:uv;
        if(id<3.){
          // Fold the sawn grain over the front arris of the writing top.
          vec3 wood=p-vec3(deskX,.783,axis);
          fibers=vec2(wood.z,wood.x+.57*wood.y);
          vec4 rays=f(fibers*vec2(.53,8.61));
          float trace=fibers.y+.0035*sin(5.*fibers.x+1.12*rays.r);
          float turn=length(vec2(.116*(fibers.x-.362),trace+.051));
          float grain=sin(150.*turn+1.37*rays.g);
          float cell=trace*794.+1.61*grain;
          float ring=sin(cell)*(1.-smoothstep(1.,3.,fwidth(cell)));
          c=timber(fibers,id,.59)*vec3(.307,.27,.21)*(.901+.175*rays.r+.082*grain+.057*ring);
          style=.049+.041*rays.g;
        }else{
          c=timber(fibers,id,.753)*vec3(.169,.134,.113);
          style=.055;
        }
      }else if(k==23.){
        bool cushion=id==1.;
        vec2 hide=vec2(tag.z*(cushion?1.67:1.35),tag.w*(cushion?.04:.105));
        float grain=f(hide*vec2(54.,72.)).g;
        float mottling=f(hide*vec2(2.,6.)).r;
        c=vec3(.209,.073,.033)*(.761+.258*mottling+.222*grain);
        float border=cushion?tag.w:abs(tag.w);
        float fw=max(.0035,fwidth(border));
        float rim=cushion?.51:.865;
        float crease=edge(border-rim,.041,fw*1.4);
        float pitch=tag.z*(cushion?214.:172.);
        float width=cushion?.014:.007;
        float stitch=edge(border-(cushion?.322:.776),width,fw)*
            edge(fract(pitch)-.5,.236,max(.068,fwidth(pitch)));
        c*=1.-.26*crease;
        c+=vec3(.215,.125,.061)*stitch*(1.-smoothstep(.23,.57,fwidth(pitch)));
        if(id==3.)c=vec3(.135,.041,.017)*(.84+.26*noise.r);
        c+=vec3(.065,.024,.011)*sq(1.-sat(dot(N,V)));
        style=.028+.064*grain;
      }else if(k==24.){
        vec2 t=p.zy-vec2(axis,1.858);
        float bank=t.y+.088*sin(t.x*7.5+1.2*sin(6.*t.y))+.022*sin(t.x*17.-8.*t.y)+.008*cos(t.y*18.+t.x*13.);
        float wave=54.*bank+2.*cos(11.*t.x+2.*t.y)-.6*sin(23.*t.y);
        float r=2.51*wave+.35*noise.g;
        float cutLine=(1.-smoothstep(.48,2.65,fwidth(r)))*(.47*sin(r)+.53*cos(1.41*r+t.x));
        float chisel=cos(6.2*wave+noise.g)*(1.-smoothstep(.72,2.73,fwidth(6.2*wave)));
        float exposure=.96+.054*f(uv*18.).g+.084*(noise.a-.5);
        if(id!=0.)exposure+=.061*cutLine+.037*chisel+.033*sin(wave)-.025*cos(1.7*wave+1.16*t.x);
        c=vec3(.836,.682,.514)*exposure;
        style=.017;
      }else if(k==25.){c=vec3(.012,.009,.008);style=.057;}
      if(k==7.&&id>90.){
        c*=id==91.?vec3(.82,.929,1.07):vec3(2.44,2.165,1.954);
        float binding=p.y-(id==91.?.802:.84);
        float groove=edge(abs(binding)-.011,.0009,.0012+fwidth(binding));
        c*=1.-.26*groove*sat(-N.x);
      }
      float occ=ao(max(p.y,.0),.084,.426);
      float back=max(p.z-32.242,0.);
      float side=50.837-p.x;
      if(k==0.||k==2.){
        occ=ao(k==2.?min(abs(back),abs(side)):min(abs(3.574-p.y),p.z<32.255?side:back),.246,.256);
        float silhouette=boxD(p.xy-vec2(cx,2.091),vec2(3.107,.619));
        if(p.z<32.255&&p.y<3.51){
          occ*=ao(silhouette,.083,.34)*ao(silhouette,.026,.328);
          occ*=ao(p.y-1.283,.091,.53);
        }
        if(k==0.&&side<.01){
          vec2 t=vec2(abs(p.z-axis),p.y);
          occ*=ao(boxD(t-vec2(0.,.735),vec2(1.36,.046)),.147,.38);
          occ*=ao(boxD(t-vec2(1.318,.342),vec2(.121,.336)),.111,.412);
          occ*=ao(boxD(t-vec2(.568,1.858),vec2(.516,.516)),.059,.524);
        }
      }else if(k==1.||k==9.)occ=ao(min(back,abs(side)),.13,.45);
      if(p.y<1.239&&k!=17.&&k!=18.&&k!=8.&&!(k==0.&&side<.01&&p.z>34.42)){
        vec2 a=q.xz*.1;
        float above=texture2D(shade,a,1.8).g*4.-p.y;
        float nearGap=texture2D(shade,a,.46).g*4.-p.y;
        occ*=1.-.22*S((max(above,nearGap)-.028)*10.)*exp(-max(above,0.)*1.97);
        if(p.y<.075&&k!=21.&&k!=22.){
          float rim=boxD(p.xz-vec2(cx,33.904),vec2(1.87,1.446));
          float chaise=boxD(p.xz-vec2(46.125,39.968),vec2(1.682,.483));
          float chair=boxD(p.xz-vec2(${host.SerraSuitePlan.chair.slice(0,2)}),vec2(.248,.253));
          vec2 feet=abs(p.xz-vec2(${host.SerraSuitePlan.chair.slice(0,2)}))-vec2(.229,.228);
          occ*=ao(length(feet)-.013,.036,.813);
          occ*=ao(boxD(vec2(p.x-deskX,abs(p.z-axis)-1.326),vec2(.27,.132)),.062,.772);
          float shelf=boxD(vec2(abs(p.x-cx)-2.687,p.z-32.773),vec2(.78,.334));
          occ*=ao(rim,.29,.684)*ao(chaise,.183,.66)*ao(chair,.186,.39)*ao(shelf,.285,.5);
          if(k==1.)occ*=ao(boxD(p.xz-vec2(cx,34.557),vec2(2.981,1.933)),.017,.6);
        }
      }
      if(k==8.&&id>2.){
          vec2 at=vec2(q.x*.1,p.y/3.6);
          vec2 reach=vec2(.0053,.0148);
          float a=texture2D(shade,at+reach,2.9).b+texture2D(shade,at-reach,2.9).b;
          reach.x*=-1.;
          a+=texture2D(shade,at+reach,2.9).b+texture2D(shade,at-reach,2.9).b;
          occ*=1.-.436*S((a*.25-.449)*2.16);
      }
      if(k==21.)occ=ao(p.y,.049,.56)*ao(max(1.23-abs(p.z-axis),.71-p.y),.025,.17);
      if(k==22.&&id<3.)occ=ao(p.y-.683,.036,.23);
      if(k==25.)occ=ao(p.y-.783,.016,.52);
      if(k==23.)occ=ao(p.y-.398,.02,.28);
      if(k==10.&&id==293.)occ*=ao(p.y-.784,.033,.61)*ao(abs(p.y-1.085),.006,.32);
      if(k==21.||(k==22.&&id<3.)){
        float seat=abs(p.z-axis);
        if(k==21.)occ*=ao(max(seat-1.24,.705-p.y),.023,.31);
        else occ*=ao(1.244-seat,.013,.396);
        occ*=ao(50.84-p.x,.057,.43);
      }
      if(k==3.&&abs(p.y-.232)<.003)
        occ*=ao(boxD(p.xz-vec2(cx,33.802),vec2(1.613,1.431)),.109,.67);
      float west=sat(-N.x*.82+.44*N.z+.487*N.y);
      float open=exp(-.241*q.x);
      vec3 light=vec3(.267,.25,.244)+sky*(.218+.443*open)*west;
      light+=sky*(.097+.183*sat(N.y));
      light*=.82+.18*S(p.y*2.7);
      float lamp=heat(d*vec3(1.49,1.36,1.24));
      light+=gold*(1.34*lamp+.103*heat(vec3(p.x-cx,p.y-1.,p.z-32.7)*.48));
      if(k==0.||k==2.)light+=gold*(.24*exp(-back*3.4)*exp(-abs(3.574-p.y)*4.6));
      float direct=daylight(q);
      light+=sky*direct*sat(dot(N,normalize(vec3(-1.86,1.,-.734))))*(6.37-3.51*smoothstep(38.7,39.48,p.z));
      // The task light falls on the desk and casts a warm pool on the plaster.
      if(p.x>49.81&&abs(p.z-axis)<1.78){
        vec3 shade=p-vec3(deskX-.009,1.292,axis+.897);
        if(k==22.&&p.y>.77){
          occ*=ao(length(p.xz-vec2(deskX,axis-1.03))-.084,.047,.68);
          occ*=ao(length(p.xz-vec2(deskX-.009,axis+1.034))-.129,.032,.75);
          occ*=ao(boxD(p.xz-vec2(deskX,axis-.621),vec2(.095,.146)),.028,.49);
        }
        if(k==24.)light+=sky*(.033+.48*sat(.77*N.z+.91*N.y));
        if(k==0.){
          // Grazing shadows on the plaster from the raised reliefs and
          // the objects closest to the wall. Falloff follows the stand-off.
          vec2 mount=vec2(abs(p.z-axis)-.568,p.y-1.858);
          occ*=ao(boxD(mount+vec2(.004,.009),vec2(.509)),.02,.42);
          vec2 vase=p.zy-vec2(axis-1.027,.954);
          occ*=ao(length(vase*vec2(1.,.84))-.085,.126,.185);
          occ*=ao(boxD(p.zy-vec2(axis,.74),vec2(1.243,.035)),.029,.398);
        }
        if(k!=25.&&k!=14.)light+=gold*exp(-5.6*dot(shade.xz,shade.xz)-2.65*abs(shade.y))*(1.05+2.75*sat(N.y))*S(.73-shade.y*4.);
      }
      vec3 result=c*light*occ;
      if(k==25.){
        vec3 refl=reflect(-V,N);
        float card=smoothstep(.53,.84,refl.z)*smoothstep(-.46,.09,refl.y)*(1.-smoothstep(.68,.92,refl.y));
        float rib=edge(refl.x+.196,.046,.069+.072*noise.g);
        float feather=sq(1.-sat(dot(N,V)));
        result+=sky*vec3(.093,.089,.082)*card*(1.-.68*rib)*(.77+.41*noise.g);
        result+=vec3(.092,.068,.049)*feather*(.43+.39*noise.r);
        if(p.y<.814){
          vec2 knob=vec2(deskX-.009,axis+.967);
          vec2 collar=vec2(deskX-.009,axis+1.122);
          result*=ao(length(p.xz-knob)-.018,.004,.73)*ao(length(p.xz-collar)-.021,.006,.64);
        }
      }
      if(k==5.&&id>=85.){
        vec3 R=reflect(-V,N);
        float grain=f(p.zy*vec2(9.,92.)).r;
        float fluting=1.;
        if(id==86.){
          float pitch=tag.z*6.2831853*38.;
          fluting+=.155*sin(pitch)*(1.-smoothstep(.71,3.,fwidth(pitch)))*sat(1.-N.y);
        }
        result=(result*vec3(.77,.74,.67)+vec3(.123,.072,.025)*
                smoothstep(-.4,.94,R.z)*(.6+.81*grain))*fluting;
      }
      if(style>.0){
        vec3 R=reflect(-V,N);
        float glint=pow(sat(dot(R,normalize(vec3(-1.,.47,.12)))),7.);
        result+=style*(.12+.53*noise.g+.447*noise.r)*(.22*gold*lamp+sky*(glint+.216*sq(1.-sat(dot(V,N)))));
      }
      
      if(k==6.)result=c*(.661+.143*noise.b+.092*N.z+.078*p.y);
      if(k==19.&&id>100.)result+=gold*(.625+.12*noise.r)*exp(-4.64*abs(p.y-3.55))*(.42+.58*sat(N.z));
      if(k==14.)result=id>1.5?vec3(1.92,1.265,.665):id>.5?gold*.886:vec3(1.76,1.131,.593)*(.705+.321*exp(-19.*dot(d.xy,d.xy)))*(.883+.14*noise.b);
      if(k==14.&&id==2.){
        float lens=length(p.xz-vec2(deskX-.009,axis+.896));
        result*=1.-.39*smoothstep(.105,.151,lens);
      }
      if(k==14.&&id<.5)result*=.96+.083*texture2D(yarn,uv*11.).r;
      if(k==8.&&id>2.)result+=gold*.128*exp(-5.1*length(vec2(d.x,d.y)));
      if(k==0.||k==2.)result*=1.-.182*S((q.x-5.)*.176);
      if(k==17.||k==18.)result*=.926+.094*noise.b;
      if(k==15.){
        vec3 thread=texture2D(yarn,tag.zw*11.16).rgb;
        float lit=.527+.637*sat(abs(N.x)+.79*N.z)+.56*sat(N.z*.5+N.x*.34+.36*sin(tag.z*36.));
        result=vec3(.914,.714,.518)*lit*(.827+.24*thread.g+.12*noise.b);
        result*=.62+.38*S((3.581-p.y)*3.14);
      }
      gl_FragColor=surveySurface(result,${host.SerraSurvey.front('bedroom')});
    }
  `;
  host.SerraSuiteFinish=(uniforms,compact,list)=>{
    uniforms.silk={value:scrolls(compact)};
    uniforms.shade={value:lightMap(list,compact)};
    return new T.ShaderMaterial({uniforms,name:'M3 · Autumn silk',vertexShader,fragmentShader,side:T.DoubleSide});
  };
})(globalThis);
