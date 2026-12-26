// W2 | Local light from the rebates and a narrow strip of daylight.
// Match the paper and metallic survey band by leaving the alpha channel
// untouched when the partition and the stemware are drawn.
(function(host){
  'use strict';
  const T=host.THREE;
  const vertexShader=`
    attribute vec4 stock;
    varying vec4 tag;
    varying vec3 p,n;
    void main(){
      p=position;n=normal;tag=stock;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `;
  const shared=`
    ${host.SerraRock.glsl}
    varying vec4 tag;
    varying vec3 p,n;
    uniform float phase,kitchen,cut;
    uniform sampler2D field,boughs;
    const vec3 warm=vec3(1.,.56,.244);
    const vec3 day=vec3(1.,.787,.586);
    float sat(float x){return clamp(x,0.,1.);}
    float S(float x){return smoothstep(0.,1.,x);}
    float sq(float x){return x*x;}
    float line(float x,float r,float blur){return 1.-S((abs(x)-r)/blur+.5);}
    vec4 f(vec2 uv){return texture2D(field,uv);}
    vec3 eye(){return normalize(cameraPosition+vec3(30.,0.,24.)-p);}
    float ao(float gap,float scale,float a){return 1.-a*exp(-max(0.,gap)/scale);}
    ${host.SerraSurvey.field}
    ${host.SerraSurvey.openPlan}
    vec4 stamp(vec3 rgb){
      return surveySurface(rgb,surveyFront(p-vec3(25.,.05,4.6),phase,8.5));
    }
  `;
  const woodShader=shared+host.SerraTimber+`
    // Rounded rectangle distance keeps the corners soft in contact shadows.
    float rect(vec2 xy,vec2 halfSize){
      vec2 q=abs(xy)-halfSize;
      return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);
    }
    float jamb(vec2 xz){return min(min(xz.y-.665,7.335-xz.y),28.359-xz.x);}
    // A large diffuse source on the far side of the aisle. The lined
    // return occludes the north end. Light softens towards the cabinets.
    float daylight(vec2 xz){
      float x=xz.x-25.,z=xz.y;
      float main=exp(-sq(.513*(z-2.54-.48*x)));
      float side=.19*exp(-sq((z-5.53)*1.14));
      float fall=1./(1.+.55*max(0.,x)+.26*x*x);
      float post=1.-.21*exp(-sq((z-2.89-.23*x)/(.08+.32*abs(x))));
      return (main+side)*fall*post;
    }
    vec3 flagstone(vec3 N,vec3 V){
      vec2 q=p.xz*vec2(1.7,1.087);
      q.y+=.5*mod(floor(q.x),2.);
      vec2 uv=fract(q),grain=floor(q);
      float tone=fract(.482*grain.x+.287*grain.y+.785*grain.x*grain.y);
      vec2 ft=abs(fract(q)-.5),fw=max(fwidth(q),vec2(.001));
      vec2 edge=vec2(.5)-ft;
      vec2 lineUV=vec2(1.)-smoothstep(vec2(.002)-fw*.51,vec2(.002)+fw*.51,edge);
      float seam=max(lineUV.x,lineUV.y);
      vec4 large=f((p.xz+grain*.33)*.336);
      vec4 small=f((p.xz+grain*.14)*3.21);
      float fleck=large.r*.44+large.g*.4+small.b*.12;
      float vein=line(large.r+.22*small.r-.65,.005,.019);
      // Riven slate, sawn to size: thin sheets lifted off unevenly, edges a hand's width long, crisp up close.
      vec3 at=vec3(p.x+grain.x*3.1,grain.y*1.7,p.z);
      float near=length(fwidth(p.xz)),s1=1.-smoothstep(.006,.02,near),s2=1.-smoothstep(.0016,.005,near);
      vec4 sheet=rkNoise(at*vec3(3.1,1.,4.4)),split=rkFine(rkA*at*13.),tooth=s1>0.?rkFine(rkB*at*61.):vec4(.5,0.,0.,0.);
      float level=(sheet.x*.7+split.x*.3)*7.,step_=fract(level);
      float lip=(1.-smoothstep(.0,.10+fwidth(level),step_))*s1*smoothstep(.46,.66,sheet.x*.4+split.x*.6);
      vec2 tilt=(sheet.yw*.045+(split.yzw*rkA).xz*.10+(tooth.yzw*rkB).xz*.16*s1);
      float rake=clamp(dot(tilt,vec2(.62,-.55)),-.5,.5);
      vec3 c=mix(vec3(.128,.096,.076),vec3(.158,.110,.080),tone)*(.44+.30*tone+.34*fleck+.16*vein+.24*small.g);
      c*=1.+.05*(mod(floor(level),2.)-.5)+.50*rake-.15*lip+.22*(tooth.x-.5)*s1;
      if(s2>0.)c*=1.+.26*(rkFine(at*270.).x-.5)*s2;
      c*=1.-.063*seam;
      c+=.143*day*seam*sat(.893+.412*V.x);
      vec2 xy=p.xz-vec2(26.85,4.);
      float foot=rect(xy,vec2(.72,.478));
      float skirt=rect(xy-vec2(.36,.227),vec2(.79,.568));
      float shaded=ao(foot,.068,.68)*ao(foot,.44,.49)*ao(jamb(p.xz),.219,.65);
      shaded*=ao(p.x-25.,.084,.666);
      float blocker=S((skirt+.068)*8.);
      float light=daylight(p.xz)*blocker;
      float reflection=sq(sat(1.-V.y));
      float spill=exp(-abs(28.32-p.x)*1.25)+.629*exp(-abs(3.32-abs(p.z-4.))*1.47);
      c*=vec3(.474,.439,.417)+.145*warm*spill+.137*day*blocker;
      c+=day*(.061*large.r+.087*spill)*reflection+.017*warm*spill;
      float sheen=.61+.326*large.g+.245*small.r;
      c+=(c*.94+vec3(.83,.759,.651)*(.043+.11*reflection*sheen))*light;
      // Broad indirect catches from the rack lamps on the honed tile.
      vec3 reflected=reflect(-V,N);
      float reach=max(.01,reflected.y);
      vec2 wall=p.xz+reflected.xz*(.89/reach);
      float east=exp(-sq((wall.x-28.36)*1.986))*line(wall.y-4.,3.34,1.15);
      float returns=exp(-sq((abs(wall.y-4.)-3.336)*2.3))*line(wall.x-26.78,1.548,.96);
      c+=warm*(.018+.02*reflection)*sheen*(east+returns)*S((reach-.05)*5.);
      c+=.012*small.a*reflection;
      return c*shaded;
    }
    vec3 plaster(vec3 N){
      float rack=abs(jamb(p.xz));
      float a=ao(rack,.31,.58)*ao(abs(p.x-25.),.28,.41);
      float wash=exp(-sq((p.x-28.28)*3.14));
      float fall=sq(length(p.xz-vec2(26.85,4.))*.19);
      return (vec3(${host.SerraSurvey.chalk})*vec3(.71,.57,.427)*(.982+.086*f(p.xz*1.5).g-.642*fall)+.152*warm*wash)*a;
    }
    vec3 wood(vec3 N,vec3 V,float k){
      float dist=jamb(p.xz);
      bool xRun=p.z<.663||p.z>7.337;
      float across=xRun?p.x:p.z,inside=xRun?abs(p.z-4.):p.x;
      float face=xRun?abs(N.z):abs(N.x);
      bool pier=k==4.||k==5.||k==12.;
      vec2 uv=abs(N.y)>.61?vec2(across,inside):vec2(face>.63?across:inside,p.y);
      vec3 c=timber((pier?uv.yx:uv)*vec2(1.23,1.43),tag.y*3.74,.832);
      float floorAO=ao(p.y,.139,.554);
      float h=p.y;
      float course=mod(h-.925,.443);
      // Distance to the closest light, continuous across the shelf below.
      float gap=abs(mod(h-.888+.2215,.443)-.2215);
      float heat=exp(-10.12*gap)*(.73+.27*step(.173,course));
      float shelf=S((h-.901)*50.)*S((2.701-h)*48.);
      if(k==4.){
        // Long uninterrupted grain on the uprights, fading into the narrow
        // space between adjacent fins. Do not wrap the shelf bands around it.
        float tall=1.-step(2.6979,h);
        float shade=ao(1.-tag.z,.51,.84)*ao(3.57-h,.097,.37);
        float blade=ao(abs(h-2.698),.047,.37);
        float depth=mix(.205,.397,tall)+(.475+.15*tall)*face;
        float stone=exp(-abs(abs(p.z-4.)-.922)*8.)*tall;
        float kick=exp(-abs(h-2.67)*4.6);
        float sideLight=1.+.21*N.z-.09*N.x;
        float bevel=1.-max(abs(N.x),abs(N.z));
        float topLight=kick*(.213+.133*face)+.16*stone;
        vec3 incident=vec3(.396,.313,.264)*depth*sideLight+warm*topLight;
        float soft=pow(1.-sat(dot(N,V)),3.);
        return (c*incident*(.912+.171*tag.y)+day*(bevel*.089+.015*soft))*shade*blade*floorAO;
      }
      if(k==12.){
        // Quarter-cut end staves around the tasting plinth.
        float end=abs(N.x),forward=sat(-N.x);
        float beam=exp(-sq((p.z-3.79)*1.89));
        float outside=max(forward,sat(N.x*.43));
        float corner=sat((abs(p.x-26.85)-.689)*37.);
        float front=mix(abs(N.z),outside,corner);
        float kiss=.154+.479*front+.175*end;
        float lip=ao(.82-h,.122,.74);
        float bounce=.093*exp(-abs(h-.084)*3.51);
        return (c*vec3(.536,.405,.342)*(kiss*(.844+.268*beam+.112*tag.y)+bounce)
           +day*.006*front)*floorAO*lip;
      }
      if(k==5.){
        // The same timber further inside the case, behind the bottles.
        float exposed=1.-.875*sat((.08-h)*11.);
        float shade=.047+.055*S(8.*(h-.808));
        c*=vec3(.791,.493,.344)*(shade+shelf*(.057+.332*heat)+.075*sat(N.y))*exposed;
        if(h>2.695)c*=.684+.916*exp(-6.8*(h-2.695));
        return c*floorAO;
      }
      float below=1.-S((h-.89)*50.);
      float over=S((h-2.688)*24.);
      float key=.437+.467*face+.32*sat(N.y);
      float pierMask=line(abs(p.z-4.)-1.051,.138,.01)*step(28.332,p.x);
      float rim=1.-sat(dot(N,V));
      float corner=ao(min(abs(p.x-28.36),abs(abs(p.z-4.)-3.336)),.083,.33);
      float strip=(.058+.378*heat+.12*exp(-course*17.))*shelf*(1.-pierMask);
      float wash=.18*over*exp(-abs(h-2.7)*5.23);
      float alcove=exp(-abs(abs(p.z-4.)-.922)*7.3)*step(28.33,p.x);
      vec3 light=vec3(.47,.377,.303)*key+warm*(strip+wash+.11*alcove);

      if(k==3.){
        light*=mix(vec3(.937,.961,.93),vec3(1.085,1.215,1.11),step(28.,p.x))*(.85+.109*tag.y);
        vec4 fiber=f(vec2(uv.x*.571,uv.y*5.93));
        c*=.968+.394*(fiber.r-.48)+.166*(fiber.g-.5);
        float seam=abs(mod(h-.063+.203,.406)-.203);
        float drawer=ao(seam,.016,.252)*ao(.881-h,.084,.241);
        float run=xRun?(p.x-25.205)/1.051667:abs(p.z-4.)-1.18;
        float center=xRun?abs(fract(run)-.5)*1.051667:abs(run-1.078);
        float grip=mod(h-.063,.406);
        float occluded=line(center,.127,.049)*exp(-abs(grip-.321)*31.);
        light*=drawer*(1.-.52*occluded);
        light+=.027*day*pow(sat(dot(reflect(-V,N),normalize(vec3(-.7,.19,-.58)))),8.);
      }
      if(k==2.&&h<.88)light*=.462;
      light+=.159*day*below*daylight(p.xz+vec2(-h*.194,h*.53));
      float cover=ao(.884-h,.066,.397*(1.-pierMask));
      float glint=(.007+.024*sq(rim)+.032*sat(N.y))*face;
      // Raking light fades under the inner lip. Keep the shelf backs
      // dark where the first and last bottles meet each upright.
      float end=sat((3.335-abs(p.z-4.))*5.);
      float cornerAO=1.-.41*(1.-end)*S((p.x-28.09)*3.71);
      light*=cornerAO;
      return (c*light+glint*day)*mix(1.,cover,below)*floorAO*mix(1.,corner,xRun?1.:.52);
    }
    vec3 travertine(vec3 N){
      vec2 q=p.zy;
      vec4 large=f(q*vec2(.238,.976)),grain=f(q*vec2(.421,5.7));
      float bed=q.y+.019*large.r+.014*large.g+.014*grain.r;
      vec4 veins=f(vec2(q.x*.14,bed*2.8));
      vec4 flecks=f(vec2(q.x*1.22,bed*10.));
      float pore=S((flecks.g+.341*grain.a-.865)*11.);
      float seam=line(veins.r+.237*grain.r-.413,.041,.077);
      float grit=f(q*vec2(1.88,3.92)).g;
      float pits=S((grit+.367*flecks.r-.812)*11.);
      float value=.645+.604*veins.r+.156*grain.g-.213*seam-.544*pore-.273*pits+.302*(grit-.5);
      float nearEdge=min(p.y-.925,2.655-p.y);
      float grazed=exp(-nearEdge*7.77)+.53*exp(-nearEdge*21.);
      float side=ao(.923-abs(p.z-4.),.078,.33);
      return vec3(.468,.292,.166)*value*side*(vec3(.604,.548,.51)+vec3(2.56,1.684,.649)*grazed);
    }
    vec2 reflectStem(vec2 center,vec3 R){
      vec2 foot=p.xz-center;
      float ray=sat(-dot(foot,R.xz)/max(.005,dot(R.xz,R.xz)))*R.y;
      float shaft=length(foot+ray*R.xz/max(.021,R.y));
      float shank=line(shaft,.003,.009+ray*.36)*sat(6.-ray*51.);
      vec2 reflected=foot+R.xz*.153/max(.021,R.y);
      float bloom=exp(-dot(reflected,reflected)*169.)*S((R.y-.09)*3.8);
      return vec2(shank,bloom);
    }
    vec3 marble(vec3 N,vec3 V){
      // Unfold the three exposed faces along the top mitres so each pale
      // fissure continues over the arris without changing scale.
      vec2 d=p.xz-vec2(26.85,4.);
      vec2 q=d*max(1.,max(abs(d.x/.825),abs(d.y/.54))+.88*(.998-p.y));
      vec4 soft=f(q*.471),small=f(q*3.417);
      vec2 u=q+vec2(.12*soft.g+.021*small.g,.07*soft.r+.028*small.r);
      float a=f(u*vec2(.36,.764)).r;
      float width=max(.0048,.76*fwidth(a));
      float fault=line(a-.612,.0034,width)*min(1.,.008/width);
      float path=f(vec2(.431*u.x-.722*u.y,.138*u.x+.28*u.y)).r;
      float aa=max(.008,.85*fwidth(path));
      float pale=line(path-.512,.0033,aa)*min(1.,.012/aa);
      float white=(.116+.671*small.r)*fault+.037*line(a-.612,.032,.086)+.138*pale;
      white+=.012*line(path-.52,.026,.055);
      white*=.84+.31*small.a;
      vec3 c=vec3(.023,.02,.016)*(.74+.39*soft.g+.19*small.r)+.37*day*white;
      vec3 R=reflect(-V,N);
      float returnLight=.003+.031*sat(R.y)+.076*line(R.z,.24,.48)*sat(R.x);
      returnLight+=.093*line(R.z+.25,.036,.094)*sat(R.x);
      float top=sat(N.y);
      float stem=min(length(p.xz-vec2(26.62,3.955)),length(p.xz-vec2(26.69,4.146)));
      c+=vec3(.381,.274,.194)*returnLight*top+.045*day*pow(sat(1.-dot(N,V)),3.);
      // Match the one metre pendant in the reflected ray, opening
      // its lobe over the full siting distance on the honed stone.
      float dist=.952/max(.041,R.y);
      vec2 hit=p.xz+dist*R.xz-vec2(26.849,4.);
      float blur=.038+.065*dist;
      float lamp=line(hit.x,.034,blur)*line(hit.y,.511,blur)*sat(R.y*4.);
      float gloss=(.87+.21*soft.a+.044*small.r);
      c+=warm*.118*lamp*top*gloss/(.31+dist);
      float bevel=1.-max(abs(N.y),max(abs(N.z),abs(N.x)));
      c+=day*bevel*(.13+.311*sat(R.y));
      // Local contact, transmitted light and a blurred reflected stem.
      float ring=line(stem-.046,.0018,.0043);
      float cavity=exp(-sq(stem*20.9));
      vec2 pair=reflectStem(vec2(26.62,3.955),R)+reflectStem(vec2(26.69,4.146),R);
      float shank=pair.x,bloom=pair.y;
      c*=1.-top*(.261*ring+.186*cavity+.14*bloom);
      c+=top*(vec3(.015,.0008,.0004)*bloom+day*(.039*shank+
        .014*exp(-sq((stem-.049)*119.))+.02*line(stem,.006,.016)));
      return c*ao(stem-.006,.047,.44);
    }
    vec3 metal(vec3 N,vec3 V,float k,float id){
      vec3 R=reflect(-V,N);
      float rim=pow(1.-sat(dot(N,V)),4.);
      bool gold=k==9.;
      // Satin extrusion, rubbed lip and recessed EPDM. The local axes
      // follow the direction of brushing on stiles and on horizontal rails.
      bool rail=(p.y<.063||abs(p.y-2.832)<.032||p.y>3.521);
      float tangent=rail?p.z:p.y;
      float across=dot(p.xz,rail?vec2(1.,.0):vec2(.67,.74))+(rail?p.y*.87:0.);
      vec2 uv=vec2(tangent*.48,across*21.6);
      float fine=1.-smoothstep(.12,.87,abs(fwidth(across))*500.);
      vec2 grit=f(uv).ga;
      float brush=(grit.x-.5)*.32+(grit.y-.5)*(.18+.72*fine);
      float spread=(gold?.058:.146)+.071*grit.x+.026*(1.-fine);
      float north=pow(sat(-R.z+.014),3.)*line(R.y-.02,.304,.26+spread);
      float ceiling=line(R.y-.57,.135,.23+spread)*(.37+.63*sat(-R.x));
      float dark=line(R.z+.383,.102,.13+spread)*sat(-R.x);
      float floorBounce=line(R.y+.59,.193,.37)*sat(-R.x+.28);
      float bar=line(R.y-.209,.019,.08+spread)*sat(R.x);
      float lamp=line(R.z+.538,.054,.14+spread)*sat(R.x)*sat(R.y+.51);
      vec3 radiance=vec3(.08,.061,.054)+vec3(.55,.48,.407)*north+
        vec3(.251,.199,.155)*ceiling+.09*day*dark+.16*day*floorBounce+warm*(.29*bar+.48*lamp);
      radiance*=.92+brush+.17*f(vec2(tangent*.34,across*1.3)).g;
      float nearFloor=ao(p.y,.095,.38);
      if(gold){
        // Flash on the turned pull is a reflection of the north opening.
        float stripe=line(R.z+.72,.055,.12+spread)*sat(.25-R.x);
        float satin=.85+id*.29;
        vec3 F=mix(vec3(.89,.72,.36),vec3(1.),rim);
        return (radiance+day*(.094+.57*stripe)+warm*.147)*F*satin*nearFloor;
      }
      if(k==15.&&id>.84)
        return (vec3(.0058,.005,.0047)+.021*radiance+.011*rim)*nearFloor;
      float polish=k==15.?(.086+id*id*.24):.119;
      vec3 oxide=vec3(.565,.448,.363);
      vec3 tint=mix(oxide,vec3(.91,.827,.72),rim);
      vec3 reflected=radiance*tint*(polish+.287*rim);
      float edge=(1.-max(abs(N.x),max(abs(N.z),abs(N.y))));
      reflected+=day*edge*(.086+.161*sat(-R.z+R.y*.61));
      return (vec3(.006,.005,.004)+reflected)*nearFloor;
    }
    void main(){
      if(p.y>cut)discard;
      float k=tag.x;
      bool door=k==15.||(k==9.&&p.x<25.);
      if((door?kitchen:phase)<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 N=normalize(n),V=eye();if(dot(N,V)<0.)N=-N;
      vec3 c;
      if(k==0.)c=flagstone(N,V);
      else if(k==1.)c=plaster(N);
      else if(k==10.)c=travertine(N);
      else if(k==11.)c=marble(N,V);
      else if(k==8.||k==17.)c=vec3(4.24,2.014,.801)*(k==8.?tag.y:.942);
      else if(k==6.)c=vec3(.012,.007,.005);
      else if(k==7.||k==9.||k==15.)c=metal(N,V,k,tag.y);
      else if(k==14.){
        // Transmission through the shallow edge of the pour is redder
        // than the centre. A dark upper ellipse catches the pendant.
        vec2 local=p.xz-(p.z<4.05?vec2(26.62,3.955):vec2(26.69,4.146));
        float facing=sat(dot(N,V)),a=length(local);
        float liquid=S((N.y-.62)*3.1);
        float path=1.+1.7*facing+.64*S((p.y-1.121)*32.);
        vec3 R=reflect(-V,N);
        float spread=1.-S((p.y-1.122)*30.);
        vec3 ruby=vec3(.274,.021,.006)*exp(-path*vec3(.75,1.15,1.13));
        float thin=exp(-abs(p.y-1.173)*458.)*S((a-.052)*188.);
        float arc=sat(1.-facing);
        float shine=line(R.x+.15,.065,.16)*S((R.y-.3)*1.9);
        c=mix(ruby*(.88+.191*spread)+vec3(.028,.003,.001)*arc,
          vec3(.036,.001,.002)+vec3(.026,.003,.001)*S((a-.037)*41.),liquid);
        c+=.027*warm*shine+(.021+.11*thin)*day*arc*arc+
           vec3(.072,.007,.002)*thin;
      }
      else if(k==13.)c=.68*day*(.18+.84*pow(sat(1.-dot(N,V)),2.));
      else c=wood(N,V,k);
      gl_FragColor=door?surveySurface(c,diningFront(p,kitchen)):stamp(c);
    }`;
  const vintageVS=`
    attribute vec3 vintage;
    varying vec3 p,n;
    varying vec4 tag;
    varying vec2 radial;
    void main(){
      p=(instanceMatrix*vec4(position,1.)).xyz;
      n=mat3(instanceMatrix)*normal;tag=vec4(vintage,position.y);
      radial=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `;
  const vintageFS=shared+`
    varying vec2 radial;
    // Six tiny engraved letterforms. Only resolve the hairlines when the
    // projected stem is wider than the pixel footprint of the current view.
    float word(vec2 q,float aa){
      float i=clamp(floor(q.x/.010+.5+2.5),0.,5.);
      vec2 t=vec2((q.x-(i-2.5)*.010)*1000.,q.y*1000.);
      float ink;
      if(i==5.)ink=abs(length(t*vec2(1.25,.86))-3.94);
      else if(i==1.)ink=abs(t.x);
      else if(i==3.){
        ink=.91*abs(abs(t.x)-(4.64-t.y)*.373);
        if(abs(t.x)<2.)ink=min(ink,abs(t.y+1.04));
      }else{
        ink=abs(abs(t.x)-3.23);
        float spine=i==2.?abs(t.y+1.42*t.x):abs(t.y+.307-1.503*abs(t.x));
        if(abs(t.x)<3.25)ink=min(ink,spine*.6);
      }
      float blur=max(.12,aa*750.);
      return (1.-smoothstep(.41-blur*.5,.41+blur*.5,ink))*
        (1.-smoothstep(4.52-blur*.5,4.52+blur*.5,abs(t.y)))*(1.-S((blur-.8)*.51));
    }
    float mark(vec2 q,float aa){
      float disk=length(q);
      float loop=line(disk-.0126,.00064,aa);
      float peak=abs(q.x+.0026)*.72+q.y;
      float valley=max(peak-.0035,q.x-.0064);
      float echo=abs(q.x-.005)*.87+q.y;
      float mountain=max(line(valley,.00098,aa),line(echo-.0015,.00072,aa));
      float inside=1.-smoothstep(.0107-aa*.6,.011+aa*.6,disk);
      float sun=1.-smoothstep(.00165-aa*.48,.00205+aa*.48,length(q-vec2(.0047,.0059)));
      return sat(loop+inside*(mountain+sun));
    }
    void main(){
      if(p.y>cut)discard;
      if(phase<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 N=normalize(n),V=eye(),R=reflect(-V,N);
      float facing=sat(dot(V,N)),fresnel=pow(1.-facing,3.);
      float dye=tag.x,tint=tag.y,laid=tag.z,h=tag.w;
      float aa=max(.00044,fwidth(h));
      float normalLight=sat(dot(N,normalize(vec3(-.62,.785,-.235))));
      float glint=line(R.z-.61,.022,.091)*(.266+.66*sat(R.y+.52));
      float strip=line(R.y-.42,.046,.135)*(.46+.54*sat(-R.x));
      float windowLight=line(R.z+.69,.131,.18)*line(R.y,.34,.35);
      float foot=ao(h-.008,.038,.798),neck=1.-S((h-.285)*31.);
      float pool=.496+normalLight*.426+.248*facing;
      vec3 body=mix(vec3(.004,.018,.005),vec3(.023,.007,.005),dye);
      body*=.45+.89*tint;
      float collar=line(h-.237,.0031,max(.001,aa));
      vec3 c=body*pool+.022*vec3(.83,.156,.045)*(1.-neck);
      c+=day*(.208*glint+.135*strip+.073*fresnel+.104*windowLight)*(.97-.56*collar);
      float foil=S((h-.252-.012*dye)/aa+.5);
      vec3 cap=mix(vec3(.196,.015,.009),vec3(.449,.229,.069),step(.712,tint));
      cap=mix(cap,vec3(.026,.027,.016),1.-step(.127,tint));
      float band=line(h-.278,.00087,max(aa,.001))+.71*line(h-.282,.00052,max(aa,.001));
      float score=line(h-.2975,.0013,max(aa,.0018));
      cap*=pool*(.785+.286*dye)*(1.-.425*score);
      cap+=day*(.241*strip+.134*glint+.101*windowLight+.055*fresnel);
      cap=mix(cap,vec3(.56,.284,.073)*(.54+.73*pool),sat(band)*min(1.,.003/aa));
      c=mix(c,cap,foil);
      // Unroll only the forward arc, so the label has no seam on the back.
      float u=.044*atan(radial.y,max(-radial.x,.0003))+.0024*(tint-.5);
      float t=h-.098-.017*(dye-.5),w=max(.00059,fwidth(u));
      float dark=step(.84,dye),cream=step(.43,dye);
      float label=line(t,.053+.009*cream,max(.0009,aa))*line(u,.058,max(.001,w));
      float rule=line(abs(t)-(.047+.008*cream),.00075,aa)*min(1.,.003/aa);
      float markInk=mark(vec2(u,t-.020),max(aa,w))*(1.-S((aa-.004)*130.));
      float letters=word(vec2(u,t+.008),max(w,aa));
      float row=line(t+.026,.00074,aa)*line(u,.012,w)*min(1.,.0023/aa);
      float weave=f(vec2(u,t)*14.+tint*3.).g;
      vec3 paper=mix(vec3(.677,.422,.223),vec3(.836,.717,.532),.32+.65*tint);
      paper=mix(paper,vec3(.057,.043,.032),dark)*(.941+.122*weave);
      vec3 ink=mix(vec3(.047,.022,.009),vec3(.759,.548,.31),dark);
      vec3 foilStamp=vec3(.347,.143,.036)*(.73+glint+windowLight+.54*strip+dark);
      vec3 printColor=mix(mix(paper,ink,max(letters,row)),foilStamp,max(markInk,rule*.74));
      c=mix(c,printColor*pool*(.49+.491*facing)+.023*day*fresnel,label);
      c*=foot;
      if(laid>.5){
        float contact=1.-S((h-.19)*20.);
        float face=pow(facing,10.);
        float seal=line(length(radial)-.011,.00096,max(.001,aa))*S((h-.311)*650.);
        c*=.48*(1.-.64*contact);
        c+=day*(.019*glint+.111*face*foil+.09*seal);
      }
      gl_FragColor=stamp(c);
    }
  `;
  const glazeFS=shared+`
    uniform sampler2D roomImage;
    uniform float roomWeight;
    varying vec4 paneClip;
    float spaceLine(float x){
      float folds=(x-10.389)*4.538;
      float contrast=1.-smoothstep(.12,.56,fwidth(folds));
      return .92+.046*cos(6.283185*(folds+.08*sin(x*14.2)))*contrast;
    }
    void main(){
      if(p.y>cut)discard;
      float amount=1.-smoothstep(-1.18,-.52,surveyFront(p-vec3(25.,.05,4.6),phase,8.5));
      if(amount<=.001)discard;
      vec3 N=normalize(n),V=eye();
      float cosView=abs(dot(N,V)),fresnel=pow(1.-sat(cosView),3.);
      vec3 R=reflect(-V,N);
      vec3 c;float opacity;
      if(tag.x==16.){
        // Reflect the furnished side of the partition. The dining sheers
        // terminate inside two lined returns. No bare canopy faces this glass.
        float north=S((-R.z-.045)*5.8);
        vec2 hit=p.xy+R.xy*((p.z-.287)/max(.045,-R.z));
        float light=north*S((hit.x-12.12)*3.1)*S((21.97-hit.x)*3.1)
          *S((hit.y-.03)*4.)*S((3.57-hit.y)*3.3);
        float cosi=sat(cosView);
        // Normal-incidence reflectance of a low-reflection laminate. Preserve
        // the view through each light, even at the end of the pan.
        float r=.052+.246*pow(1.-cosi,5.);
        float hem=spaceLine(hit.x);
        vec3 room=vec3(.067,.055,.043)+vec3(.067,.046,.030)*sat(R.y+.25);
        vec2 roof=p.xz+R.xz*(3.571-p.y)/max(.051,R.y);
        vec2 skylight=vec2(abs(roof.x-15.5),roof.y-5.5);
        float windowLight=line(min(skylight.x,abs(skylight.x-2.)),.6,.39)*line(skylight.y,.6,.39);
        room+=vec3(.44,.39,.34)*windowLight*S((R.y-.059)*6.);
        vec2 ground=p.xz+R.xz*(p.y-.009)/max(.08,-R.y);
        float ash=line(ground.x-20.98,2.59,.46)*line(ground.y-4.05,1.12,.57);
        room+=day*(.16-.116*ash)*S((-R.y-.023)*4.);
        // The horizontal shade is seen almost end-on. It occupies a small
        // part of the field. Its soft echo travels at the depth of the table.
        float range=(4.05-p.z)*sign(R.z)/max(.048,abs(R.z));
        vec2 shade=p.xy+R.xy*range;
        float lamp=line(shade.x-20.98,1.945,.23)*line(shade.y-1.878,.076,.091);
        room+=vec3(.45,.284,.139)*lamp*S(3.*(range-.1))*S((abs(R.z)-.05)*5.);
        float lift=.6+.4*S((hit.y-.12)*.57);
        room=mix(room,vec3(.848,.673,.491)*hem*lift,light);
        if(roomWeight>.001){
          // A shared mirror camera follows the actual turn. Filter the
          // sheet separately from the polished perimeter. Compress only
          // the reflected highlights so shelf lighting stays legible.
          vec2 q=.5+vec2(-.5,.5)*paneClip.xy/paneClip.w;
          float blur=.78+.85*(1.-cosi);
          vec3 sampleLight=textureLod(roomImage,q,blur).rgb;
          vec3 air=sampleLight/(1.+.27*sampleLight);
          room=mix(room,air*vec3(.94,.993,1.06),roomWeight*.87);
        }
        // Plane UVs put all four polished edges in metric coordinates
        // independent of the transom, sliding leaf and fixed light widths.
        vec2 metric=tag.y==1.?vec2(2.076,2.707):tag.y==3.?vec2(2.168,.670):vec2(2.238,3.491);
        vec2 border=(.5-abs(tag.zw-.5))*metric;
        float d=min(border.x,border.y);
        float rebate=1.-S((d-.008)*91.);
        r+=.085*line(d-.011,.0013,.004);
        // A slight cool cast at the polished cut. Do not change the survey
        // mask in destination alpha or write depth over the stemware.
        float edge=.011+.125*rebate;
        opacity=r+edge;
        c=(room*r+vec3(.024,.067,.063)*edge)/opacity;
      }else{
        // Thin blown crystal. Limit transmission loss on flat surfaces,
        // reserving concentrated highlights for the lip, stem and foot ring.
        float y=p.y-.998;
        vec2 local=p.xz-(p.z<4.05?vec2(26.62,3.955):vec2(26.69,4.146));
        float a=length(local),foot=1.-S((y-.0041)*174.);
        float stem=(1.-foot)*(1.-S((y-.11)*65.));
        float rim=S((y-.2927)*810.);
        float aa=max(.0006,fwidth(y));
        float light=line(R.z+.413,.021,.066)+.72*line(R.z-.731,.016,.068);
        float windowLight=light*line(R.y-.026,.164,.218);
        float led=line(R.y-.415,.018,.074)*sat(R.x+.13);
        float pendant=line(R.x-.123,.046,.197)*sat(2.*(R.y-.42));
        float caustic=line(a-.0458,.0011,.0026)*foot;
        float bowl=S((y-.113)*60.);
        float glint=sat(windowLight+.41*led+.74*pendant);
        float clear=pow(1.-sat(cosView),5.);
        float optic=(.014+.38*clear+.49*glint)*(.46+.54*bowl);
        float lower=1.-S((y-.175)*72.);
        float edge=sat(.78-.49*lower);
        opacity=optic*edge+(.069+.22*glint+.079*clear)*stem+
          .19*caustic+.041*foot+(.18+.28*glint)*rim*min(1.,.003/aa);
        c=mix(vec3(.724,.679,.568),vec3(1.22,1.073,.903),glint);
        c*=1.-.31*foot;
      }
      gl_FragColor=vec4(c,amount*sat(opacity));
    }
  `;
  const glassVS='varying vec4 paneClip;\n'+vertexShader.replace('gl_Position=','paneClip=gl_Position=');
  host.SerraVaultFinish=uniforms=>({
    opaque:new T.ShaderMaterial({name:'W2 | Cellar',uniforms,vertexShader,fragmentShader:woodShader}),
    foil:new T.ShaderMaterial({name:'W2 | Collection',uniforms,vertexShader:vintageVS,fragmentShader:vintageFS}),
    glaze:new T.ShaderMaterial({name:'W2 | Reflection',uniforms,vertexShader:glassVS,fragmentShader:glazeFS,
      side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
  });
})(globalThis);
