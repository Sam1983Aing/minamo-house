// D2. Brushed brass, espresso ash, ivory wool, bronze and turned clay.
(function(host){
  'use strict';
  const T=host.THREE;
  const {lamp,pendant,table,bowl,votives,top,seats:places,legAxis,floor}=host.SerraDiningPlan;
  const vertexShader=`
    attribute vec4 stock;
    varying vec3 p,n;
    varying vec4 tag;
    void main(){
      p=position;n=normal;tag=stock;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const fragmentShader=`
    varying vec3 p,n;
    varying vec4 tag;
    uniform float cut,phase;
    uniform sampler2D field,boughs,diningLight,knots,yarn;
    ${host.SerraSurvey.field}
    ${host.SerraSurvey.openPlan}
    float S(float a){return smoothstep(0.,1.,a);}
    float sat(float t){return clamp(t,0.,1.);}
    float sq(float t){return t*t;}
    float pool(vec2 q){return exp(-dot(q,q));}
    float band(float v,float w,float d){return 1.-smoothstep(w-d,w+d,abs(v));}
    float ao(float d,float w,float k){return 1.-k*exp(-max(0.,d)/w);}
    vec4 f(vec2 q){return texture2D(field,q);}
    vec2 uv(vec3 N){return abs(N.y)>.69?p.xz:abs(N.z)>.6?p.xy:p.zy;}
    vec3 ray(vec3 N,vec3 V){return 2.*dot(N,V)*N-V;}
    ${host.SerraTimber}
    const vec3 warm=vec3(1.,.68,.354);
    const vec3 sky=vec3(.941,.873,.797);
    const vec2 centre=vec2(${table[0]},${table[1]});
    const float halfSpan=${pendant.span/2};
    const float lampBottom=${lamp[2]-pendant.height*.5};
    float key(vec3 N){return sat(dot(N,normalize(vec3(.474,.942,-.917))));}
    vec3 bounce(vec3 N,vec3 V){
      vec3 R=ray(N,V);
      float window=S((-R.z-.11)*3.6)*S((R.y+.082)*3.27);
      float mullion=band(fract((R.x+p.x*.18)*4.)-.5,.401,.047);
      float rolloff=pow(sat(1.-dot(N,V)),4.);
      float wells=pow(sat(R.y),7.);
      vec3 hood=normalize(vec3(clamp(p.x,centre.x-halfSpan,centre.x+halfSpan),lampBottom,centre.y)-p);
      float lamp=pow(sat(dot(R,hood)),17.);
      return sky*(.215*window*(.627+.373*mullion)+.134*wells+.19*rolloff)+warm*.64*lamp;
    }
    // Oiled ash. Quarter sliced upright on the plinths, flat sawn on the slab.
    // Filter pores at their own footprint and let the cut follow the eased edge.
    vec3 relief(vec3 N,float h){
      vec3 a=dFdx(p),b=dFdy(p),q=cross(b,N),r=cross(N,a);
      float det=dot(a,q);
      vec3 slope=sign(det)*(q*dFdx(h)+r*dFdy(h))/max(abs(det),1.e-10);
      return normalize(N-slope*min(1.,.24/max(.00001,length(slope))));
    }
    vec3 ash(vec3 N,vec3 V,bool upright){
      float endGrain=upright?0.:pow(abs(N.x),5.);
      float seed=upright?tag.y+7.14:floor((p.z-3.41)*4.6875);
      float along=upright?p.y:p.x;
      float across=upright?tag.z:p.z;
      float depth=upright?0.:p.y-.776;
      vec2 plain=vec2(along,across),s=seed*vec2(.331,.763);
      vec4 swale=f(plain*vec2(.057,.265)+s);
      vec4 growth=f(plain*vec2(.107,1.072)+s+.529);
      float drift=.029*(swale.r-.5)+.0075*(growth.r-.5)+.003*sin(2.56*along+seed);
      float cut=across+drift;
      vec2 uv=vec2(along,cut);
      vec4 streak=f(uv*vec2(.198,3.152)+s);
      vec4 fibre=f(uv*vec2(.464,13.73)+s.yx);
      // Growth rings arc into the end grain. Align the annual widths
      // with the Silver Ash fronts across the room.
      float radius=upright?cut:length(vec2(cut-3.14+.063*sin(seed),.215+depth));
      float phaseR=(radius+.0034*streak.r+.0007*fibre.g)*263.;
      float t=fract(phaseR);
      float late=smoothstep(.794-.163*growth.g,.883-.163*growth.g,t)*(1.-smoothstep(.96,1.,t));
      float fine=1.-smoothstep(.14,.77,fwidth(phaseR));
      late=mix(.18,late,fine);
      vec2 sampleAt=mix(uv*vec2(1.2,21.6),vec2(depth,cut)*19.,endGrain);
      vec4 pore=f(sampleAt+s);
      float pit=smoothstep(.562,.796,pore.g)*smoothstep(.396,.621,pore.a)*fine;
      float grain=(fibre.g-.5)*fine;
      float raylet=smoothstep(.6,.78,f(uv*vec2(13.14,1.44)+s).r)*fine;
      float banding=(radius+.0039*streak.r)*59.;
      float comb=(pow(.5+.5*cos(6.2831853*banding),3.)-.3125)*(1.-smoothstep(.18,.78,fwidth(banding)));
      float L=1.+.499*(swale.r-.5)+.289*(growth.g-.5)+.324*(streak.r-.5)
        +.533*(streak.g-.5)+.362*(fibre.r-.5)+.492*grain-.29*late-.29*pit+.142*raylet-.081*comb;
      vec3 colour=vec3(.074,.035,.0175)*max(.23,L+.232*(growth.r-.5)+.22*(streak.b-.5))*(.966+.041*cos(2.43*seed))*(1.-.17*endGrain);
      float h=.000071*(late-.18)*fine-.000054*pit+.000041*grain+.000015*comb;
      vec3 M=relief(N,h);
      float rough=clamp(.406+.11*late+.18*pit+.19*(swale.g-.5)-.08*raylet+.138*endGrain,.31,.74);
      float polish=sq(1.-rough);
      vec3 R=ray(M,V);
      float rim=pow(1.-sat(dot(M,V)),4.);
      if(upright){
        float shade=ao(.722-p.y,.159,.816)*ao(p.y-.037,.068,.517);
        vec3 light=vec3(.461,.42,.36)+warm*(.4*key(M)+.314*exp(-p.y*3.77));
        light+=.21*sat(N.x)+sky*.174*sat(-N.z);
        return (colour*light+bounce(M,V)*(.012+.032*rim)*polish)*shade;
      }
      float crown=sat(N.y);
      vec2 local=p.xz-centre;
      float halo=pool(local*vec2(.488,1.23));
      // The mesh projection contains a soft angled silhouette of the branch.
      vec2 planUV=(p.xz-vec2(18.26,3.25))/vec2(5.44,1.6);
      float bough=texture2D(diningLight,planUV,1.46).a;
      float haze=texture2D(diningLight,planUV,3.12).a;
      float occ=1.-.46*S(1.46*bough+1.14*haze);
      float foot=length(local)-${bowl.foot};
      float porcelain=length(vec2(abs(local.x)-${votives.offset},local.y))-${.71*votives.radius};
      float shade=ao(porcelain,.029,.78)*ao(foot,.022,.87)*ao(foot,.117,.49);
      vec2 laceUV=vec2(p.x*.191,p.z*.143);
      float lace=texture2D(boughs,laceUV,1.12).r;
      float sun=band(mod(p.x+p.z*.612,1.64)-.82,.651,.213)*(.221+.779*lace);
      vec3 light=vec3(.356,.313,.271)+.316*key(M)+.17*crown+warm*.19*halo;
      light+=vec3(1.,.829,.63)*(.271+.454*sun)*occ*crown;
      // Locate both reflection footprints by extending the reflected
      // sightline to the plane of the glazing and the underside of the lamp.
      float window=S((-R.z-.065)*2.51)*S((R.y+.092)*3.18);
      vec2 hit=p.xy+R.xy*(p.z-.37)/max(.19,-R.z);
      float screen=band(hit.x-16.96,6.44,.92)*band(hit.y-1.72,1.75,.66);
      float ripple=.63+.23*cos(hit.x*3.81+.31*hit.y)+.142*cos(hit.x*9.36);
      float side=local.x+local.y*1.37;
      float reveal=band(side+.31,1.64,.62);
      float reflectedChair=band(abs(abs(local.x+.39*R.x)-1.101)-.551,.21,.21)
        *S((.19-local.y)*3.)*S((.81+local.y)*3.);
      float reflection=window*screen*ripple*(.027+.212*rim)*polish;
      reflection*=1.-.54*reflectedChair;
      light*=.777+.239*reveal+.113*sun;
      // Diffuse the glow between folds where the island ends.
      float poolLight=pool(vec2((side+.623)*.621,local.y*1.642));
      reflection+=poolLight*(.146+.083*cos(4.12*side+.327))*polish;
      vec2 fixture=local+R.xz*(lampBottom-p.y)/max(.12,R.y);
      float blur=.063+rough*.584+.54*min(.63,fwidth(fixture.y));
      float bar=band(fixture.x,halfSpan,blur)*exp(-sq(fixture.y/blur))*S(R.y*3.);
      float bevel=1.-max(abs(N.x),max(abs(N.y),abs(N.z)));
      vec3 glint=vec3(1.,.73,.459)*(reflection+.132*bar*polish);
      glint+=bounce(M,V)*(.042+.318*bevel)*polish;
      glint+=warm*(.334+.277*sat(N.x))*exp(-abs(p.y-.774)*488.)*(1.-crown);
      // Dark glazed bowl, reflected around its small foot.
      vec2 basin=local+.105*R.xz/max(.143,R.y);
      float bowl=band(length(basin),.236,.123)*S(3.4*R.y);
      return (colour*light+glint)*mix(.772,shade*(1.-.397*bowl),crown)*(.45+.55*sat(1.+N.y));
    }
    vec3 brass(vec3 N,vec3 V,float strength){
      vec3 R=ray(N,V);
      float fres=pow(1.-sat(dot(N,V)),5.);
      float brushing=1253.*p.y;
      float scratch=.053*cos(6.283*brushing)*(1.-S(2.87*fwidth(brushing)));
      float rough=.292+scratch+.13*(f(vec2(.26*tag.z,11.81*p.y)).g-.51);
      float card=band(R.z+.664,.18,rough*.57)*S((R.y+.491)*5.);
      float slot=band(R.x+.351,.123,.074)*sat(1.1+R.z);
      vec3 tint=mix(vec3(.89,.72,.36),vec3(1.),fres);
      vec3 lit=vec3(.052,.033,.018)+warm*(.138+.294*key(N)+.233*slot+.57*card);
      lit+=bounce(N,V)*(.65-rough)+sky*.046*sat(R.y);
      if(p.y>1.){
        float edge=1.-max(abs(N.x),max(abs(N.y),abs(N.z)));
        float rub=f(p.xy*vec2(.421,15.)).g-.488;
        lit=vec3(.074,.044,.022)+.119*warm*sat(N.z)+.079*sky*sat(N.y)
          +warm*(.217*card+.073*slot+.56*edge+.054*rub);
        lit+=warm*.104*exp(-abs(p.y-lampBottom-.112)*143.);
        return tint*lit*strength;
      }
      return tint*lit*strength*vec3(.79,.653,.532)*ao(p.y-.009,.009,.81);
    }
    float stitchEdge(float d,float r){
      float m=max(.00012,.62*fwidth(d));
      return band(d,r,min(m,r)+.31*m)*min(1.,r/m);
    }
    vec3 wool(vec3 N,vec3 V,bool seat){
      // Rest metres around the welt, then over the shoulder into the seat.
      // On the broad seat face switch to a flat cut before the centre fan.
      vec2 line=tag.zw;
      float hem=tag.w;
      float panel=seat?S((abs(N.y)-.63)*3.7)*S((abs(hem)-.041)*16.):0.;
      vec4 twill=mix(texture2D(yarn,line/.0624),texture2D(yarn,p.xz/.0624),panel);
      vec4 tuft=mix(texture2D(knots,line/.1872),texture2D(knots,p.xz/.1872),panel);
      vec4 dye=f(vec2(p.x+p.z*.726,p.y)*vec2(3.26,4.193));
      float seam=seat?0.:stitchEdge(tag.y,.00142)*S(-hem*156.);
      float groove=stitchEdge(hem,.00118)+.83*seam;
      float cord=stitchEdge(hem+.0038,.00224);
      float pitch=fract(line.x*127.5);
      float bow=sat(pitch/.761);
      float thread=stitchEdge(hem-.00415,.00068)*4.*bow*(1.-bow)*(1.-S(length(fwidth(line))*233.));
      float lift=.00066*tuft.r+.00035*twill.r+.00067*cord-.00083*groove+.00022*thread;
      vec3 M=relief(N,lift);
      float rim=pow(1.-sat(dot(M,V)),3.31);
      float nap=1.+.627*(tuft.r-.484)+.534*(tuft.g-.496)+.26*(tuft.b-.53);
      nap+=.22*(twill.r-.54)+.213*(twill.g-.491)+.159*(dye.g-.5);
      float welt=(1.-.49*groove+.087*cord+.123*thread);
      float high=S((p.y-.42)*2.96);
      float shoulder=S((hem+.064)*18.)*(1.-S((hem-.026)*24.));
      float lit=.261+.128*sat(M.x)+.592*key(M)+.203*sat(M.y);
      lit+=.174*shoulder+.091*high;
      float inside=S((hem-.023)*19.)*(1.-panel);
      float corner=pool(vec2(0.,(p.y-.467)*17.));
      float recess=ao(p.y-.403,.054,.459);
      if(seat){
        recess*=1.-.341*S((.10-hem)*10.)*S((p.y-.441)*25.)*S((abs(p.z-centre.y)-.812)*6.);
      }else{
        recess*=1.-.478*inside*corner;
      }
      // Sun from the linen side reaches the far chairs. The dark underside
      // of the top occludes the lower portion of the inner arm.
      float table=band(abs(p.z-centre.y),.82,.21)*S((.808-p.y)*4.86);
      recess*=1.-.46*table;
      float spill=band(mod(p.x+.653*p.z,1.64)-.82,.432,.237);
      float window=S((centre.y-p.z+.19)*1.3);
      lit+=.202*spill*window+.117*sat(-N.z);
      vec3 ivory=vec3(.768,.459,.288);
      vec3 bounceLight=vec3(1.,.744,.454)*(.056*rim+.032*shoulder);
      return (ivory*clamp(nap,.281,1.817)*lit*welt+bounceLight)*recess;
    }
    vec3 timberLeg(vec3 N,vec3 V,bool frame){
      if(!frame&&tag.y<.5)return vec3(.014,.009,.007)*(.32+.594*key(N));
      vec2 q=frame?vec2(tag.z,tag.w):vec2(p.y,tag.z*.139);
      vec4 pores=f(q*vec2(.26,6.13)+vec2(.01*p.x,.023*p.z));
      float fibre=.91+.62*(pores.g-.475)+.417*(pores.r-.593);
      float edge=pow(sat(1.-dot(N,V)),4.);
      vec3 c=vec3(.057,.026,.0125)*fibre*(.429+.645*key(N)+.163*N.x);
      c+=bounce(N,V)*(.046+.132*edge);
      c+=warm*.078*pow(sat(dot(ray(N,V),normalize(vec3(-.51,.52,-.68)))),17.);
      return c*ao(p.y-.009,.038,.681)*ao(.404-p.y,.095,.536);
    }
    // A black iron glaze with quiet kiln variation and a hand-burnished rim.
    vec3 ceramic(vec3 N,vec3 V,bool pebble){
      float h=(p.y-${top})/${bowl.scale};
      vec2 q=p.xz-centre;
      vec2 t=q+vec2(.173,.914)*h;
      vec4 body=f(t*1.86),dust=f(t*9.28);
      float foot=band(h,.045,.005);
      float outside=dot(N.xz,q);
      float inner=S(-outside*32.);
      float y=429.*h+.282*(body.g-.5);
      float turn=sin(6.283*y)*(1.-S(2.*fwidth(y)));
      float iron=sat(.91*body.g+.34*(dust.a-.5));
      float dots=S((dust.r-.76)*16.);
      vec3 M=relief(N,.000021*turn+.00035*dust.r+.00023*body.g);
      vec3 c=mix(vec3(.008,.006,.005),vec3(.046,.033,.024),iron);
      c*=.46+key(M)*.95+.21*sat(M.x)+.32*sat(M.y);
      c+=bounce(M,V)*(.027+.041*iron+.023*foot);
      c+=vec3(.212,.159,.089)*dots*.11;
      c+=sky*(.017+.043*pow(1.-sat(dot(M,V)),3.))*sat(M.x+.15*M.z)*(.66+.34*iron);
      if(pebble)return (c+.011)*tag.y*ao(h-.131,.019,.91);
      float edge=h-${bowl.height/bowl.scale}+.002;
      float gilt=stitchEdge(edge,.0019);
      vec3 gold=vec3(.38,.209,.09)*(.67+.81*key(N)+.29*N.y)+.36*bounce(N,V);
      c=mix(c,gold,gilt);
      c*=ao(h,.012,.93)*(.64+.36*S((h-.045)*27.)+.38*foot);
      c*=1.-.76*inner*(1.-S((h-.132)*19.));
      return c;
    }
    void main(){
      if(p.y>cut)discard;
      if(phase<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 N=normalize(n),V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      if(dot(N,V)<0.)N=-N;
      float k=tag.x,id=tag.y;
      vec3 c;
      if(k==0.)c=ash(N,V,false);
      else if(k==1.)c=ash(N,V,true);
      else if(k==2.||k==3.)c=wool(N,V,k==3.);
      else if(k==4.||k==13.)c=timberLeg(N,V,k==13.);
      else if(k==5.)c=brass(N,V,id);
      else if(k==16.){
        vec3 q=vec3(abs(p.x-centre.x)-${votives.offset},p.y-${top},p.z-centre.y);
        float glaze=.99+.13*(f(p.xz*16.).g-.5)+.018*cos(602.*q.y);
        float inner=sat(-dot(N.xz,q.xz)*16.);
        c=vec3(.756,.677,.526)*glaze*(.457+.73*key(N)+.214*sat(N.y));
        c=(c+.046*bounce(N,V))*(1.-.59*inner)*ao(q.y,.017,.74);
      }else if(k==17.)c=mix(vec3(.037,.022,.015),vec3(.677,.545,.362),id);
      else if(k==7.){
        vec2 q=p.xz-centre;
        float shimmer=.014+.027*pow(1.-sat(V.y),4.);
        vec2 w=(p.xz-centre)+.23*ray(N,V).xz;
        float line=.56+.22*cos(34.*w.x)+.12*cos(68.*w.x+.96*w.y);
        float gold=band(w.y+.28,.051,.047)*band(w.x,.28,.121);
        c=vec3(.009,.009,.008)+shimmer*(bounce(N,V)+line*vec3(.7,.58,.43));
        c+=vec3(.71,.433,.261)*gold*pow(1.-sat(V.y),2.)*.38;
        c*=.39+.61*S((${.289*bowl.scale}-length(q))*34.);
      }else if(k==8.||k==15.)c=ceramic(N,V,k==15.);
      else if(k==9.){
        float bark=f(vec2(tag.z*.714,tag.w*.371)).g;
        c=vec3(.117,.051,.019)*(.39+.76*key(N))*id*(.615+.85*bark);
        c*=ao(p.y-${top+.132*bowl.scale},.049,.914);
      }else if(k==14.){
        float t=tag.z,w=tag.w;
        float vein=stitchEdge(w,.041)+.47*stitchEdge(fract(6.2*t-abs(w)*.83)-.5,.034);
        float back=sat(-V.z+V.y*.31);
        float light=.379+.89*key(N)+.38*sat(-dot(N,normalize(vec3(.43,.63,-.78))));
        c=mix(vec3(.043,.065,.014),vec3(.364,.349,.074),sat(.8*t+.186*vein));
        c*=light*id*(1.-.23*w)+.54*(1.-back)*t;
        c+=bounce(N,V)*.091;
      }else if(k==10.){
        c=mix(vec3(.846,.411,.081),vec3(1.66,1.32,1.02),S(tag.z*2.16));
        c*=(.56+.633*key(N))*id*(.89+.165*abs(tag.w));
      }else if(k==11.)c=vec3(.87,.721,.339)*(.56+key(N))*id;
      else c=vec3(.871,.324,.035)*(.61+key(N))*id;
      gl_FragColor=surveySurface(c,diningFront(p,phase));
    }`;


  // Cache the actual silhouettes once. The first three channels contain
  // angled light, overhead occlusion and contact at the floor. Alpha is
  // a closer projection of the flowering branch and bowl onto the top.
  function projection(compact,oak,seats,ume){
    const n=compact?384:768,data=new Uint8Array(n*n*4);
    for(const [mesh,channels] of [[oak,[0,1,2]],[seats,[0,1]],[ume,[3]]]){
      const {p,i}=mesh,X=new Float32Array(p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      for(const c of channels){
        for(let j=0;j<X.length;j++){
          const h=p[j*3+1],x=p[j*3],z=p[j*3+2];
          if(c===3){
            X[j]=(x-.648*(h-top)-18.26)*n/5.44;
            Y[j]=(z+.697*(h-top)-3.25)*n/1.6;
            Z[j]=(h-top)*1073;
          }else{
            X[j]=n*(x-17.45-(c===0?h*.58:0))/7.;
            Y[j]=n*(z-1.7+(c===0?h*.713:0))/5.;
            Z[j]=c===2?(1.-h*5.32)*255:h*296;
          }
        }
        host.SerraRaster(i,X,Y,Z,n,c,data);
      }
    }
    // A raked leg leans inwards as it rises. Projecting its lower third
    // vertically smears the contact towards the seat. Stamp just the glide,
    // integrating a soft edge at the native texel spacing for both densities.
    const dx=7/n,dz=5/n;
    for(const [x,z,a] of places)for(const u of [-1,1])for(const v of [-1,1]){
      const [i,j]=legAxis(u,v,floor);
      const X=x+Math.cos(a)*i+Math.sin(a)*j-17.45;
      const Z=z-Math.sin(a)*i+Math.cos(a)*j-1.7;
      for(let b=Math.floor((Z-.076)/dz);b<=(Z+.076)/dz;b++){
        for(let k=Math.floor((X-.076)/dx);k<=(X+.076)/dx;k++){
          const d=Math.hypot((k+.5)*dx-X,(b+.5)*dz-Z);
          const edge=Math.max(0,d-.0115);
          const shade=.716*Math.exp(-edge/(.005+.25*dx))+.284*Math.exp(-edge/.023);
          const ix=(b*n+k)*4+2;
          data[ix]=Math.max(data[ix],Math.round(255*shade));
        }
      }
    }
    const atlas=new T.DataTexture(data,n,n);
    atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
    atlas.needsUpdate=true;return atlas;
  }
  host.SerraDiningFinish=(uniforms,compact,stock,oak,seats,ume)=>{
    uniforms.diningLight=stock.diningLight={value:projection(compact,oak,seats,ume)};
    return new T.ShaderMaterial({name:'D2 | Ash and bronze',uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  };
})(globalThis);
