// Stone Crossing | level water at -140 mm. A common mirror serves both
// pools. Only the fish use a second, tightly cropped transparent target.
(function(host){
  'use strict';
  const T=host.THREE;
  const late=new URLSearchParams(host.location.search).get('light')==='night';
  const vertex=`
    varying vec3 plan;
    varying vec4 clip;
    void main(){
      plan=position;
      gl_Position=clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const optics=`
    uniform sampler2D field,mirror,mirrorDepth,fish,atlas,caustics;
    uniform mat4 reflectVP,unproject;
    uniform vec4 swimmers[7];
    uniform float seconds,phase,mirrorOn,fishOn;
    varying vec3 plan;
    varying vec4 clip;
    ${host.SerraSurvey.field}
    const vec3 origin=vec3(30.,0.,24.);
    const vec3 sky=vec3(.675,.814,.945);
    float sq(float x){return x*x;}
    float sat(float x){return clamp(x,0.,1.);}
    vec4 f(vec2 p){return texture2D(field,p);}
    // The slope of a smooth random surface. It comes from the exact derivative, so a reflected edge bends and never breaks.
    float swHash(vec2 q){vec3 v=fract(q.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
    vec3 swell(vec2 q){
      vec2 i=floor(q),w=fract(q),u=w*w*w*(w*(w*6.-15.)+10.),d=30.*w*w*(w*(w-2.)+1.);
      float a=swHash(i),b=swHash(i+vec2(1.,0.)),c=swHash(i+vec2(0.,1.)),e=swHash(i+1.);
      float k=a-b-c+e;
      return vec3(d*(vec2(b-a,c-a)+k*u.yx),a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y);
    }
    // Four sizes of ripple, each turned against the last and travelling its own way. The small ones leave with distance.
    vec2 ripples(vec2 p,float t,float fp){
      mat2 r=mat2(.8,.6,-.6,.8),s=mat2(.28,-.96,.96,.28);
      vec2 slope=.0135*swell(p*vec2(.9,1.25)+vec2(-.09,.11)*t).xy;
      slope+=.0125*transpose(r)*swell(r*p*2.5-vec2(.10,.17)*t).xy;
      slope+=.0100*transpose(s)*swell(s*p*6.1+vec2(.31,.24)*t).xy*(1.-smoothstep(.03,.13,fp));
      slope+=.0062*swell(p*14.7-vec2(.52,-.71)*t).xy*(1.-smoothstep(.012,.055,fp));
      slope+=vec2(.004,.006)*cos(dot(p,vec2(3.61,5.75))-.855*t)
         +vec2(-.006,.003)*cos(dot(p,vec2(-6.44,3.18))+1.148*t);
      return slope;
    }
    // The court as the water sees it from the drive, where no mirror is drawn: the glazed walls behind it, the eave over
    // them, the row of standing stones on the far bank and the sky above. Solved, not rendered.
    vec3 courtFromAfar(vec3 at,vec3 ray){
      float tn=ray.z<-.01?(8.1-at.z)/ray.z:99.,te=ray.x>.01?(40.9-at.x)/ray.x:99.;
      float far=clamp(min(tn,te),0.,60.),high=ray.y*far;
      vec3 hit=at+ray*far;
      float along=tn<te?hit.x:hit.z,mull=abs(fract(along/1.88)-.5)*1.88;
      vec3 wall=mix(vec3(.235,.215,.190),vec3(.150,.120,.092),smoothstep(.2,3.1,high));
      wall=mix(wall,vec3(.035,.030,.026),1.-smoothstep(.03,.10,.94-mull));
      vec3 above=mix(vec3(.292,.300,.262),sky,smoothstep(.045,.42,ray.y));
      vec3 c=mix(wall,vec3(.150,.082,.045),smoothstep(3.0,3.12,high));
      c=mix(c,above,smoothstep(3.55,3.75,high));
      if(at.z<24.){
        // Stones stand between the water and the wall, each as tall as its own patch of the noise.
        float near_=min(far,ray.z<-.01?(11.9-at.z)/ray.z:99.),h=ray.y*max(near_,0.);
        vec3 s=at+ray*max(near_,0.);
        vec4 row=f(vec2(s.x*.171+.13,.37));
        float top=.30+2.1*smoothstep(.45,.80,row.g+.18*(f(vec2(s.x*.61,.71)).r-.5));
        vec3 stone=mix(vec3(.085,.088,.090),vec3(.205,.200,.190),f(vec2(s.x*.9,h*.7)).r);
        stone=mix(vec3(.030,.052,.016),stone,smoothstep(.20,.42,h));
        c=mix(stone,c,smoothstep(top-.10,top+.10,h));
      }
      return c;
    }
    vec3 reflectShore(vec3 I,vec3 N,vec3 world,vec2 slope){
      vec3 ray=reflect(I,N),flatRay=reflect(I,vec3(0.,1.,0.));
      vec3 env=mix(vec3(.292,.322,.207),sky,smoothstep(.045,.42,ray.y));
      if(mirrorOn<.5)return courtFromAfar(world+origin,normalize(mix(flatRay,ray,.73)));
      // Walk the bent ray through the reflected picture until it meets something. Reading the distance once, at the
      // unbent pixel, tears every reflected edge into steps. A ray that is followed leaves a smooth wavering line.
      vec4 P=reflectVP*vec4(world,1.),D=reflectVP*vec4(normalize(mix(flatRay,ray,.73)),0.);
      vec2 loc=P.xy/max(.001,P.w)*.5+.5;
      vec4 q=P;
      float t0=.02,t1=38.,short_=1.,over_=1.,was_=P.w;
      for(int i=0;i<11;i++){
        float s=.09*pow(1.83,float(i));
        q=P+D*s;
        vec2 c=q.xy/max(.01,q.w);
        float z=texture2D(mirrorDepth,c*.5+.5).r;
        float w=1./max(1e-5,(unproject*vec4(c,z*2.-1.,1.)).w);
        // (a surface nearer than where this step began was passed behind, not met: the far coping came back as striped islands)
        if(z<.99999&&q.w>w&&w>was_-.06){t1=s;over_=q.w-w;break;}
        t0=s;was_=q.w;short_=z<.99999?abs(w-q.w):4.;
      }
      if(t1<37.)for(int i=0;i<5;i++){
        float s=.5*(t0+t1);
        q=P+D*s;
        vec2 c=q.xy/max(.01,q.w);
        float w=1./max(1e-5,(unproject*vec4(c,texture2D(mirrorDepth,c*.5+.5).r*2.-1.,1.)).w);
        if(q.w>w){t1=s;over_=q.w-w;}else{t0=s;short_=w-q.w;}
      }
      // (halving alone lands on one of a few fixed distances, and a thin coping came back sliced into upright bars)
      if(over_>.30+.05*t1)t1=38.;
      q=P+D*(t1<37.?mix(t0,t1,clamp(short_/max(1e-4,short_+over_),0.,1.)):t1);
      loc=q.xy/max(.01,q.w)*.5+.5;
      vec2 edge=min(loc,1.-loc);
      float valid=smoothstep(.001,.029,min(edge.x,edge.y))*step(.01,q.w);
      vec4 m=texture2D(mirror,loc);
      vec3 light=mix(min(m.rgb,vec3(4.6)),vec3(.276,.229,.138),smoothstep(.2,.98,m.a));
      // Clear sky carries a bright reflection and the lower eaves darken it.
      return mix(env,light,valid);
    }
    // The sun on moving water is thousands of small mirrors, each lit for an instant. Ripples of two to six centimetres
    // tilt the surface by a few degrees. Where they are finer than a pixel the same light spreads into a soft lane.
    vec3 sunlight(vec3 I,vec2 slope,vec2 p,float t,float fp){
      float near=1.-smoothstep(.004,.022,fp);
      vec2 s=(f(p*1.31+vec2(.19,-.13)*t).rg-.5)*.20+(f(p.yx*2.17-vec2(.23,.17)*t).gb-.5)*.17;
      vec3 N=normalize(vec3(-slope.x-s.x*near,1.,-slope.y-s.y*near));
      float a=sat(dot(reflect(I,N),normalize(vec3(1.21,1.02,-.76))));
      float spark=pow(a,2600.)*9.*near+pow(a,240.)*.16*(1.-.7*near);
      // Under the stars the same facets carry the moon, a tenth as bright.
      return ${late?'vec3(.10,.145,.215)':'vec3(1.4,1.02,.60)'}*spark;
    }
    vec2 hash22(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.xx+v.yz)*v.zy);
    }
    // One smooth river cobble per jittered Voronoi cell. The narrow dark
    // gaps continue down into the water, even when the viewer moves.
    vec3 riverBed(vec2 st,float fp){
      vec4 drift_=f(st*.31),lie_=f(st*.83);
      // (stones of one size made a net: the grid is stretched and squeezed from place to place, and silt has settled over some of it)
      vec2 p=st*vec2(12.3,13.9)+.61*f(st*1.6).rg+vec2(5.2,-4.4)*(drift_.rg-.5)+2.1*(lie_.gb-.5),i=floor(p),t=fract(p);
      float d=9.,e=9.;vec2 shift=vec2(0.),rand=vec2(0.);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 u=vec2(float(x),float(y)),r=hash22(i+u);
        vec2 v=t-u-(.10+.80*r);
        float a=dot(v,v)*(.62+.76*r.y);
        if(a<d){e=d;d=a;shift=v;rand=r;}else e=min(e,a);
      }
      float gap=sqrt(e)-sqrt(d),l=smoothstep(.002,.31,gap);
      vec3 c=mix(vec3(.098,.094,.063),vec3(.385,.342,.223),rand.x);
      c=mix(c,vec3(.164,.216,.156),rand.y*.85);
      c*=.39+.74*l+.69*dot(shift,vec2(.854,-.5));
      float silt=smoothstep(.44,.66,lie_.r*.62+drift_.b*.38+.10*(1.-l));
      c=mix(c,vec3(.196,.184,.128)*(.80+.40*f(st*6.1).g+.16*l),silt*.86);
      c*=.78+.44*f(st*4.5).b;
      return mix(c,vec3(.162,.18,.133),smoothstep(.045,.17,fp));
    }
    // Sunlight folded by two differently directed wave trains. Evaluate on
    // the object below the surface, never in screen space.
    float lightNet(vec2 p,float t,float depth){
      vec2 st=p+vec2(.34,-.21)*depth;
      vec2 a=st*.274+vec2(.014,-.019)*t;
      vec2 b=mat2(.8,.6,-.6,.8)*st*.284-vec2(.016,.004)*t;
      vec2 u=(f(a*.703+vec2(.017,.01)*t).rg-.5)*.067;
      float ca=texture2D(caustics,a+u).r;
      float cb=texture2D(caustics,b-u).r;
      return (.574*ca+.407*cb+ca*cb)*(1.-smoothstep(.061,.19,fwidth(st.x)));
    }
  `;
  const fragment=optics+`
    uniform mat4 viewClip;
    // Amplitude and wavelength in metres, angular rate in radians/sec.
    // Use an analytic gradient, with a cutoff in projected pixels.
    vec2 train(vec2 p,vec2 dir,float span,float a,float rate,float t,float fp){
      float k=6.283185/span;
      float visible=1.-smoothstep(.16,.49,fp/span);
      return dir*(a*k*visible*cos(k*dot(p,dir)-rate*t));
    }
    vec2 pondSlope(vec2 p,float t,float fp){
      vec2 wind=vec2(.879,-.477);
      vec2 a=train(p,wind,1.37,.00178,4.91,t,fp);
      a+=train(p,vec2(.316,.949),.812,.00105,6.43,t,fp);
      a+=train(p,vec2(-.642,.767),.446,.000519,8.05,t,fp);
      a+=train(p,vec2(.989,.148),.279,.00029,10.35,t,fp);
      a+=train(p,vec2(.677,-.736),.155,.000161,13.29,t,fp);
      float air=.62+.31*sin(dot(p,vec2(.621,-.331))-t*1.292);
      vec2 r=.34*swell(1.4*p-t*.21*wind).xy+.30*swell(mat2(.8,.6,-.6,.8)*p*3.7+vec2(.21,.28)*t).xy+.2*swell(p.yx*9.1-vec2(.4,.5)*t).xy;
      return a*(.73+.37*air)+r*(.021+.019*air)*(1.-smoothstep(.012,.068,fp));
    }
    // Submerged carp leave a subtle diverging pressure wave. Stroke phase
    // follows the individual tail. The bow disappears ahead of the nose.
    vec2 pressure(vec2 p,vec4 K,float id,float t,float fp){
      vec2 dir=K.zw,perp=vec2(-dir.y,dir.x),v=p-K.xy;
      vec2 q=vec2(dot(v,dir),dot(v,perp));
      float a=clamp(-q.x+.18,0.,1.31);
      float beat=t*(3.21+id*.137)+id*1.86;
      float kick=.027*sin(beat-5.3*a);
      float l=q.y-kick;
      float dist=sqrt(l*l+.0064)-a*.29;
      float envelope=exp(-19.*dist*dist)*smoothstep(.04,.37,a)*(1.-smoothstep(.47,1.31,a));
      float ripple=cos(35.*dist-t*3.03+id)*envelope;
      float speed=.76+.24*sin(t*.76+id*1.23);
      vec2 wake=(dir*.29+perp*l*inversesqrt(l*l+.0064))*ripple;
      vec2 nose=q-vec2(.31,0.);
      vec2 bow=(dir*nose.x+perp*nose.y)*exp(-27.*dot(nose,nose));
      return (.0082*wake+.035*bow)*speed*(1.-smoothstep(.017,.062,fp));
    }
    vec4 refractedFish(vec3 I,vec3 ray,vec3 world){
      vec4 at=viewClip*vec4(world,1.);vec2 uv=.5+.5*at.xy/at.w;
      // Project a change in the ray at a common fish depth. A world X
      // slope must turn on screen when the camera turns around the pond.
      vec3 flatRay=refract(I,vec3(0.,1.,0.),.75019);
      vec2 delta=.246*(ray.xz/max(.39,-ray.y)-flatRay.xz/max(.39,-flatRay.y));
      vec4 d=viewClip*vec4(delta.x,0.,delta.y,0.);
      vec2 offset=(d.xy-(2.*uv-1.)*d.w)*.5/max(.21,at.w);
      vec2 s=uv+offset;
      float inside=step(0.,min(min(s.x,s.y),min(1.-s.x,1.-s.y)));
      return texture2D(fish,s)*inside;
    }
    // A small cross breeze and reflected ripples in the enclosed basin.
    // Only the contact angle bends at the wall, over the last few mm.
    vec2 poolSlope(vec2 p,float t,float fp,out float trim){
      vec2 w=p-vec2(24.2,25.6),e=vec2(13.6,4.8)-w;
      vec2 lip=min(w,e);
      vec2 dir=mix(vec2(1.),vec2(-1.),step(e,w));
      vec2 v=train(w,vec2(.942,-.335),1.152,.00202,6.08,t,fp)
        +train(w,vec2(.739,.674),.692,.00123,8.04,t,fp)
        +train(e,vec2(.889,-.458),.424,.000527,9.668,t,fp);
      float gust=.5+.5*sin(dot(w,vec2(.621,-.331))-t*1.292);
      vec2 chop=ripples(p,t,fp);
      vec2 q=(1.-smoothstep(vec2(.002),vec2(.547),lip));
      v+=q*dir*.006*sin(37.*lip-6.78*t+sin(w.yx*.84));
      vec2 slope=(v+chop*(.318+.173*gust))*(1.-.72*q*q);
      vec2 meniscus=exp(-max(lip,vec2(0.))*212.)*min(1.,.009/max(.001,fp));
      trim=max(meniscus.x,meniscus.y);
      return slope-.083*dir*meniscus;
    }
    // Coordinates relative to the shallow corner, in metres. The ray
    // parameter is vertical depth. Hit is (depth, face axis, level).
    // An oblique ray may cross a riser, then pass above a lower tread.
    // Intersect the solids instead of bisecting a discontinuous height.
    vec3 poolHit(vec2 a,vec2 v){
      vec2 inv=(2.*step(vec2(0.),v)-1.)/max(abs(v),vec2(1e-8));
      // Keep the last fractional metre separate when subtracting an
      // almost coincident far edge. A near-parallel ray magnifies the
      // rounding error of a single large floating point coordinate.
      vec2 far=max(vec2(.4,.2),vec2(14.,5.)-a)-vec2(.4,.2);
      vec2 side=mix(-a,far,step(vec2(0.),v))*inv;
      vec3 hit=vec3(1.32,0.,0.);
      if(side.x<hit.x)hit=vec3(side.x,1.,7.);
      if(side.y<hit.x)hit=vec3(side.y,2.,7.);
      // Four full-width stone treads and two widths on the east seat.
      for(int i=0;i<6;i++){
        float j=float(i);
        vec2 lo=i<4?-a:vec2((12.-a.x)+(i==4?-.38:.11),.55-a.y);
        vec2 hi=i<4?vec2(.36*(j+1.)-a.x,far.y):vec2(far.x,4.25-a.y);
        float down=i<4?.155+.223*j:(i==4?.705:.386);
        vec2 u=lo*inv,w=hi*inv;
        vec2 openAt=min(u,w),closeAt=max(u,w);
        float enter=max(down,max(openAt.x,openAt.y));
        if(enter<hit.x&&enter<=min(closeAt.x,closeAt.y))
          hit=vec3(enter,enter==down?0.:openAt.x>openAt.y?1.:2.,j+1.);
      }
      return hit;
    }
    // Porcelain courses. Each tile has 2.8 mm of joint, plus a narrow
    // eased arris. Integrate the line across the projected footprint.
    float course(float edge,float radius,float width){
      return (1.-smoothstep(max(0.,radius-width),radius+width,edge))*min(1.,radius/max(.00001,width));
    }
    vec3 lining(vec2 uv,vec2 moduleSize,float footprint,float level,vec3 slab){
      vec2 tile=uv/moduleSize;
      vec2 sep=abs(fract(tile+.5)-.5)*moduleSize;
      float dist=min(sep.x,sep.y),blur=max(.00028,footprint*.48);
      float joint=course(dist,.0014,blur);
      float lip=course(dist,.004,blur)-joint;
      vec2 id=floor(tile);
      vec4 flake=f(.34*uv+vec2(.79,.55)*level);
      vec4 inclusion=f(uv*2.54+.034*flake.gr);
      vec4 salt=f(uv*12.5);
      float tone=.99+.287*(flake.r-.5)+.13*(inclusion.r-.5)+.132*(salt.g-.5);
      tone+=.104*(hash22(id+level).y-.5)*(1.-smoothstep(.03,.18,footprint));
      vec3 stone=slab*tone*(1.-.419*joint+.168*lip);
      return stone+vec3(.031,.04,.033)*smoothstep(.65,.87,salt.b+.23*inclusion.g);
    }
    vec3 basin(vec2 p,vec3 I,vec3 N,float fp,float t){
      vec3 ray=refract(I,N,.75019);
      vec2 v=ray.xz/max(.41,-ray.y);
      vec2 near=vec2(24.2,25.6),size=vec2(13.6,4.8);
      vec2 entry=clamp(p-near,vec2(0.),size);
      vec3 hit=poolHit(entry,v);
      float depth=hit.x,axis=hit.y,level=hit.z;
      vec2 h=clamp(entry+depth*v,vec2(0.),size);
      bool tread=level>0.&&level<5.,seat=level==5.||level==6.;
      bool top=axis==0.;
      vec2 uv=top?h:vec2(axis==1.?h.y:h.x,depth);
      vec2 courseSize=top?vec2(.8,.6):vec2(axis==1.?.6:.8,.22);
      if(tread){
        if(top)courseSize.x=.36;
        else {uv.y-=.155;courseSize.y=.223;}
      }
      if(seat){
        if(top)uv=vec2(13.6-h.x,h.y-.55);
        else if(axis==1.)uv.x-=.55;
        courseSize=vec2(top?(level==5.?.49:.745):.74,top?.74:.319);
        if(top&&level==5.)uv.x-=1.49;
        if(!top)uv.y-=.386;
      }
      vec2 edge=min(h,size-h);
      float border=min(edge.x,edge.y);
      float footprint=max(fp,min(max(length(dFdx(uv)),length(dFdy(uv))),fp*6.+.012));
      vec3 tint=vec3(.125,.191,.164);
      if(tread)tint=mix(vec3(.557,.502,.408),vec3(.421,.412,.329),.25*(level-1.));
      if(seat)tint=level==6.?vec3(.427,.434,.345):vec3(.25,.311,.263);
      // A 100 mm porcelain band straddles the surface, in register with
      // the dry face above. Submerged joints reach the corner unbroken.
      if(level==7.){
        courseSize.y=.22;
        if(depth<.22){
          courseSize=vec2(.1,.11);
          tint=vec3(.147,.225,.195);
        }
      }
      vec3 stone=lining(uv,courseSize,footprint,level,tint);
      float ao=1.;
      // Contact below each nosing, including the return of the seat.
      float heel=tread?h.x-.36*(level-1.):seat?(level==5.?12.11-h.x:13.6-h.x):abs(h.x-1.44);
      float tip=tread?.36*level-h.x:seat?(level==5.?h.x-11.62:h.x-12.11):8.;
      float narrow=max(.0002,footprint*.54);
      if(top){
        float b=length(max(abs(h-vec2(12.61,2.4))-vec2(.99,1.85),vec2(0.)));
        float join=min(border,max(heel,0.));
        if(level==0.)join=min(join,b);
        if(seat)tip=min(tip,min(h.y-.55,4.25-h.y));
        ao-=.354*exp(-join*18.)+.164*exp(-join*3.8);
        ao+=.25*course(abs(tip),.009,narrow);
        // Narrow, darker inset along the cut stone edge.
        if(tread||seat)ao-=.236*course(abs(tip-.035),.006,narrow);
      }else{
        float rim=tread?.155+.223*(level-1.):seat?(level==5.?.705:.386):0.;
        ao*=1.-.29*exp(-abs(depth-rim)*24.);
        ao*=1.-.34*exp(-max(0.,1.32-depth)*10.);
        ao*=1.-.26*exp(-max(edge.x,edge.y)*11.);
      }
      // Project the sun up through the water and then continue in air.
      // Read the same occluder field as the adjacent deck. The caustic
      // pattern is continuous as it folds over the steps and returns.
      vec2 aperture=h+vec2(.657,-.413)*depth;
      vec2 room=min(aperture,size-aperture);
      float openSky=smoothstep(.014,.122,min(room.x,room.y));
      vec2 castUV=(aperture+near+vec2(1.21,-.76)*.14-vec2(18.,5.))/29.;
      float block=textureLod(atlas,castUV,1.77+1.45*depth).r*7.08333-.7;
      openSky*=1.-.89*smoothstep(-.106,.17,block);
      float incidence=top?1.:axis==1.?max(0.,-sign(v.x)*.657):max(0.,sign(v.y)*.413);
      float ca=lightNet(aperture+near-vec2(.34,-.21)*depth,t,depth);
      float focus=ca/(.84+.92*ca);
      // The lip casts shade along the sunward side. Preserve a small
      // moving pool of bounced light on shaded walls and risers.
      float sunlight=incidence*(.044+.956*openSky);
      float ambient=top?.48:.39;
      vec3 lit=stone*ao*(ambient+sunlight*(vec3(.62,.558,.46)+focus*vec3(2.681,2.46,1.71)));
      if(!top)lit+=stone*vec3(.216,.315,.244)*focus*ao;
      float dist=depth/max(.41,-ray.y);
      vec3 tr=exp(-vec3(1.503,.916,.891)*dist);
      return mix(vec3(.005,.033,.029),lit,tr);
    }
    void main(){
      vec2 p=plan.xz;
      float delta=surveyFront(plan-vec3(23.9,.05,8.2),phase,53.);
      if(delta>=1.55){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      bool pond=p.y<24.;
      float fp=max(length(dFdx(p)),length(dFdy(p)));
      vec3 world=plan-origin;
      vec3 I=normalize(world-cameraPosition);
      float t=seconds;
      vec2 slope;
      float trim=0.;
      if(pond){
        slope=pondSlope(p,t,fp);
        if(fishOn>.5)for(int j=0;j<7;j++){
          vec4 K=swimmers[j];
          vec2 a=p-K.xy;
          if(dot(a,a)<2.56)slope+=pressure(p,K,float(j),t,fp);
        }
        // Dampen contact with the rock skirt over about two atlas pixels.
        float lip=textureLod(atlas,(p-vec2(18.,5.))/29.,.9).g;
        slope*=1.-.62*smoothstep(.062,.101,lip);
      }else slope=poolSlope(p,t,fp,trim);
      vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
      float facing=sat(dot(-I,N)),F=.021+.979*pow(1.-facing,5.);
      vec3 colour;
      if(pond){
        vec3 refracted=refract(I,N,.75019);
        vec2 travel=refracted.xz/max(.39,-refracted.y);
        vec2 bed=p+travel*.68;
        float ledge=min(length(max(abs(bed-vec2(24.6,17.28))-vec2(1.9,2.69),0.)),abs(bed.y-21.3));
        float shallows=1.-smoothstep(.0,1.53,ledge);
        float floorDepth=.724-.142*shallows+.037*(f(bed*.446).r-.5);
        bed=p+travel*floorDepth;
        float path=floorDepth/max(.41,-refracted.y);
        float sun=lightNet(bed,t,floorDepth);
        float centre=smoothstep(.23,.86,f(bed*.392).g);
        float shade=0.;
        if(fishOn>.5)for(int j=0;j<7;j++){
          vec4 K=swimmers[j];
          vec2 a=bed-K.xy+vec2(.28,-.177);
          if(dot(a,a)>1.1)continue;
          float along=dot(a,K.zw);
          float across=dot(a,vec2(-K.w,K.z));
          shade+=.58*exp(-sq((along-.055)*2.96)-sq(across*6.71));
        }
        float footprint=max(length(dFdx(bed)),length(dFdy(bed)));
        vec3 gravel=riverBed(bed*1.19,footprint)*mix(vec3(.408,.498,.426),vec3(.81,.746,.429),shallows);
        vec3 pathLight=exp(-vec3(2.83,1.52,1.36)*path);
        vec3 deep=vec3(.006,.025,.022);
        colour=mix(deep,gravel*(.57+.375*centre+sun*2.81)*(1.-sat(shade)),pathLight);
        if(fishOn>.5){
          vec4 koi=refractedFish(I,refracted,world);
          if(koi.a>.001){
            // Sample focused light only on the animal. Explicit LOD keeps
            // the edge of a fin independent of the neighbouring clear pixels.
            vec2 focus=(p+travel*.25)*.274+vec2(.014,-.019)*t;
            float ca=textureLod(caustics,focus,clamp(log2(max(.1,fp*70.)),0.,6.)).r;
            // Water between the eye and the back takes some of the colour, and a skin of sky lies over it.
            vec3 body=koi.rgb*(1.012+.39*ca);
            body=mix(body,deep*2.1+gravel*.07,.20*koi.a);
            colour=colour*(1.-koi.a)+body;
          }
        }
      }else colour=basin(p,I,N,fp,t);
      vec2 coord=(p-vec2(18.,5.))/29.;
      float occlusion=texture2D(atlas,coord,1.4).r*7.0833-.7;
      colour*=.51+.49*(1.-smoothstep(.085,.68,occlusion));
      vec3 bank=reflectShore(I,N,world,slope);
      float glint=smoothstep(.2,.72,f(p*.293+vec2(-.017,.021)*t).g);
      float weight=.0204+.9796*pow(1.-facing,5.);
      vec3 result=mix(colour,bank,weight);
      result+=vec3(.016,.012,.005)*glint*F;
      if(!pond)result=mix(result,bank,.16*trim);
      result+=sunlight(I,slope,p,t,fp);
      gl_FragColor=surveySurface(result,delta);
      if(gl_FragColor.a>-.0001)gl_FragColor.a=.004;      // alive, see fx-post
    }`;
  // Focus parallel rays through a periodic wave field. Deposit the energy
  // of every ray into four neighbours. The texture repeats at all borders.
  let cache;
  function focusing(){
    if(cache)return cache;
    const n=512,size=n*n,energy=new Float32Array(size);
    const paths=[[4,6,2.3],[6,-3,1.77],[-3,8,1.39],[-5,-7,1.17],[13,-4,.57],[7,12,.463],[1,-18,.389],[17,13,.201]];
    const sine=Float32Array.from({length:n*2},(_,i)=>Math.sin(i*Math.PI/n));
    const samples=2*n;
    for(let y=0;y<samples;y++)for(let x=0;x<samples;x++){
      let u=x*.5,v=y*.5;
      for(let j=0;j<paths.length;j++){
        const w=paths[j],q=sine[(w[0]*x+w[1]*y+j*j*134)&1023]*w[2]*.398;
        u+=w[0]*q;v+=w[1]*q;
      }
      const i=Math.floor(u),k=Math.floor(v),du=u-i,dv=v-k;
      const l=k&511,h=(k+1)&511,a=i&511,b=(i+1)&511;
      energy[l*n+a]+=(1-du)*(1-dv);energy[l*n+b]+=du*(1-dv);
      energy[h*n+a]+=(1-du)*dv;energy[h*n+b]+=du*dv;
    }
    const data=Uint8Array.from(energy,v=>Math.min(255,Math.max(0,13.5*(v-2.9))));
    const t=new T.DataTexture(data,n,n,T.RedFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
    return cache=t;
  }
  function create(root,low,stock,pondShape){
    // (a carp is a hundred pixels long from the bridge, so its picture has to be as fine as the page's)
    const w=low?1152:2560,h=low?720:1600;
    const rt=new T.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:false,samples:4});
    const U={...stock,caustics:{value:focusing()},swimmers:{value:Array.from({length:7},()=>new T.Vector4())},
      mirrorOn:{value:0},mirror:{value:null},mirrorDepth:{value:null},reflectVP:{value:new T.Matrix4()},unproject:{value:new T.Matrix4()},
      viewClip:{value:new T.Matrix4()},fish:{value:rt.texture},fishOn:{value:0}};
    const mat=new T.ShaderMaterial({name:'S4 | rippled glass',uniforms:U,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
    const water=new T.Group();water.name='P4 · S4 | water';root.add(water);
    const pond=new T.ShapeGeometry(pondShape);
    pond.rotateX(PI2);pond.translate(0,-.14,0);
    const pool=new T.PlaneGeometry(13.6,4.8);pool.rotateX(-PI2);pool.translate(31,-.14,28);
    for(const [g,n] of [[pond,'Koi pond'],[pool,'Stone pool']]){
      const m=new T.Mesh(g,mat);m.name=n;m.renderOrder=4;water.add(m);
    }
    const swimmers=new T.Scene();
    const {school,swim}=host.SerraKoi.create(low,U);
    school.position.set(-30,0,-24);swimmers.add(school);
    const clear=new T.Color(),vp=U.viewClip.value,frustum=new T.Frustum(),lens=new T.PerspectiveCamera(),crop=new T.Matrix4(),corner=new T.Vector4();
    const bounds=new T.Box3(new T.Vector3(-4.2,-.65,-11.8),new T.Vector3(7.33,-.125,-2.5));
    function render(ctx,mirror,enabled){
      const camera=ctx.camera;
      U.mirrorOn.value=enabled?1:0;
      if(enabled){
        U.mirror.value=mirror.rt.texture;U.mirrorDepth.value=mirror.rt.depthTexture;
        U.reflectVP.value.copy(mirror.mat.uniforms.uVP.value);
        U.unproject.value.copy(U.reflectVP.value).invert();
      }
      const r=ctx.renderer;
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      U.fishOn.value=0;
      if(!enabled||!frustum.intersectsBox(bounds)||stock.phase.value<.065)return;
      // The raised north bank and terrace occlude every fish on the pool return.
      if(!host.__cam && mirror.s>3000)return;
      // Frame the pond only, so every pixel of the picture is spent on fish.
      let x0=1,x1=-1,y0=1,y1=-1,whole=false;
      for(let i=0;i<8;i++){
        corner.set(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z,1).applyMatrix4(vp);
        if(corner.w<.05){whole=true;break;}
        x0=Math.min(x0,corner.x/corner.w);x1=Math.max(x1,corner.x/corner.w);
        y0=Math.min(y0,corner.y/corner.w);y1=Math.max(y1,corner.y/corner.w);
      }
      if(whole){x0=y0=-1;x1=y1=1;}
      x0=Math.max(-1,x0-.02);x1=Math.min(1,x1+.02);y0=Math.max(-1,y0-.02);y1=Math.min(1,y1+.02);
      if(x1-x0<.01||y1-y0<.01)return;
      const hw=(x1-x0)/2,hh=(y1-y0)/2;let cx=(x0+x1)/2,cy=(y0+y1)/2;
      // The layered frames nudge the camera by a part of a pixel. Were the fish drawn with that same nudge every layer
      // would sample the same steps on their outline, so their own grid moves as well, by an amount of its own.
      const E=camera.projectionMatrix.elements,jx=E[8],jy=E[9];
      if(jx||jy){const s=jx*9173.7+jy*5381.3;cx+=(s-Math.floor(s)-.5)*2*(hw/w)*1.6;const u=jx*3301.9-jy*7919.1;cy+=(u-Math.floor(u)-.5)*2*(hh/h)*1.6;}
      crop.set(1/hw,0,0,-cx/hw,0,1/hh,0,-cy/hh,0,0,1,0,0,0,0,1);
      lens.projectionMatrix.multiplyMatrices(crop,camera.projectionMatrix);
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
      lens.matrixAutoUpdate=lens.matrixWorldAutoUpdate=false;
      lens.matrixWorld.copy(camera.matrixWorld);lens.matrixWorldInverse.copy(camera.matrixWorldInverse);
      vp.premultiply(crop);
      swim(stock.seconds.value);
      const prev=r.getRenderTarget(),alpha=r.getClearAlpha();r.getClearColor(clear);
      try{
        r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(swimmers,lens);U.fishOn.value=1;
      }finally{r.setClearColor(clear,alpha);r.setRenderTarget(prev)}
    }
    // The fish have a small picture of their own. Draw them once while loading, so the first glimpse costs nothing.
    function warm(r){
      const prev=r.getRenderTarget(),was=[];
      swimmers.traverse(o=>{was.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false});
      r.setRenderTarget(rt);r.render(swimmers,lens);r.setRenderTarget(prev);
      was.forEach(([o,v,c])=>{o.visible=v;o.frustumCulled=c});
    }
    return {water,render,warm};
  }
  const PI2=Math.PI*.5;
  host.SerraBasin={create,vertex,optics,focusing};
})(globalThis);
