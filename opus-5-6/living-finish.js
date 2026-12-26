// The room and all its details share one shader. Field is the foyer's
// seeded 512² mineral field. The remaining fine patterns are evaluated in metres.
(function(host){
  'use strict';
  const T=host.THREE;
  // A single board datum in metres for this room, the kitchen and the
  // lower passage. Each room supplies its own indirect light and edge shade.
  host.SerraCedarCourse=`
    float logSeed(float a){return fract(sin(a*173.181+15.78)*317.285);}
    float fibreBand(float x,float w){
      float blur=max(.0001,fwidth(x)*.7);
      return 1.-smoothstep(max(w-blur,0.),w+blur,abs(x));
    }
    vec3 cedarCourse(vec2 uv,vec3 V,vec3 irradiance){
      const float pitch=.11875;
      float board=(uv.y-17.86)/pitch+.5;
      // Boards come in lengths, each from another part of the tree. The foyer ceiling is laid from the same stock.
      float course=floor(board),run=(uv.x+3.6*logSeed(course+9.))/3.6,seed=logSeed(course*7.31+floor(run)*3.17+1.);
      vec2 q=uv+vec2(seed*6.,seed*2.7);
      float arch=f(q*vec2(.174,.666)).r-.5;
      float lines=f(q*vec2(.363,2.776)).r-.5;
      q.y+=.041*arch+.007*lines;
      float grain=f(q*vec2(.193,5.9)).r;
      float tight=f(q*vec2(.473,16.9)).g;
      float reed=.71+grain*.44+tight*.18+.22*arch+.18*lines;
      float along=uv.x-10.6-logSeed(seed+4.75)*8.8;
      float u=(mod(course,2.)*2.-1.)*(fract(board)-.5)*.42;
      float rings=sqrt(.16+sq(u+.34*arch)+.04*along*along)*19.+.85*lines;
      float fibre=abs(fract(rings+.5)-.5);
      float ringAA=sat(1.-fwidth(rings)*1.5);
      reed*=1.-.143*ringAA*fibreBand(fibre,.074)+.044*ringAA*fibreBand(fibre-.235,.061);
      float rays=abs(fract(q.y*47.+arch*2.4+lines*1.4)-.5);
      reed*=1.-.084*fibreBand(rays,.052)*sat(1.-fwidth(uv.y)*78.);
      reed=mix(reed,.93+.22*(reed-.93),.45)*(1.+.95*boardGrain(vec2(uv.x+31.*seed,uv.y+5.3*seed),seed).x);
      reed*=.80+.42*logSeed(seed*91.7);
      float seam=(fract(board+.5)-.5)*pitch;
      float blur=max(.001,fwidth(uv.y)*.47);
      float joint=(1.-smoothstep(.0005,.0027+blur,abs(seam)))*sat(.0039/blur);
      float butt=min(fract(run),1.-fract(run))*3.6,bw=max(.0009,fwidth(uv.x)*.6);
      joint=max(joint,(1.-smoothstep(.0,.0016+bw,butt))*sat(.0028/bw)*.8);
      float lip=fibreBand(seam-.0032,.0007)*sat(.003/blur);
      float sheen=sq(V.x)*(.61+.69*grain);
      vec3 wood=vec3(.237,.085,.024)*mix(vec3(1.07,.95,.84),vec3(.95,1.04,1.12),logSeed(seed*47.3))*irradiance+vec3(.066,.009,.001)*sheen;
      return wood*reed*(1.-.79*joint+.125*lip);
    }
  `;
  // The cut of a board, for every room. Give metres along the grain and across it. x comes back as light and dark
  // around zero, y as how much summer wood is under the pixel.
  host.SerraTimber=host.SerraGrain+`
    vec3 timber(vec2 uv,float seed,float species){
      vec2 q=uv+vec2(7.13,9.12)*seed;
      vec4 slow=f(q*vec2(.061,.183)),board=f(q*vec2(.2,1.51)),fibre=f(q*vec2(.34,3.96));
      vec2 cut=boardGrain(q,seed);
      float L=.985+(board.r-.5)*.30+(board.g-.5)*.13+(slow.r-.5)*.13+(fibre.g-.5)*.17+cut.x;
      vec3 base=mix(vec3(.451,.218,.129),vec3(.617,.367,.228),species);
      // The summer wood is warmer as well as darker.
      return base*max(L,.05)*mix(vec3(1.),vec3(1.045,.985,.90),cut.y*.8);
    }
  `;
  const vertexShader=`
    attribute vec4 stock;
    varying vec4 tileClip;
    varying vec3 p,n;
    varying vec4 tag;
    void main(){
      p=position;n=normal;tag=stock;
      tileClip=gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `;
  const fragmentShader=`
    varying vec3 p,n;
    varying vec4 tag;
    varying vec4 tileClip;
    uniform float tileGloss;
    uniform sampler2D tileImage,pineInk;
    uniform float progress,landing,kitchen,uDining,cut,seconds;
    ${host.SerraSurvey.field}
    ${host.SerraSurvey.openPlan}
    uniform sampler2D field,visibility,boughs,counterLight,diningLight;
    float hash(float x){return fract(sin(x*43.172+7.)*17512.456);}
    float hash2(vec2 q){return hash(dot(mod(q,218.),vec2(3.544,1.694)));}
    float sat(float a){return clamp(a,0.,1.);}
    float S(float a){return smoothstep(0.,1.,a);}
    float sq(float x){return x*x;}
    vec4 f(vec2 q){return texture2D(field,q);}
    float pool(vec2 q){return exp(-dot(q,q));}
    float band(float x,float w,float s){return 1.-smoothstep(w-s,w+s,abs(x));}
    float aa(float x,float w){
      float s=max(.0002,.625*fwidth(x));
      return (1.-smoothstep(max(w-s,0.),w+s,abs(x)))*min(1.,w/s);
    }
    float distBox(vec2 p,vec2 c,vec2 b){
      vec2 d=abs(p-c)-b;
      return length(max(vec2(0.),d))+min(max(d.x,d.y),0.);
    }
    float ao(float d,float width,float strength){return 1.-strength*exp(-max(d,0.)/width);}
    const vec3 sun=vec3(1.0,.712,.452);
    const vec3 day=vec3(.46,.572,.69);
    float draft(float z){
      return .96+.104*sin(3.64*seconds+3.3*z)+.071*cos(6.93*seconds-9.46*z);
    }
    // Warm southern light is broken by garden foliage and the paired
    // columns. A second source to the north is softer and cooler.
    // The sun is a disc, so a shadow has a soft border as wide as the thing is high. Eight looks around the point, a little
    // blurred each, instead of the bare edge of the map: that one came out hard, with teeth.
    float penumbra(sampler2D map,vec2 uv,float texels){
      vec2 px=texels/vec2(textureSize(map,0));float sum=0.;
      for(int i=0;i<8;i++){
        float a=2.39996*float(i)+.4,r=sqrt((float(i)+.5)*.125);
        sum+=textureLod(map,uv+px*r*vec2(cos(a),sin(a)),1.3).r;
      }
      return sum*.125;
    }
    float sunlines(vec3 pos){
      // Each ray strikes the west limewash or the floor at the same
      // plan coordinate. Keep the light still as the eye moves.
      vec2 q=pos.xz+vec2(-.843,1.012)*pos.y;
      vec4 cloud=f(q*vec2(.365,.535));
      float d=q.x-.342*(q.y-16.)+.027*(cloud.r-.5);
      float b=band(d-9.65,.192,.092)+band(d-10.27,.215,.088)
        +band(d-10.833,.134,.07)+band(d-11.512,.256,.099)
        +band(d-12.308,.224,.107)+band(d-13.056,.135,.108);
      float edge=S((q.y-12.19+1.22*cloud.r)*.72)*S((17.93-q.y)*1.65);
      vec2 uv=(q-vec2(6.9,5.5))/14.5;
      float blocker=texture2D(visibility,uv,1.).r*4.18-.5;
      float shade=S((blocker-pos.y-.034)*10.);
      float sky=.25+.75*S((cloud.r+.17*cloud.g-.325)*3.47);
      return b*edge*sky*(1.-.898*shade);
    }
    float canopyShadow(){
      vec2 uv=(p.zy+vec2(.493,-.647)*(p.x-9.15)-vec2(13.,-1.))/5.;
      float crown=texture2D(visibility,uv,1.).a*2.713;
      float contact=texture2D(visibility,uv,2.63).a*2.713;
      return 1.-.73*S((crown-p.x+8.969)*3.)-.219*S((contact-p.x+8.911)*2.7);
    }
    float smallShadow(){
      vec2 uv=(p.xz+vec2(-.53,.29)*p.y-vec2(11.61,9.51))/6.72;
      float h=texture2D(visibility,uv,1.46).b*1.1916-.5;
      float shadow=S((h-p.y-.013)*21.);
      return 1.-shadow*.42;
    }
    float rimLight(vec3 pos){
      float d=pos.x+.61*pos.z-.43*pos.y;
      return S((pos.x-12.)*.24)*S((14.4-pos.z)*.22)*
        (.33+.65*band(mod(d,1.63)-.81,.565,.137));
    }
    ${host.SerraTimber}
    ${host.SerraRock.glsl}
    ${host.SerraCedarCourse}
    vec3 soffitMetal(vec3 N,vec3 V,float ring){
      float cup=smoothstep(4.,5.8,ring);
      float rim=pow(1.-sat(dot(V,N)),3.);
      float gleam=pow(sat(dot(reflect(-V,N),normalize(vec3(.27,-.79,.51)))),16.);
      vec3 R=reflect(-V,N);
      float bandLight=smoothstep(.28,.97,R.z)*smoothstep(.07,.66,-R.y);
      float bevel=1.-smoothstep(1.,3.5,abs(ring-2.));
      vec3 metal=vec3(.013,.006,.002)+vec3(.094,.039,.012)*(.37*rim+gleam);
      metal+=vec3(.142,.075,.032)*bandLight*bevel;
      return metal+vec3(.154,.045,.011)*cup;
    }
    vec3 cedar(vec3 V){
      if(p.z<8.){
        float edge=min(min(p.x-7.35,9.18-p.x),min(p.z-6.3,7.89-p.z));
        vec3 sky=vec3(.38,.49,.71)*S(p.x-8.);
        return cedarCourse(p.xz,V,vec3(.91,1.03,1.16)+sky)*ao(edge,.125,.39);
      }
      float distanceToWall=min(min(p.x-9.15,20.88-p.x),min(p.z-8.15,16.84-p.z));
      float stack=distBox(p.xz,vec2(9.54,12.5),vec2(.411,2.5));
      float gap=min(distanceToWall,stack);
      float reveal=ao(gap,.184,.396)*ao(gap,.018,.455);
      float sky=exp(-abs(p.z-8.15)*1.31)*band(p.x-15.,5.59,.44);
      float side=exp(-abs(p.x-20.84)*.664);
      float afternoon=pool((p.xz-vec2(10.,15.94))/vec2(2.6,1.086));
      vec3 light=vec3(.894,.982,1.242)+sky*vec3(.891,1.588,2.79)
        +side*vec3(.317,.479,.745)+afternoon*vec3(.58,.81,.935);
      vec2 station=vec2(15.,12.51625)+vec2(3.1,1.9)*
        vec2(clamp(floor((p.x-15.)/3.1+.5),-1.,1.),clamp(floor((p.z-12.51625)/1.9)+.5,-1.5,1.5));
      float rim=length(p.xz-station)-.074;
      reveal*=ao(rim,.009,.226);
      return cedarCourse(p.xz,V,light)*reveal;
    }
    float ridge(float x,float w){
      float d=max(fwidth(x)*.7,.0001);
      return 1.-smoothstep(max(0.,w-d),w+d,abs(x));
    }
    ${host.SerraFoyer.limestone}
    vec3 deckLight(vec3 N,vec3 V,vec3 col){
      // Evaluate both irradiance fields across the opening so the
      // anisotropic texture filters always have a continuous footprint.
      vec3 kitchenFloor=vec3(0.);
      if(p.z<8.48){
        vec3 dryStone=col;
        float island=distBox(p.xz,vec2(14.,4.007),vec2(2.44,.577));
        float falls=distBox(vec2(abs(p.x-14.),p.z),vec2(2.488,4.15),vec2(.032,.77));
        float dining=length(vec2(max(0.,abs(p.x-20.98)-1.91),p.z-4.05))-.64;
        float cab=distBox(p.xz,vec2(9.496,3.312),vec2(.346,2.986));
        float shadow=ao(island,.177,.724)*ao(falls,.064,.802)*ao(dining,.427,.143)*ao(cab,.216,.77)*
          ao(p.z,.181,.615)*ao(min(abs(9.-p.x)+1.3*band(p.z-7.098,.79,.11),25.-p.x),.201,.371);
        float under=band(p.x-17.,6.56,.16);
        float weight=band(abs(p.x-17.027)-6.027,1.149,.219);
        shadow*=1.-under*(1.-ao(p.z-.288,.224,.766));
        shadow*=mix(1.,ao(p.z-.477,.262,.858),weight);
        if(p.x<9.25&&p.z>6.04){
          float end=ao(p.x-7.355,.166,.63);
          // Two 26 mm stops beside each 1.048 m opening. Let light
          // pass through the centre while both feet touch the stone.
          vec2 foot=abs(p.xz-vec2(8.07,7.10));
          float jamb=length(max(vec2(.524-foot.x,abs(foot.y-.9)-.137),vec2(0.)));
          float casing=ao(jamb,.096,.29)*ao(jamb,.013,.51);
          float edge=ao(min(abs(p.z-6.306),abs(p.z-7.891)),.066,.38);
          float underShelf=pool((p.xz-vec2(7.428,7.1))/vec2(.283,.751));
          shadow*=end*mix(casing,edge,smoothstep(8.89,9.11,p.x))*(1.-.348*underShelf);
        }
        vec2 uv=(p.xz-vec2(9.5,1.))/vec2(8.5,7.);
        vec3 hard=texture2D(counterLight,uv).rgb;
        vec3 wide=texture2D(counterLight,uv,2.61).rgb;
        vec3 far=texture2D(counterLight,uv,4.).rgb;
        shadow*=1.-.63*S(2.1*hard.b)-.207*S(7.54*wide.b);
        shadow*=1.-.341*S(wide.g*2.)-.25*S(far.g*3.3);
        shadow*=1.-.237*S(wide.r*1.63);
        float open=1.-S(1.25*penumbra(counterLight,uv,6.)+1.12*wide.r+.414*far.r);
        // Sample both projections on both sides of the aisle. Branching
        // at the edge of a projection makes the derivatives discontinuous.
        {
          vec2 floorUV=(p.xz-vec2(17.45,1.7))/vec2(7.,5.);
          vec3 edge=texture2D(diningLight,floorUV).rgb;
          vec3 soft=texture2D(diningLight,floorUV,2.1).rgb;
          vec3 hazy=texture2D(diningLight,floorUV,4.).rgb;
          float drum=length(vec2(max(0.,abs(abs(p.x-20.98)-1.4)-.131),p.z-4.05))-.312;
          shadow*=ao(drum,.17,.604)*ao(drum,.031,.82);
          shadow*=1.-.623*S(1.59*edge.b)-.224*S(3.794*soft.b);
          shadow*=1.-.085*S(1.35*soft.g)-.19*S(2.*hazy.g);
          shadow*=1.-.103*S(.69*soft.r+.79*hazy.r);
          open*=1.-S(.90*penumbra(diningLight,floorUV,7.)+1.0*soft.r+.412*hazy.r);
        }
        float wells=0.;
        for(int j=-1;j<=1;j++){
          vec2 q=p.xz-vec2(15.5+float(j)*2.,5.5);
          wells+=band(q.x+1.673,.63,.159)*band(q.y-.035,.581,.121);
        }
        vec2 leaves=(p.xz+vec2(1.5,1.83))*.233;
        float tree=texture2D(boughs,vec2(leaves.x+.42,leaves.y*.28+.026),1.34).r;
        float airy=texture2D(boughs,vec2(leaves.x*.636,leaves.y*.297-.211),1.26).r;
        tree*=.173+.827*airy;
        float stripe=band(mod(p.x+p.z*.612,1.64)-.82,.691,.145);
        float haze=exp(-p.z*.47);
        float gloss=.06+.46*pow(sat(1.-V.y),3.);
        float window=band(p.x+p.z*.612-17.027,4.884,.223)*band(p.z,5.,.17)*(.527+.473*stripe);
        float sunlit=(1.84*wells+.769*window)*(.093+.991*tree)*open;
        // The eastern run of the window is veiled, with late slanting
        // light reaching the aisle past the end of the island.
        float diningEnd=S((p.x-15.7)*.56);
        vec2 uv2=(p.xz+vec2(.56,-.171)*p.z)*vec2(.151,.184);
        float lace=texture2D(boughs,uv2,.65).r;
        float beam=band(mod(p.x+.81*p.z,1.641)-.82,.683,.082);
        float angle=band(p.x+.81*p.z-22.12,2.41,.58)+.44*band(p.x+.81*p.z-25.05,.70,.29);
        sunlit+=diningEnd*angle*S((22.19-p.x-.81*p.z)*1.96)*open*(.013+.823*beam)*(.04+.96*lace);
        // Break the edge of the square skylight with a finer projected
        // crown. Keep the bedding visible through even the lightest patches.
        float stripeWest=band(mod(p.x+p.z*.743,1.434)-.718,.588,.094);
        float footLight=S((p.z-4.1)*1.3)*band(p.x-17.861,1.877,.63);
        float dapple=texture2D(boughs,vec2((p.x+.91*p.z)*.235-.174,p.z*.253-.35),.916).r;
        sunlit+=footLight*stripeWest*open*.676*S((lace-.27)*1.52);
        sunlit*=1.-.49*diningEnd*(1.-dapple);
        vec3 c=col*vec3(.89,.87,.90)*(.825+.29*rimLight(p)+.237*haze);
        c+=sun*(.008+.129*haze+gloss*(.141+.457*rimLight(p)));
        c+=sun*.297*pool((p.xz-vec2(8.436,7.034))/vec2(.601,.824));
        float edge=rimLight(p);
        vec3 vc=col*vec3(.936,.986,1.036)*(.889+edge*.36);
        vc+=(pow(sat(1.-V.y),3.)*.78+.081)*(.52*edge+.054)*vec3(.819,.711,.604);
        kitchenFloor=(mix(c*.918,vc,S((p.z-6.37)*.614))+(col+.172)*vec3(1.289,.937,.534)*sunlit)*shadow;
        // Lined curtain opposite the cellar scatters the side light. Ease
        // the same broad pool into the outer edge of the recessed track.
        float threshold=S((p.x-23.414)*1.28);
        float t=p.z-2.54-.48*(p.x-25.);
        float poolLight=exp(-.263*t*t)+.19*exp(-1.30*(p.z-5.53)*(p.z-5.53));
        float penumbra=(p.z-2.89-.23*(p.x-25.))/(.08+.32*abs(p.x-25.));
        kitchenFloor+=vec3(.20,.166,.125)*threshold*poolLight*(1.-.21*exp(-penumbra*penumbra))*shadow;
        if(p.z<7.52)return kitchenFloor;
        col=dryStone;
      }
      float pit=distBox(p.xz,vec2(15.,12.75),vec2(3.,2.25));
      float openSill=band(p.x-15.,2.904,.121);
      float west=min(p.x-9.15,16.85-p.z+openSill*2.);
      float base=distBox(p.xz,vec2(9.56,12.5),vec2(.458,2.47));
      float low=distBox(p.xz,vec2(9.871,12.5),vec2(.62,2.36));
      float shadow=ao(west,.19,.317)*ao(base,.15,.62)*ao(abs(pit),.085,.242)*
        ao(low,.26,.47)*ao(length(p.xz-vec2(10.14,15.95))-.354,.118,.92)*
        ao(length(p.xz-vec2(10.19,8.692))-.161,.086,.9)*
        ao(distBox(p.xz,vec2(9.52,9.35),vec2(.26,.385)),.17,.72);
      float windowLight=rimLight(p);
      vec3 back=vec3(.936,.986,1.036)*(.889+windowLight*.36);
      float light=sunlines(p);
      if(p.z>15.48){
        vec2 q=vec2((p.x-9.26)*.264+.428,(p.z-14.94)*.423+.092);
        float leaf=texture2D(boughs,q,1.).r;
        light+=.475*leaf*S((p.z-15.48)*1.36)*S((14.77-p.x)*.426);
      }
      vec3 c=col*back;
      c+=sun*light*(col*2.76+vec3(.208));
      // Rough, short reflection lobes under the windows and hearth.
      float wet=pow(sat(1.-V.y),3.)*.78+.081;
      float reflected=tileGloss*smoothstep(.006,.009,p.y)*smoothstep(.9,1.,N.y);
      c+=wet*(.52*windowLight+.054)*vec3(.819,.711,.604)*(1.-.44*reflected);
      c+=wet*sun*light*.31;
      c+=vec3(.32,.083,.01)*pool((p.xz-vec2(10.66,12.5))/vec2(1.193,1.058))*draft(p.z-12.5);
      // Contact at the rug and the lamp, including the direction of the light.
      float mat=distBox(p.xz,vec2(19.836,12.42),vec2(.8485,3.335));
      shadow*=ao(mat,.044,.182)*ao(length(p.xz-vec2(20.215,14.972))-.177,.046,.72);
      shadow*=ao(20.88-p.x,.074,.49);
      float vertical=1.-abs(N.y);
      c*=1.-vertical*(.296+.109*sat(-N.x));
      // Keep both sides of the foyer opening equally bright.
      c=mix(c,col*.866,openSill*S((p.z-16.47)*1.887));
      return mix(kitchenFloor,c*shadow,smoothstep(7.63,8.37,p.z));
    }
    vec3 stoneFloor(vec3 N,vec3 V,float part){
      // Roll the surface down the nosing. On the pit lining, the slab
      // continues from the outside edge rather than stretching a texel.
      vec2 uv=p.xz;
      vec2 side=abs(N.x)>abs(N.z)?vec2(sign(N.x),0.):vec2(0.,sign(N.z));
      float level=part>.5?-.203:.009;
      if(abs(N.y)<.72)uv+=side*(level-p.y);
      vec4 a,b,c;
      float joint,fill;
      vec2 gap;
      vec3 base=limestoneBase(uv,a,b,c,joint,gap,fill);
      // Soften high frequency chalk in direct light. The same stone
      // continues across the foyer sill and wraps around both nosings.
      float blend=1.-S((p.z-16.12)/.88);
      vec3 body=vec3(.337,.202,.127)*(.954+.102*a.r+.142*(b.r-.5));
      base=mix(base,body,blend*.39);
      base*=1.-.69*joint;
      base+=vec3(.028,.018,.016)*ridge(min(gap.x,gap.y)-.004,.001);
      vec3 lit=deckLight(N,V,base);
      // Match the polished entry, but spread the reflected energy over
      // the honing marks. The recessed tread lives on a different plane.
      if(tileGloss>.001&&part<.5&&N.y>.94&&p.y>.006){
        vec2 xy=.5+vec2(.5,-.5)*tileClip.xy/tileClip.w;
        vec2 pixels=vec2(textureSize(tileImage,0));
        vec2 scatter=3.4*(a.rg-.5)+.9*(b.rg-.5);
        float tilt=1.-sat(V.y);
        float spread=.55+1.10*sat(V.y)+.30*b.g;
        // A second mip already subtends twice the angle on phones.
        float density=max(pixels.x,pixels.y)/640.;
        spread+=log2(density);
        xy+=density*vec2(1.,-2.42)*scatter/pixels;
        vec3 room=mix(textureLod(tileImage,xy,spread).rgb,
                      textureLod(tileImage,xy,spread+1.45).rgb,.36);
        float value=dot(room,vec3(.213,.715,.072));
        room*=vec3(1.11,.986,.88)/(1.+value*.49);
        float polish=tileGloss*(.058+.405*tilt*tilt)*(.93+.19*(a.g-.5))*(1.-joint);
        polish*=1.-.46*smoothstep(.51,.91,dot(lit,vec3(.213,.715,.072)));
        // Preserve the body colour and the cut grain in strong light.
        room*=1.-.23*smoothstep(.52,1.4,value);
        lit=mix(lit,room,polish);
      }else if(tileGloss>.001&&part>1.5&&N.y>.94){
        // On the lower step, a broad window highlight rather than a
        // second mirror. Test the ray at the 212 mm rise. The brighter
        // half of the lobe sees above the edge, fading towards the wall.
        vec3 R=reflect(-V,N);
        float clearance=(18.-p.x)*R.y-.212*R.x;
        float light=smoothstep(-.105,.163,clearance)*smoothstep(.04,.46,R.x);
        float lobe=(.059+.27*sq(1.-sat(V.y)))*light*tileGloss*(1.-joint);
        lit=mix(lit,vec3(.622,.504,.408),lobe);
      }
      if(p.y<.00899&&p.z>10.3&&p.z<15.2){
        float cover=band(p.z-12.75,1.257,.009)*S((p.x-17.98)*90.);
        float bottom=part>.5?-.415:mix(-.415,-.203,cover);
        lit*=ao(p.y-bottom,.045,.48);
        if(part<.5){
          float recess=length(max(vec2(0.),vec2(18.-p.x,abs(p.z-12.75)-1.257)));
          lit*=ao(recess,.054,.124);
        }
        if(part>.5)lit*=ao(18.-p.x,.038,.49);
        if(part>.5&&part<1.5)lit*=ao(-.239-p.y,.014,.64);
        // A tight moving highlight on the 4 mm chamfer.
        float edge=pow(sat(dot(reflect(-V,N),normalize(vec3(.851,.511,.146)))),12.);
        lit+=vec3(.449,.313,.208)*(.156+edge)*4.*abs(N.y)*(1.-abs(N.y));
      }
      return lit;
    }
    vec3 plaster(vec3 N){
      // Keep the limewash in house coordinates on both sides of the
      // portal. Only the daylight, downlights and occlusion change.
      vec2 uv=vec2(abs(N.x)>.8&&p.z<16.84?p.z:p.x,p.y);
      vec4 q=f(uv*.712);
      float finish=.99+.085*(q.r-.5)+.104*(f(uv*2.36).g-.5)+.085*(q.a-.5);
      float low=ao(p.y,.165,.44),high=ao(4.465-p.y,.161,.354)*ao(4.465-p.y,.012,.38);
      float d=distBox(p.xz,vec2(9.54,12.5),vec2(.411,2.5));
      float corner=abs(N.x)>.8?min(16.844-p.z,p.z-8.152):min(p.x-9.151,20.84-p.x);
      vec3 paint=vec3(${host.SerraSurvey.chalk})*mix(vec3(.922,.81,.687),vec3(.59,.498,.41),sat(p.y*.224));
      vec3 cool=vec3(.073,.111,.116);
      // One plaster return through the kitchen opening. A change of room
      // halfway across its thickness used to split the daylight in two.
      if(abs(p.x-11.)<.001 && p.z>7.849 && p.z<8.153 && N.x>.9){
        float daylight=smoothstep(7.85,8.152,p.z);
        return (paint+cool)*mix(.70,.82,daylight)*low*finish*ao(3.571-p.y,.141,.31);
      }
      if(p.z<8.&&p.x>8.72){
        float reveal=abs(p.z-7.098)-.793;
        float sky=.704+.213*pool((p.xy-vec2(10.3,2.39))/1.84);
        if(abs(N.z)>.8&&p.z<7.47)sky*=.75;
        float trim=ao(reveal,.086,.33);
        if(p.y>3.)trim=mix(trim,1.,S((p.y-3.)*9.));
        float corners=ao(length(p.xz-vec2(9.14,7.856)),.16,.213);
        return (paint+cool)*sky*trim*corners*finish*low*ao(3.58-p.y,.234,.291);
      }
      if(p.z<8.){
        // A shielded line just below the cedar grazes the end wall.
        // Limit the smoked finish and the shelf shadows to this face.
        if(p.x<7.357&&p.x>7.353&&N.x>.94&&abs(p.z-7.1)<.78){
          float z=abs(p.z-7.1),down=max(0.,2.963-p.y);
          float corners=ao(.763-z,.122,.27)*ao(.763-z,.009,.51);
          float edge=ao(2.976-p.y,.016,.27);
          float wash=(.21*exp(-4.51*down)+2.23*exp(-45.*down))*ao(.768-z,.149,.41);
          float sheen=pool((p.zy-vec2(7.05,1.06))/vec2(.491,1.02));
          float artwork=distBox(vec2(z,p.y),vec2(.272,1.69),vec2(.268,.9));
          float castByArt=distBox(vec2(z,p.y),vec2(.268,1.657),vec2(.271,.917));
          float ledge=distBox(vec2(z,p.y),vec2(0.,.606),vec2(.638,.027));
          float under=distBox(vec2(z,p.y),vec2(0.,.508),vec2(.587,.069));
          float dish=pool((p.zy-vec2(6.716,.666))/vec2(.125,.065));
          float shade=ao(artwork,.045,.51)*ao(artwork,.011,.68)*ao(castByArt,.044,.44);
          shade*=ao(ledge,.017,.72)*ao(under,.109,.865)*(1.-.47*dish);
          // Fine lime mottling shares the house datum. A low-albedo
          // pigment holds the foil against the light from the kitchen.
          vec3 base=paint*vec3(.237,.225,.18);
          vec3 bounce=vec3(.027,.018,.007)*sheen+vec3(.004,.006,.008);
          vec3 smoked=base*(.819+.041*sat(1.52-p.y)) + bounce;
          smoked+=wash*vec3(.849,.359,.107);
          float tooth=finish+.152*(q.r-.5)+.118*(f(uv*1.2).a-.5);
          tooth+=.086*(f(uv*3.92).g-.5)+.221*(f(uv*.471).a-.5);
          return smoked*tooth*shade*corners*low*edge;
        }
        return (paint+cool*.33)*(.33+.451*sat(N.x+.5))*low*finish*
          ao(min(abs(p.z-6.29),abs(p.z-7.89)),.137,.28);
      }
      float height=max(.01,4.465-p.y);
      float crossRow=abs(p.x-15.);
      float rowDistance=min(crossRow,abs(crossRow-3.1));
      float nearZ=abs(p.z-12.51625);
      float wallDistance=min(abs(nearZ-.95),abs(nearZ-2.85));
      float beamAxis=abs(N.x)>.8?wallDistance:rowDistance;
      float glow=exp(-sq(beamAxis/(.42+.31*height)))*exp(-height*.865);
      float day=.161*pool((p.xz-vec2(11.39,9.21))/3.1)+.155*S((p.x-15.)*.154);
      vec3 wall=(paint+cool)*(.712+day);
      wall+=vec3(.241,.144,.067)*glow;
      wall+=vec3(.053,.048,.039)*exp(-crossRow*.28);
      float sky=exp(-max(0.,p.z-8.17)*2.)*exp(-abs(4.3-p.y));
      wall+=vec3(.31,.252,.206)*sky;
      float beam=sunlines(p);
      wall+=vec3(1.57,1.14,.74)*beam;
      float kick=exp(-abs(p.z-16.835)*1.38)*band(p.x-10.,1.07,.4);
      wall+=sun*kick*(.164+.307*S(.9-q.r));
      if(p.x<11.&&p.z<10.){
        float logs=distBox(p.zy,vec2(9.351,.714),vec2(.336,.624));
        float shade=pool((p.xy-vec2(10.074,.916))/vec2(.442,.827));
        wall*=mix(1.,ao(logs,.156,.46),sat(N.x));
        wall*=1.-.223*shade*sat(N.z);
      }
      if(p.z>13.&&p.x<11.83){
        float shade=canopyShadow();
        wall*=.565+.435*shade;
        float pattern=1.-texture2D(boughs,vec2(p.z*.362+.311,p.y*.302)).r;
        wall+=sun*shade*exp(-abs(p.z-16.49)*2.1)*S((11.59-p.x)*1.12)*pattern*1.065*pool(vec2(0.,(p.y-1.76)*.631));
      }
      return wall*low*high*ao(corner,.194,.317)*ao(d,.29,.325)*finish;
    }
    vec3 stone(vec3 N,vec3 V,float id){
      // Wrap the bedding planes around the corners, with the first break
      // above the steel return. Keep the long shelf a single cut piece.
      float z=p.z-12.5,dx=abs(z),h=p.y;
      bool shelf=id>1.;
      float run=z+sign(z)*(9.951-p.x)*step(.5,abs(N.z));
      vec2 uv=shelf?p.zx+vec2(0.,h-.438):vec2(run,h);
      float row=floor((h+.012)/1.182);
      float joint=abs(fract((h+.012)/1.182+.5)-.5)*1.182;
      if(!shelf)uv.x+=row*.913;
      vec4 b=f(uv*vec2(.743,2.26));
      float sheen;
      vec3 col=cutStone(vec3(uv,row*3.+step(1.,id)*5.),vec3(.0165,.0165,.0175),vec3(.044,.040,.038),vec3(.36,.335,.30),0.,sheen);
      // Marquina veins are healed cracks. They run one way across the whole wall in long, nearly straight breaks,
      // fork into finer ones, and carry from course to course because the slabs were cut from one block.
      vec2 v=vec2(run,h)*mat2(.86,-.51,.51,.86);
      if(shelf)v=(p.zx+vec2(0.,h-.438))*mat2(.86,-.51,.51,.86)+3.;      // (folded over the front edge: without the height every vein ran straight down it, a row of bars)
      float fp=length(fwidth(v)),veins=0.;
      for(int j=0;j<4;j++){
        float m=float(j),size=j<1?1.05:j<2?.58:j<3?.27:.13;
        vec2 e=v*mat2(1.,.13*m,-.13*m,1.)+vec2(3.1,7.7)*m;
        vec4 n=rkNoise(vec3(e.x*.55/size,e.y*.9,m*5.)),o=rkNoise(vec3(e*vec2(2.6,2.2),9.+m)),tiny=rkFine(vec3(e*23.,2.+m));
        float line=e.x/size+.62*(n.x-.5)+.21*(o.x-.5)+.018*(tiny.x-.5),cell=floor(line);
        float far=abs(fract(line)-.5)*size;
        float pick=rkHash(vec3(cell,m,4.)),gate=smoothstep(.30,.62,rkNoise(vec3(e.y*.75+cell*3.7,cell,m)).x+.35*(pick-.4));
        float w=(j<1?.0030:j<2?.0015:.0007)*(.35+1.5*gate*rkNoise(vec3(e.y*5.,cell,m+3.)).x);
        veins=max(veins,(1.-smoothstep(w*.5,w+.0006+fp*.8,far))*min(1.,2.2*w/fp)*gate*(j<1?1.:j<2?.72:.42)*step(pick,.86));
      }
      // (a vein comes and goes along its length, at one strength it looked drawn on)
      float healed=.10+.46*smoothstep(.36,.70,tmNoise(v*1.9+7.));
      col=mix(col,vec3(.36,.335,.30)*(.78+.4*b.g),veins*healed);
      sheen-=.3*veins*healed;
      vec3 bumped=normalize(N+vec3(.01,1.,.15)*(sheen-.5)*.10);
      float sky=pow(sat(dot(reflect(-V,bumped),normalize(vec3(.63,.46,-.58)))),8.);
      col*=.667+.232*N.x+.403*max(N.y,0.)+.114*sat(N.z);
      col+=vec3(.026,.027,.029)*sky*(.55+.9*sheen);
      float heat=draft(z);
      if(shelf){
        float up=sat(N.y);
        float spill=exp(-abs(p.x-9.951)*5.1)*band(dx,.926,.247)*heat;
        col*=.75+.53*up;
        col+=vec3(.217,.061,.009)*spill*up*(.88+.45*b.r);
        return col*ao(abs(p.x-9.951),.025,.49);
      }
      // A fine dark bed joint and the lipped upper edge of the course.
      col*=1.-.64*aa(joint,.0021);
      col+=vec3(.014,.013,.012)*aa(joint-.0038,.0015);
      float opening=distBox(vec2(z,h),vec2(0.,.805),vec2(1.22,.365));
      float arris=aa(opening-.003,.002);
      col+=vec3(.029,.022,.016)*arris;
      for(int j=-1;j<=1;j++){
        float edge=distBox(p.zy,vec2(12.5+1.314*float(j),2.458),vec2(.615,.970));
        col*=ao(edge,.061,.8);
      }
      col*=ao(4.466-h,.16,.52)*ao(h,.132,.68)*ao(abs(h-.366)-.071,.055,.66);
      col+=vec3(.019,.006,.001)*exp(-abs(opening)*5.12)*band(dx,1.031,.41)*heat;
      return col;
    }

    vec3 painting(vec3 N,vec3 V){
      // One field of gold leaf over all three canvases. The circle and
      // a diagonal sumi stroke run on behind the two narrow shadow gaps.
      vec2 uv=vec2(12.5-p.z,p.y-2.458);
      vec4 a=f(uv*.431),b=f(uv*1.847),c=f(uv*4.5);
      float sunEdge=length(uv-vec2(.898,.914))-1.164+(a.g-.5)*.049+(c.g-.5)*.023;
      float pigment=1.-smoothstep(-.006,.006,sunEdge);
      float broken=.068*a.b+.13*b.b+.114*c.g+.127*c.a;
      vec2 tile=abs(fract(uv*7.42)-.5);
      float seam=aa(max(tile.x,tile.y)-.5,.014);
      float fleck=smoothstep(.402,.545,a.g+.32*(c.g-.5))-.5;
      float foil=aa(abs(a.g+.086*b.g-.52),.011);
      vec2 silver=uv*7.86+vec2(.92,.88)*(a.r-.483);
      silver.x+=.71*silver.y;
      float struck=aa(fract(silver.x)-.46,.015)+aa(fract(-silver.y)-.47,.018);
      foil+=struck*(.21+1.28*(c.g-.33));
      float leaf=.91+.106*(hash2(floor(uv*7.42))-.5)+.624*(broken-.202)-.075*seam+.093*fleck+.26*foil;
      vec3 gold=vec3(.537,.22,.065)*leaf;
      float glint=pool((uv-vec2(-.986,.193))*vec2(.817,1.083));
      gold+=vec3(.439,.255,.097)*glint*(.14+broken+a.b*.47);
      gold*=1.-.16*sat(.43-uv.y);
      vec3 red=vec3(.419,.034,.0099)*(.57+.54*a.r+.39*(b.b-.43)+.097*fleck+.116*foil);
      vec3 col=mix(gold,red,pigment);
      float x=uv.x;
      float y=uv.y+.557-.229*x-.043*sin(x*1.659)-.067*sq(max(0.,x*.72))+.027*(a.r-.42);
      float bristle=f(vec2(.124*x,y*6.6)).g;
      float width=.097+.056*cos(x*1.52)+.141*(a.g-.466)+.145*(bristle-.49);
      float brush=1.-smoothstep(-.008,.009,abs(y)-width);
      float dry=f(vec2(x*.188,y*19.)).g;
      brush*=1.-.91*S((dry-.526)*11.)*S((abs(x)-1.11)*2.);
      brush=max(brush,aa(y+.161+.011*sin(6.*x),.014)*S((bristle-.446)*9.));
      brush=max(brush,aa(y-.153+.014*sin(4.*x),.012)*S((bristle-.482)*9.));
      brush=max(brush,step(.647,b.g)*band(y,.203,.036));
      col=mix(col,vec3(.009,.007,.006)*(.72+b.g+.527*bristle),brush);
      return col*(.413+.587*max(0.,N.x))*(.923+.18*max(0.,N.z));
    }
    vec3 pineLeaf(vec3 N,vec3 V){
      // One sheet datum for both leaves. The gap removes a sliver of
      // the drawing, as it would when mounted on two boards.
      vec2 q=vec2(7.1-p.z,p.y-1.69),uv=q/vec2(1.08,1.8)+.5;
      vec4 pulp=f(.86*q+.54),grain=f(3.37*q),speck=f(11.9*q);
      vec2 wrinkled=q+vec2(.0014,.0021)*(grain.rg-.5)+.0037*(pulp.bg-.5);
      vec2 grid=wrinkled/.093+vec2(.41,.17);
      vec2 cell=floor(grid);
      float plate=hash2(cell)-.5;
      // Overlaps in the hammered metal. Make the scale independent of
      // the paper resolution. Fade out individual seams in long shots.
      vec2 gap=abs(fract(grid+.5)-.5)*.093;
      float span=min(gap.x,gap.y),foot=max(fwidth(q.x),fwidth(q.y));
      float lap=(1.-smoothstep(.0004,.0015+foot*.55,span))*min(1.,.0023/max(.0003,foot));
      float fibre=f(wrinkled*vec2(.83,16.)).g-.5;
      float crackle=(pulp.r-.5)*.38+(grain.g-.5)*.36+(speck.g-.5)*.79+fibre*.36;
      float crack=1.-smoothstep(.009,.088,abs(grain.r-.497));
      float tarnish=S((.46-grain.r+.47*(.5-pulp.r)+.28*(.5-speck.g))*3.);
      float brushed=1.02+.103*plate+crackle-lap*(.18+.42*plate)+.076*crack-.197*tarnish;
      brushed+=lap*.18*smoothstep(.56,.76,speck.g)-.06*S((.29-uv.y)*4.);
      // A broad warm reflection moves over the foil as the visitor
      // crosses the reveal. Lamp position and shadow stay on the wall.
      float rake=1.-sat(dot(V,N));
      vec2 ray=q-vec2(.21,.58)+vec2(-V.z,V.y)*.23+.028*plate;
      float glow=pool(ray/vec2(.231,.293));
      float soft=pool((q-vec2(.09,.48))/vec2(.53,.91));
      vec3 gold=vec3(.302,.145,.062)+vec3(.349,.174,.058)*soft;
      gold+=vec3(.771,.376,.134)*glow*(1.+.68*plate+1.42*crackle);
      gold+=vec3(.058,.036,.019)*(rake+.61*pool((q-vec2(.3,-.7))/.31));
      float edge=min(.54-abs(q.x),.9-abs(q.y));
      gold*=max(.14,brushed)*ao(edge,.10,.36)*ao(edge,.013,.29);
      float ink=texture2D(pineInk,uv+.00092*(grain.rg-.5)).r;
      float bite=ink*(1.-ink);
      ink=sat(ink+bite*(1.88*(speck.a-.5)+.99*(grain.g-.5)+.67*crackle+1.41*(ink-.5)));
      vec3 sumi=vec3(.053,.033,.016)*max(.15,.96+crackle*1.86+.98*(pulp.g-.5));
      // Let the tree remain opaque across the mist at the foot.
      float valley=S((.35-uv.y)*13.)*S((uv.x-.05)*6.)*(1.-smoothstep(.62,.93,ink));
      sumi+=vec3(.074,.065,.045)*valley;
      float bark=S((.51-uv.y)*9.)*sat((.56-uv.x)*3.)*smoothstep(.61,.9,ink);
      sumi+=vec3(.029,.018,.006)*bark*sat(.23+4.8*crackle+2.9*(pulp.r-.5));
      return mix(gold,sumi,1.-pow(1.-ink,1.19))*(.63+.37*max(0.,N.x));
    }
    // Clip the sightline between the physical liner (or coal) and the
    // eye. The two jets occupy only the central 32 cm of a 52 cm recess.
    vec3 flames(vec3 base,vec3 V,float px){
      vec3 q=p-vec3(9.74,.491,12.5);
      vec3 r=vec3(.16,.279,1.072),o=vec3(0.,.279,0.)-q;
      vec3 inv=1./mix(V,vec3(.00001),lessThan(abs(V),vec3(.00001)));
      vec3 lo=o*inv-abs(inv)*r,hi=o*inv+abs(inv)*r;
      float near=max(0.,max(lo.x,max(lo.y,lo.z))),far=min(hi.x,min(hi.y,hi.z));
      if(near>=far)return base;
      int count=int(float(FIRE_STEPS)*clamp((far-near)/.32,.48,2.));
      float ds=(far-near)/float(count);
      float lod=clamp(log2(max(.5,px*572.)),.0,3.7);
      float filterW=.044+min(.153,px*13.);
      float opacity=0.,peak=0.,temp=0.,root=0.;
      for(int i=0;i<count;i++){
        vec3 s=q+V*(far-(float(i)+.5)*ds);
        float h=max(.0,s.y);
        // Hot gas accelerates as it rises. Two independently fed banks,
        // offset 71 mm from centre, share the same low frequency draught.
        float rear=step(s.x,0.);
        float rise=.173*log(1.+h/.173)-.254*seconds;
        vec2 uv=vec2(s.z*.81+rear*.347+s.x*.43,rise*.87+rear*.14);
        vec4 a=textureLod(field,uv,lod)-.5;
        float drift=(.018+h*.742)*a.r;
        vec4 b=textureLod(field,uv*2.28+vec2(drift,a.g*.037),lod+.42)-.5;
        float u=(s.z+drift+h*(.36*b.r+.083*a.g))*(7.73+.87*rear)+14.16+21.64*rear;
        vec2 key=fract((floor(u)+vec2(.37,11.))*vec2(.1031,.1419));
        key*=key+31.153;key=fract(key*(key+key));
        float mid=.304+.392*key.x;
        float side=(fract(u)-mid)/mix(mid,1.-mid,step(mid,fract(u)));
        float depth=(s.x-.071+rear*.142+.013*a.g+h*.19*b.r)*16.4;
        float flowNoise=textureLod(field,vec2(.469*s.z+.073,.057*seconds+.216),lod).r;
        float supply=smoothstep(.27,.584,flowNoise);
        float vig=(.58+.47*supply)*(.75+.64*a.r+.15*b.r+.88*(draft(s.z)-.96));
        float height=(.128+.361*key.y*key.y)*vig;
        float y=h/max(height,.042);
        if(y>1.56)continue;
        // A crease inside the gas gives a bright vein. Let the tips tear
        // off and cool without exposing the edges of the volume.
        float vein=1.-smoothstep(.01,.18,abs(b.r+.19*a.g));
        float gas=.837-.57*y-.24*y*y-length(vec2(side,depth));
        gas+=(.4*b.r+.37*a.g+.221*(vein-.5))*(.31+min(y,1.));
        float slice=smoothstep(-filterW-.106,filterW+.24,gas);
        float edge=band(s.z,.97,.102)*band(s.x,.136,.024)*band(h,.49,.068);
        float weight=(1.-opacity)*(1.-exp(-ds*(12.+17.*supply)*slice*edge));
        float heat=(.43+.69*smoothstep(-.1,.61,gas)+.17*vein+.18*b.g)
          *(.53+.47*smoothstep(.0,.05,h))*(1.-smoothstep(.115,1.244,y+.114*a.r));
        opacity+=weight;
        peak=max(peak,heat*slice*edge);
        temp+=weight*heat;
        root+=weight*band(h,.019,.015)*(1.-vein);
        if(opacity>.989)break;
      }
      float t=mix(temp/max(.001,opacity),peak,.33);
      vec3 gas=mix(vec3(.32,.017,.002),vec3(2.86,.42,.008),smoothstep(.05,.51,t));
      gas=mix(gas,vec3(6.74,1.95,.143),smoothstep(.47,.89,t));
      gas=mix(gas,vec3(12.68,8.21,2.61),smoothstep(.82,1.34,t));
      gas=mix(gas,vec3(.121,.269,.81),.86*smoothstep(.29,.77,root));
      return mix(base,gas,opacity);
    }
    vec3 firebox(vec3 N,vec3 V,float id,bool clinker){
      float z=p.z-12.5,h=p.y-.49;
      vec2 uv=vec2(z,h+p.x*.153);
      vec4 a=f(uv*vec2(.893,.413)),b=f(p.xz*4.+h);
      float heat=draft(z)*band(z,.958,.239)*(.65+.67*a.r);
      float px=max(.0003,length(fwidth(p)));
      vec3 base=vec3(.008,.006,.005)*(.673+.684*a.r);
      if(clinker){
        float coal=(.36+id)*(.26+.72*sat(N.y));
        float fissure=band(b.r-.447,.034,.028)*smoothstep(.28,.6,a.r);
        float glow=heat*(.21+coal)*(.25+.75*band(p.x-9.74,.099,.092))*(.135+fissure*1.2)*(1.-smoothstep(.014,.043,h));
        base+=vec3(.031,.026,.021)*coal*(.37+.84*b.a);
        base+=vec3(1.76,.127,.005)*glow;
      }else{
        float recess=exp(-abs(h-.026)*5.41)*(.58+.84*a.r);
        float spill=id<.5?.29:id<1.5?.116:.031;
        if(id>1.5){
          float coals=band(p.x-9.733,.127,.066)*band(z,.941,.075);
          float lip=.023*pow(1.-sat(dot(V,N)),2.);
          spill+=id<2.5?lip:.89*coals*sat(N.y)*(.58+1.16*b.g);
        }
        float grazing=pow(1.-sat(dot(V,N)),4.);
        base+=vec3(.022,.019,.016)*grazing;
        base+=vec3(.994,.192,.027)*spill*recess*heat*(.83+.38*b.r);
      }
      return flames(base,V,px);
    }


    uniform sampler2D yarn;
    // The contact darkening follows each pillow along both the back and
    // the seat. Use the height to let the shadow fall away above the fill.
    float resting(vec3 xyz,vec2 at,vec2 axis,float halfWidth,float height){
      vec2 d=xyz.xz-at;
      float side=abs(dot(d,axis));
      float depth=dot(d,vec2(-axis.y,axis.x));
      float taper=1.-smoothstep(height-.097,height+.065,xyz.y);
      float cloth=max(0.,side-halfWidth*.66);
      float footprint=pool(vec2(cloth/(halfWidth*.41),depth/.132));
      float contact=pool(vec2(cloth/(halfWidth*.29),depth/.066));
      return 1.-(.475*footprint+.318*contact)*taper;
    }
    float scatterShadow(){
      float shade=1.;
      if(p.x<13.45){
        shade*=resting(p,vec2(12.54,13.966),vec2(.071,-.998),.214,.459);
        shade*=resting(p,vec2(12.55,13.502),vec2(.15,-.989),.207,.452);
        shade*=resting(p,vec2(12.53,12.495),vec2(-.039,-.999),.35,.329);
        shade*=resting(p,vec2(12.55,11.33),vec2(.13,-.991),.225,.48);
        shade*=resting(p,vec2(12.933,11.04),vec2(.981,-.196),.224,.418);
      }else if(p.z<12.75){
        shade*=resting(p,vec2(16.423,11.06),vec2(.981,.193),.248,.52);
        shade*=resting(p,vec2(17.485,11.036),vec2(.999,.048),.234,.47);
      }else{
        shade*=resting(p,vec2(14.624,14.455),vec2(-.99,-.144),.252,.485);
        shade*=resting(p,vec2(16.509,14.46),vec2(-.99,-.141),.226,.46);
      }
      return shade;
    }
    vec3 thread(vec3 N,vec3 V,float id,bool seam){
      vec2 uv=abs(N.y)>.66?p.xz:vec2(p.x*N.z-p.z*N.x,p.y);
      if(abs(N.y)<.66)uv.x=abs(N.z)>.68?p.x:p.z;
      vec2 local=tag.zw;
      bool sofa=p.x>12.&&p.x<18.&&p.z>10.5&&p.z<15.;
      bool loose=sofa&&id>1.;
      // The long outer rails are upholstered in panels, one to a cushion: a sewn seam that pulls the padding down on
      // either side, topstitched, and a border seam just under the top edge.
      float seams=0.,topstitch=0.;
      if(sofa&&!loose&&!seam&&(p.x<12.19||abs(p.z-12.75)>2.07)&&p.y>-.17){
        bool west=p.x<12.19&&abs(p.z-12.75)<2.07;
        float t=west?(p.z-12.75)/.849:(p.x-12.19)/.8194+.5,off=(fract(t)-.5)*(west?.849:.8194),a=abs(off);
        vec3 along=west?vec3(0.,0.,1.):vec3(1.,0.,0.);
        float fw=max(fwidth(p.x)+fwidth(p.z),.0004),up=p.y-.262,fy=max(fwidth(p.y),.0004);
        bool side=abs(N.y)<.5;
        N=normalize(N-along*sign(off)*.62*exp(-a/.010)*(1.-exp(-a/.0015)));
        if(side)N=normalize(N+vec3(0.,1.,0.)*sign(up)*-.40*exp(-abs(up)/.008));
        seams=min(1.,.0024/fw)*(1.-smoothstep(.0012,.0012+fw,a))*.80+.10*exp(-a/.012);
        if(side)seams+=min(1.,.0020/fy)*(1.-smoothstep(.0010,.0010+fy,abs(up)))*.70+.08*exp(-abs(up)/.010);
        float dash=smoothstep(-.1,.35,cos((side?p.y:west?p.x:p.z)*900.))*(1.-smoothstep(.0012,.0035,fw+fy));
        topstitch=dash*(1.-smoothstep(.0007,.0007+fw,abs(a-.0085)));
        if(side){float d2=smoothstep(-.1,.35,cos((west?p.z:p.x)*900.))*(1.-smoothstep(.0012,.0035,fw+fy));topstitch+=d2*(1.-smoothstep(.0007,.0007+fy,abs(up+.0085)));}
      }
      if(loose)uv=local*(id>3.?vec2(.345,.1515):vec2(.23,.22))+vec2(1.31,2.08)*id;
      vec4 grain=f(uv*2.03+id);
      vec4 cloth=texture2D(yarn,uv*16.0256);
      float tone=.97+.21*(grain.g-.5)+.107*(f(uv*6.).r-.5)+.432*(cloth.x-.57)+.192*(cloth.y-.5);
      vec3 color=id<1.?vec3(.076,.082,.091):id<2.?vec3(.492,.368,.275):
                 id<3.?vec3(.933,.799,.664):vec3(.016,.026,.042);
      // A small indigo sashiko motif, lighter on the raised parts.
      vec2 motif=fract(uv*9.73)-.5;
      float x=aa(abs(motif.x)+abs(motif.y)-.295,.012);
      x+=.54*aa(abs(motif.x)-.454,.013)+.54*aa(abs(motif.y)-.454,.013);
      tone+=x*(id<1.?.098:.074);
      float corner=1.-S(min(min(1.-abs(local.x),1.-abs(local.y)),1.)*5.4);
      float pleat=sin(local.x*27.+4.*sin(local.y*5.+id*16.))+.46*sin(local.y*38.+local.x*6.);
      tone+=corner*pleat*(id>1.?.054:.021);
      float direct=max(0.,dot(N,normalize(vec3(.31,.72,-.77))));
      float bounce=max(0.,dot(N,normalize(vec3(-.57,.33,.751))));
      float near=ao(p.y+.418,.148,.858);
      float up=sat(N.y);
      float edge=pow(sat(1.-abs(dot(V,N))),3.25);
      float light=.335+.515*direct+.254*bounce+.184*up;
      light*=1.-.192*corner;
      light*=id>1.?ao(p.y-.012,.044,.448):ao(p.y-.008,.056,.215);
      if(id<1.){
        float back=min(abs(p.z-10.9),abs(p.z-14.60));
        float deck=ao(back-.064,.116,.418)*ao(abs(p.x-12.435)-.094,.15,.427);
        light*=.44+.56*deck;
        if(sofa)light*=scatterShadow();
      }
      // The raised, wandering thread just inside the selvedge catches
      // a cool grazing highlight. Surface local coordinates hold to folds.
      float welt=aa(max(abs(local.x),abs(local.y))-.876,.009);
      if(loose){
        // Double roll just in from the folded binding. Lose the individual
        // stitches at tour distance, keeping the shadow of the seam.
        float selvedge=max(abs(local.x),abs(local.y));
        float seamLine=selvedge-.936;
        float arc=abs(local.x)>abs(local.y)?local.y:local.x;
        float dotted=.45+.55*S(.5+.75*cos(arc*177.));
        dotted=mix(dotted,.725,S(fwidth(arc)*36.));
        tone*=1.-.22*aa(seamLine,.008)-.094*aa(seamLine-.038,.009);
        tone+=.25*aa(seamLine-.018,.007)+.284*dotted*aa(seamLine+.023,.004);
        light*=ao(p.y-.023,.024,.295);
        tone+=.315*(cloth.x-.57)+.22*(cloth.y-.5);
      }else if(sofa){
        float tuck=max(abs(local.x),abs(local.y))-.866;
        tone+=.12*aa(tuck,.005)-.134*aa(tuck+.012,.006);
        tone=tone*(1.-min(seams,.9))+.34*topstitch;
      }else tone+=welt*.153;
      if(sofa){
        vec2 stitch=local*vec2(.39,.34);
        float hem=max(abs(local.x),abs(local.y));
        float axis=abs(local.x)>abs(local.y)?stitch.y:stitch.x;
        float stitchWidth=1.-smoothstep(.002,.006,fwidth(axis));
        float sew=smoothstep(.03,.4,cos(axis*1040.))*stitchWidth;
        if(loose){
          // Two dark yarns in the tan linen, with a denser return at each edge.
          float border=aa(abs(local.x)-.743,.019)+aa(abs(local.x)-.8,.008);
          tone*=1.-border*(id>3.?-.54:id<2.?.42:.17);
          tone+=.08*aa(abs(local.x)-.772,.007);
          tone*=.965+.04*grain.a+.15*sew*aa(hem-.887,.009);
        }else{
          float piping=aa(hem-.927,.013);
          tone*=1.-.221*aa(hem-.945,.012)+(.115+.144*sew)*piping;
          color*=vec3(.916,.984,1.078)*(.954+.082*fract(id*7.4));
        }
      }
      vec3 c=color*(light*tone+.233*edge)*near;
      c+=vec3(.017,.02,.023)*edge;
      c+=sun*(.19*rimLight(p)*direct+.614*sunlines(p))*color;
      return seam?c*.701:c;
    }
    vec3 flax(){
      vec2 uv=p.xz-vec2(15.4,12.75);
      vec4 grain=f(uv*3.84);
      vec4 cloth=texture2D(yarn,uv*8.4);
      vec2 grid=fract(vec2(uv.x+uv.y,uv.x-uv.y)*4.5);
      vec2 q=abs(grid-.5);
      float detail=aa(max(q.x,q.y)-.333,.019)+.8*aa(max(q.x,q.y)-.235,.024);
      // The diamonds stop at the border band. Cut through by the edge they bent down over it and closed into loops.
      if(p.x>18.){vec2 rim=vec2(.8485,3.335)-abs(p.xz-vec2(19.836,12.42));detail*=smoothstep(.052,.060,min(rim.x,rim.y));}
      float tone=.96+.39*(cloth.r-.45)+.161*(grain.g-.5)+.26*(grain.a-.5)-.2*detail;
      float a=distBox(p.xz,vec2(15.395,12.75),vec2(1.134,.657));
      float d=min(min(abs(p.z-11.458),abs(p.z-14.024)),abs(p.x-12.946));
      float low=ao(d,.144,.774)*ao(a,.183,.848)*ao(17.59-p.x,.131,.672);
      if(p.x<18.){
        float border=min(min(p.x-12.,17.61-p.x),2.25-abs(uv.y));
        float mark=aa(border-.081,.006)+.56*aa(border-.102,.003);
        float knot=aa(max(q.x,q.y)-.154,.021);
        tone*=.92-.43*mark+.09*knot+.11*(cloth.g-.48);
        tone*=.98+.035*sin((p.z+p.x)*156.)*(1.-smoothstep(.007,.027,fwidth(uv.y)));
      }
      if(p.x>18.){
        vec2 edge=vec2(.8485,3.335)-abs(p.xz-vec2(19.836,12.42));
        float fell=min(edge.x,edge.y);
        tone*=.88+.12*smoothstep(.013,.034,fell)-.43*aa(fell-.027,.003)
          -.29*aa(fell-.044,.0017);
        tone*=ao(length(p.xz-vec2(20.215,14.972))-.18,.048,.74);
        tone*=ao(length(p.xz-vec2(20.19,11.959))-.205,.062,.73);
      }
      return vec3(.445,.286,.193)*tone*(p.x>18.?(.99-.55*S(texture2D(visibility,(p.xz-vec2(9.,4.8))/vec2(12.,12.5),3.46).g*7.)):low);
    }
    // The same formation field reduces both the reflected and transmitted
    // light. Integrate each paper rib over the width of one screen pixel.
    float binding(float cycle,float radius){
      float span=max(.0001,.53*fwidth(cycle));
      float d=abs(fract(cycle+.5)-.5);
      float mark=1.-smoothstep(max(0.,radius-span),radius+span,d);
      return mix(mark*min(1.,radius/span),radius*2.,smoothstep(.19,.52,span));
    }
    vec3 washi(vec3 N,vec3 V){
      float y=(p.y-.944)/.517;
      float z=2.*y-1.;
      float u=tag.z;
      vec2 q=vec2(1.57*u,p.y);
      vec4 cloud=f(q*.52);
      vec2 strand=q+.009*(cloud.gb-.5);
      float pulp=.58*cloud.g+.42*f(q*2.84).r;
      float silk=f(strand*vec2(1.7,11.)).r;
      float tuft=smoothstep(.62,.84,silk)*.56+.44*f(strand*vec2(7.8,1.4)).g;
      float tr=1.+.78*(.5-pulp)+.34*(.31-tuft);
      float batten=binding(24.*y+.048*(cloud.g-.5),.062);
      float handle=binding(8.*u,.008);
      float overlap=binding(4.*y,.018);
      float view=pow(sat(abs(dot(N,V))),.86);
      float core=exp(-2.64*sq(z+.04))*view;
      float edge=1.-.61*batten-.264*handle-.093*overlap;
      vec3 shade=vec3(.496,.249,.091)*(.62+.38*view);
      vec3 bulb=mix(vec3(.918,.494,.138),vec3(2.53,1.64,.752),core);
      return (shade+bulb*tr)*edge*(.59+.41*band(z,.91,.095));
    }
    vec3 bronzeware(vec3 N,vec3 V,float id){
      vec3 R=reflect(-V,N);
      float rim=pow(1.-sat(dot(N,V)),4.);
      float line=band(R.y-.31-.135*R.x,.061,.053);
      float high=band(R.y-.737,.197,.163);
      vec3 amber=vec3(.739,.389,.157),silver=vec3(.41,.459,.49);
      float patina=1.+.26*(f(p.xy*2.48+p.z).g-.5);
      if(id>4.5){
        vec2 cover=p.xz-vec2(20.23,11.987);
        float groove=aa(cover.x+.088,.0012);
        float deboss=aa(max(abs(cover.x)-.086,abs(cover.y)-.12),.0008);
        float grain=texture2D(yarn,cover*14.).g;
        return vec3(.03,.057,.078)*patina*(.79+.32*N.y+.47*(grain-.5)-.38*groove+.28*deboss)+.019*rim;
      }
      vec3 c=vec3(.014,.011,.01)+vec3(.02,.019,.018)*sat(N.y);
      float streak=.47*line+.253*high+.086*rim;
      if(id<1.5)c=amber*(.37+.15*N.x+.94*streak)+silver*rim*.39;
      else if(id<2.5)c+=amber*(.037+.36*streak)+silver*.11*streak;
      else c+=mix(amber,silver,sat(R.x))*(.112*streak+.049*rim+.05*sat(R.y));
      if(id>3.5&&N.y>.6){
        float d=distBox(p.xz,vec2(20.23,11.987),vec2(.105,.133));
        float r=length(p.xz-vec2(19.997,11.8));
        c*=ao(d,.027,.77)*ao(r-.078,.038,.86);
        c+=silver*.036*band(length(p.xz-vec2(20.19,11.959))-.368,.003,.003);
      }
      return c*patina*ao(p.y-.033,.042,.75);
    }
    vec3 railWood(vec3 N,vec3 V,float id){
      vec2 q=tag.zw;
      vec4 fieldA=f(q*vec2(.418,1.98)+id);
      float ring=q.y*247.+fieldA.g+.73*fieldA.a;
      float late=binding(ring,.106);
      float ray=f(q*vec2(9.42,.62)).g;
      float fibre=f(q*vec2(.73,14.32)+.61*id).r;
      float vessel=smoothstep(.548,.86,fibre)*(1.-smoothstep(.0012,.007,fwidth(q.y)))*smoothstep(.0007,.0026,fwidth(q.y));      // (enlarged at arm's length these were soft smears: there the pores of the board take over)
      vec3 wood=timber(q,id,.6)*vec3(.674,.559,.502);
      wood*=.973-.14*late-.151*vessel+.115*(ray-.46);
      float edge=pow(1.-sat(dot(V,N)),3.);
      float wax=pow(sat(reflect(-V,N).y),7.)*(.073+.04*ray-.04*late-.042*vessel);
      float light=.49+.471*sat(N.y)+.234*sat(N.x)+.171*sat(N.z);
      return (wood*light+vec3(.89,.734,.521)*(wax+.051*edge))*ao(p.y-.0335,.042,.62);
    }
    vec3 sling(vec3 N,vec3 V,float id,bool seam){
      bool back=id>2.;
      bool stool=id>1.5&&!back;
      vec2 m=tag.zw;
      vec2 q=m*(back?vec2(.35,.267):stool?vec2(.358,.2565):vec2(.3465,.3625));
      // Turn the weft down the gusset rather than stretching the final
      // row across its full depth. Fold and stitch still use panel metres.
      vec2 fabric=q;
      vec4 cotton=texture2D(yarn,fabric*16.03);
      vec4 fg=f(fabric*1.47+id);
      float tone=.942+.192*(fg.g-.5)+.244*(cotton.r-.44)+.186*(cotton.g-.47);
      float low=min(1.-abs(m.x),1.-abs(m.y));
      float puck=(.027*sin(m.y*46.+2.*sin(m.x*6.))+.015*sin(m.x*38.+m.y*19.));
      float curve=1.-smoothstep(.0,.231,low);
      tone*=1.+(puck-.103)*curve;
      if(!seam){
        float seamDist=min((1.-abs(m.x))*.35,(1.-abs(m.y))*(back?.267:stool?.2565:.3625))+.027;
        float pitch=(abs(m.x)>abs(m.y)?q.y:q.x)*171.;
        tone+=aa(seamDist-.005,.0013)*(.064+.156*binding(pitch,.335));
        tone-=.25*aa(seamDist,.0021);
      }
      vec3 flax=mix(vec3(.405,.273,.18),vec3(.843,.709,.535),back?.89:.64);
      if(id<.5)flax=vec3(.092,.039,.017);
      float direct=sat(dot(N,normalize(vec3(.7,.78,-.417))));
      float edge=pow(1.-sat(dot(N,V)),3.);
      float key=.291+.436*direct+.31*sat(N.y)+.199*sat(N.z);
      float shade=back?ao(p.y-.428,.064,.74):stool?1.:
        ao(q.y+.276,.099,.68)*ao(.353-abs(q.x),.052,.31);
      return flax*shade*(tone*key+.236*edge+.035)*(seam?.48:1.);
    }

    vec3 logWood(vec3 N,vec3 V,float seed){
      vec2 uv=tag.zw;
      float light=.48+.44*smoothstep(.15,1.54,p.y);
      float tip=sat(sq(N.x));
      if(abs(N.x)>.97){
        // Off-centre pith, slow growth bands, uneven hairline checks and
        // cross-cut saw traces. Keep the grain in the local sawn face.
        vec2 q=uv+vec2(.014*cos(seed*47.),.019*sin(seed*29.));
        vec4 sap=f(uv*3.32+seed),wood=f(uv*9.74+seed);
        float r=length(q),theta=atan(q.y,q.x);
        float curve=r+.00271*(sap.r-.5)+.00047*(wood.g-.5);
        float ring=curve*(206.+154.*seed)+sap.r*.75+seed*41.;
        float late=aa(fract(ring)-.5,.097)*(1.-S(1.5*fwidth(ring)-.16));
        float saw=(f(vec2(uv.x*5.,uv.y*49.+uv.x*13.)).g-.5);
        float split=aa(sin(theta+seed*19.)*r+(sap.r-.5)*.004,.00044)
          *S((r-.012-.025*seed)*128.);
        float star=aa(sin(theta*3.+seed*26.)*r,.00029)*S((wood.r-.49)*13.)*S((r-.029)*96.);
        float bark=band(length(uv)+.006*(sap.g-.5),.055,.003);
        float tone=.91+.367*(sap.r-.5)+.29*(wood.g-.5)+.41*saw-.241*late;
        vec3 cut=mix(vec3(.263,.129,.062),vec3(.585,.373,.186),seed);
        vec3 timber=mix(cut*.481,cut,bark)*tone*(1.-.82*max(split,star));
        float recess=.76+.28*smoothstep(9.771,9.835,p.x);
        float rim=.039*pow(sat(1.-dot(V,N)),2.);
        return (timber*recess+rim)*light*ao(p.y-.0785,.036,.49);
      }
      vec4 rough=f(vec2(uv.x*.74,uv.y*2.72)+seed);
      float grain=uv.y+.019*rough.r+.047*seed;
      vec4 split=f(vec2(uv.x*1.81,grain*8.9));
      float curl=aa(rough.r-.483,.013);
      float shade=.37+.64*(split.r-.45)+.38*rough.b+.19*split.g-.21*curl;
      vec3 bark=mix(vec3(.096,.054,.029),vec3(.228,.13,.067),seed);
      float day=.59+.326*N.y-.175*N.z+.471*tip;
      return bark*shade*light*day*(.42+.58*S((p.x-9.51)*3.24));
    }
    vec3 forged(vec3 N,vec3 V,float id){
      vec3 R=reflect(-V,N);
      float rim=pow(sat(1.-dot(N,V)),4.);
      vec2 axes=abs(N.x)>.6?p.zy:p.xy;
      vec4 fleck=f(axes*vec2(7.16,1.26));
      float east=pow(sat(R.x-.22*R.y),4.);
      float line=smoothstep(.69,.95,-R.z+.38*R.y);
      vec3 oxide=vec3(.019,.017,.015)*(.68+.57*fleck.r);
      vec3 steel=oxide+vec3(.043,.036,.028)*(east+1.24*rim+.264*N.y);
      steel+=vec3(.232,.183,.127)*line*(.34+.5*fleck.g);
      if(id>31.5)steel*=1.76;
      return steel*ao(p.y-.009,.048,.66);
    }
    vec3 umbrella(vec3 N,vec3 V,float id){
      float u=tag.z,t=tag.w;
      float glow=sat(dot(N,normalize(vec3(.67,.79,-.43))));
      float veins=aa(u,.029)+.48*aa(fract(8.*t-1.65*abs(u))-.5,.016);
      float gloss=pow(sat(dot(reflect(-V,N),normalize(vec3(.81,.57,-.21)))),15.);
      vec3 leaf=mix(vec3(.024,.041,.009),vec3(.137,.185,.035),fract(id));
      leaf+=vec3(.051,.057,.014)*veins*S(8.*t);
      leaf*=.64+.42*t-.218*u*u;
      float lift=smoothstep(.68,1.43,p.y);
      return leaf*(.61+.69*glow+.26*lift)+vec3(.077,.087,.041)*gloss;
    }

    // Follow the turning lines on the bowl and the longitudinal bark ridges.
    // All three layers share the same coordinates at the lip and root flare.
    vec3 mapleBase(vec3 N,vec3 V,float k,float id){
      vec2 q=p.xz-vec2(10.142,15.955);
      float d=length(q),upward=sat(N.y);
      vec3 R=reflect(-V,N);
      float rim=pow(1.-sat(dot(V,N)),3.);
      vec4 large=f(q*1.82+p.y),fine=f(q*10.32+p.y*.65);
      if(k<10.5){
        float wheel=binding(p.y*131.+.18*large.r,.118);
        float glaze=.39+.29*large.r+.17*fine.g;
        float lip=aa(p.y-.355,.0032);
        vec3 clay=mix(vec3(.021,.017,.015),vec3(.089,.074,.061),glaze);
        clay*=.95-.146*wheel+.087*upward;
        clay+=vec3(.115,.065,.019)*(lip+.6*aa(p.y-.344,.0009));
        float reflection=band(R.y-.42,.09,.17)*smoothstep(-.48,.61,R.x);
        clay+=vec3(.52,.401,.287)*(.16*reflection+.18*rim);
        return clay*ao(p.y-.009,.073,.87)*ao(.563-d,.012,.09);
      }
      if(k<11.5){
        float close=1.-smoothstep(.71,1.62,p.y);
        vec3 M=N;
        vec3 bark=barkSkin(p,tag.z,tag.w,M,id>16.?id-16.:id,vec3(.062,.036,.022),vec3(.265,.162,.094));
        float key=sat(dot(M,normalize(vec3(.77,.83,-.25))));
        return bark*(.50+.86*key+.10*rim)*ao(p.y-.357,.148,.78)*(id>16.?.72:1.)*(1.-.11*close);
      }
      vec3 moss=mix(vec3(.032,.041,.009),vec3(.151,.18,.04),
          sat(.36*large.g+.59*fine.r+.32*upward));
      float shadow=ao(d-.088,.103,.72)*ao(.504-d,.056,.57);
      vec3 stone=mix(vec3(.063,.048,.038),vec3(.248,.207,.147),fract(id));
      float gravel=min(length(q-vec2(.237,-.248))-.039,
          min(length(q-vec2(-.178,.152))-.031,length(q-vec2(-.312,-.167))-.024));
      shadow*=id<5.?ao(gravel,.035,.77):1.;
      vec3 plant=id>6.?mix(vec3(.104,.152,.011),vec3(.291,.328,.07),fract(id)):id>5.?stone:moss;
      return plant*shadow*(.33+.53*upward)*(.51+.79*fine.g+.18*large.a);
    }
    vec3 leaves(vec3 N,vec3 V,float id){
      if(id>=2.)return umbrella(N,V,id);
      float hue=sat(id+.085*sin(12.*p.x+3.*p.z));
      float sun=sat(dot(N,normalize(vec3(.518,.8,-.31))));
      float light=smoothstep(1.03,2.89,p.y);
      float thin=pow(1.-sat(dot(V,N)),2.);
      vec3 red=mix(vec3(.071,.006,.005),vec3(.472,.051,.012),hue);
      float rib=aa(tag.z-.83,.047)*smoothstep(.1,.83,tag.w);
      float tip=smoothstep(.56,1.,tag.w);
      red=mix(red,vec3(.568,.133,.018),.21*tip+.16*rib);
      return red*(.48+.39*sun+.29*light+.24*thin)*(.76+.24*sat(tag.w));
    }
    // Oak at the three openings. Fold one board coordinate around
    // each stop. Change the long axis at a header, including its underside.
    vec3 lining(vec3 N,vec3 V,float id){
      if(id==19.){
        vec3 soffit=timber(p.zy,.531,.16)*vec3(.425,.404,.242);
        float inner=ao(p.x-7.405,.018,.67);
        return soffit*(.69+.21*abs(N.y))*inner;
      }

      bool head=id>=16.;
      float side=p.z<7.1?1.:-1.;
      float turn=p.x<8.07?side:-side;
      float across=p.x+turn*p.z;
      vec2 q=vec2(p.y,across);
      if(head)q=id==18.?vec2(p.z,p.x+p.y):vec2(p.x,p.z+side*p.y);
      float seed=fract(id*.61803)*4.52;
      vec2 board=q+vec2(seed,-seed);
      vec4 growth=f(board*vec2(.29,1.23));
      float ring=board.y*254.+1.15*growth.g+.71*growth.a;
      float late=binding(ring,.105);
      float resolve=1.-smoothstep(.0012,.006,fwidth(q.y));
      float vessel=smoothstep(.57,.85,f(board*vec2(.64,10.71)).r)*resolve;
      float ray=f(board*vec2(7.37,.87)).g-.5;
      float relief=.16*late+.22*vessel-.12*ray;
      vec3 oak=timber(q*vec2(.87,1.05),seed,.59)*vec3(.563,.48,.366);
      float edge=pow(1.-sat(dot(N,V)),4.);
      float wax=pow(sat(dot(reflect(-V,N),vec3(.75,.592,.293))),8.);
      float light=.547+.184*sat(N.x)+.165*abs(N.z)+.12*sat(N.y);
      light+=.11*pool(vec2((p.x-7.62)*2.67,(p.y-2.19)*.738));
      float gap=min(p.y-.009,2.976-p.y);
      float ambient=ao(gap,.131,.405)*ao(gap,.017,.33);
      ambient*=ao(p.x-7.355,.051,.55);
      vec3 specular=vec3(.94,.717,.464)*(.027*edge+.048*wax);
      return (oak*(1.-relief)*light+specular*(1.-1.53*relief))*ambient;
    }
    vec3 ledge(vec3 N,vec3 V,float id){
      float end=smoothstep(.35,.91,abs(N.z));
      vec2 topGrain=vec2(p.z,p.x+.25*p.y);
      vec2 board=vec2(p.z,p.y+.002*cos(p.z*5.72));
      vec2 uv=mix(board,topGrain,smoothstep(.26,.71,abs(N.y)));
      vec3 core=timber(uv*vec2(.976,1.093),.187,.113);
      vec4 grain=f(uv*vec2(.264,3.4));
      float stripe=uv.y*278.+1.4*grain.r+.62*grain.a;
      float line=binding(stripe,.12);
      float vessel=f(uv*vec2(.89,11.4)).g-.5;
      float pore=binding(stripe*1.62+4.*vessel,.085)*(1.-S(270.*fwidth(uv.y)));
      float flash=pool(vec2((p.z-7.245)*2.83,(p.x-7.523)*11.71));
      vec2 cut=vec2(p.x-7.433,(p.y-.486)*1.37);
      float rings=length(cut)*216.+1.81*f(cut*vec2(1.619,2.36)).g;
      float endgrain=binding(rings,.173);
      float mark=1.+.578*vessel+.376*(grain.g-.5)-.381*line-.32*pore;
      mark=mix(mark,.71+.25*vessel-.23*endgrain,end);
      float top=max(0.,N.y),side=max(0.,N.x);
      float light=.173+.701*top+.350*side+.132*abs(N.z);
      float face=id<20.5?1.:.476;
      vec3 wood=core*vec3(.315,.302,.268)*light*mark*face*(.87+.39*flash);
      float edge=pow(sat(1.-dot(N,V)),4.);
      vec3 reflected=reflect(-V,N);
      float polish=pow(sat(dot(reflected,normalize(vec3(-.47,.832,-.29)))),9.);
      float wear=smoothstep(7.615,7.625,p.x)*smoothstep(.623,.635,p.y);
      wood+=vec3(.141,.099,.043)*(.73*edge+.62*polish+.454*wear)*face*mark;
      vec2 fromFoot=p.xz-vec2(7.495,6.713);
      float bowl=length(fromFoot)-.048;
      float shadow=ao(bowl,.025,.736)*ao(bowl,.004,.923);
      shadow*=1.-.74*pool((fromFoot+vec2(.031,.024))/vec2(.11,.13));
      float contact=ao(p.x-7.355,.036,.617)*ao(p.x-7.363,.014,.71);
      return wood*mix(1.,shadow,top)*contact;
    }
    vec3 teaBowl(vec3 N,vec3 V){
      vec3 q=p-vec3(7.495,.635,6.713);
      float r=max(.00001,length(q.xz)),height=q.y;
      float outward=dot(N.xz,q.xz)/r,inside=smoothstep(.07,.49,-outward);
      float well=inside*S((.079-height)*15.4)+S((.09-r)*15.)*sat(N.y);
      // Fine iron specks below a translucent dark umber glaze.
      vec2 plane=q.xz*2.82+q.y*vec2(.14,.71);
      vec4 fleck=f(plane*4.43),glaze=f(plane*.649);
      float iron=smoothstep(.537,.759,fleck.g);
      float lift=height*1.244+.00074*(fleck.g-.5)+.0014*(glaze.a-.5);
      float thrown=aa(fract(lift*121.)-.5,.17)*(1.-S(fwidth(height)*122.));
      float foot=1.-smoothstep(.003,.011,height+.0012*(glaze.r-.5));
      float lip=smoothstep(.089,.096,lift+.0028*(glaze.r-.5));
      vec3 basis=vec3(.033,.023,.017)*(1.+.42*(glaze.r-.5)+.47*(fleck.a-.5)-.144*thrown);
      basis+=vec3(.171,.116,.061)*iron*(.815+.52*lip);
      basis=mix(basis,vec3(.131,.075,.036),.54*foot);
      basis+=vec3(.106,.064,.034)*(1.+.75*(glaze.g-.5))*lip;
      vec3 M=normalize(N+.168*(fleck.rgb-.5)+vec3(0.,.048*(thrown-.45),0.));
      vec3 R=reflect(-V,M);
      // Long cove reflection, two passage highlights and the round
      // glancing edge. The innermost glaze is shaded under the lip.
      float bar=pool((R.xy-vec2(-.066,.967))/vec2(.244,.221))*band(R.z,.573,.31);
      float opening=pool((R.xy-vec2(.552,.246))/vec2(.27,.37));
      float glint=pow(sat(1.-abs(dot(M,V))),3.);
      vec3 light=vec3(.293+.694*sat(N.y)+.322*sat(N.x));
      light+=vec3(.18,.11,.05)*sat(-N.z);
      vec3 shine=vec3(1.,.793,.64)*(.204*bar+.099*opening+.086*glint);
      shine*=.78+.37*glaze.g+.33*(fleck.g-.5);
      return (basis*light+shine*(1.-.83*foot))*(1.-.51*sat(well))*ao(height,.016,.603);
    }

    vec3 furnitureWood(vec3 N,vec3 V,float id){
      if(id>=20.&&p.x<7.65&&p.z<8.15)return ledge(N,V,id);
      if(id>=10.&&p.x<9.16&&p.z<8.15)return lining(N,V,id);
      vec2 uv=abs(N.y)>.42?p.xz:(abs(N.x)<.55?p.xy:p.zy);
      if(id>2.9)uv=uv.yx;
      if(id>4.){
        float back=S((p.z-4.5)*12.);
        vec3 joinery=timber(uv*vec2(1.1,.825),id,.807);
        float glow=.46+.24*sat((p.x-11.)/6.)+.09*sin(p.x*3.);
        float corner=band(p.y-.881,.04,.072);
        float shadow=1.-.24*band(p.x-14.,2.41,.087)*corner;
        for(int j=-1;j<=1;j++){
          vec2 q=vec2((p.x-14.-float(j)*1.53)+.154*(p.y-.56),p.y-.495);
          shadow*=1.-.42*pool(q/vec2(.247,.274))*back;
        }
        return joinery*glow*shadow*ao(p.y,.142,.32);
      }
      if(p.z<6.)return timber(uv,id,.52)*(.368+.324*sat(N.y)+.104*N.z);
      vec3 c=timber(uv,id,.757)*vec3(.865,.742,.759);
      if(abs(id-.34)<.02&&N.y>.42){
        float plank=floor((p.z-12.083)*5.24);
        float joint=aa(abs(fract((p.z-12.083)*5.24+.5)-.5),.009);
        c=timber(uv,.34+.33*plank,.875)*vec3(.948,.853,.792)*(.959+.081*hash(plank)-.22*joint);
        float b=distBox(p.xz,vec2(14.864,12.731),vec2(.349,.315));
        float book=distBox(p.xz,vec2(15.976,12.784),vec2(.173,.211));
        c*=ao(b,.042,.742)*ao(book,.036,.707)*ao(length(p.xz-vec2(15.498,12.508))-.112,.086,.778);
      }
      if(abs(id-.34)<.02&&abs(N.x)>.65){
        vec2 cut=p.zy-vec2(12.5,-.42);
        float lengths=length(cut*vec2(.73,1.16))+.013*f(cut*.53).r;
        float ring=binding(lengths*113.,.084);
        c*=.936+.116*f(cut*1.3).g-.19*ring;
      }
      if(id>=1.99&&id<=2.7)c*=vec3(.557,.459,.382);
      c*=.638+.293*max(0.,N.x)+.534*max(0.,N.y)+.07*max(0.,N.z);
      c+=vec3(.057,.051,.038)*pow(sat(1.-dot(N,V)),3.);
      return c*ao(p.y+.436,.101,.743);
    }
    // The top volume is bound in unbleached linen. Draw the mountain
    // contours and red seal in book space, clear of the spine and page edges.
    vec3 salonBook(vec3 N,float id){
      vec2 q=p.xz-vec2(15.976,12.784);
      float a=id>1.5?.082:-.052;
      q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
      vec3 color=vec3(.74,.626,.479);
      if(id<.5){
        float sheets=binding(p.y*514.,.095);
        float groups=binding(p.y*157.,.073);
        return color*(.69-.165*sheets-.09*groups+.053*f(p.xy*.94+p.z).r);
      }
      else if(id<1.5)color=vec3(.069,.112,.126);
      else if(id>2.5)color=vec3(.356,.046,.017);
      else if(N.y>.71&&p.y>.024){
        float ridge=q.x+.021*sin(q.y*33.+q.x*21.)+.009*cos(q.y*71.-q.x*19.);
        float ink=binding(ridge*103.,.117)*band(q.y,.143,.007)*band(ridge+.023,.042,.014);
        float seal=band(length(q-vec2(-.087,.041)),.03,.0014);
        color=mix(color,vec3(.078,.093,.095),.92*ink);
        color=mix(color,vec3(.477,.065,.018),seal);
      }
      return color*(.64+.31*sat(N.y)+.26*(texture2D(yarn,q*11.).r-.5));
    }
    vec3 porcelain(vec3 N,vec3 V,float k,float id){
      if(id==31.&&p.x<7.65&&p.z<8.15)return teaBowl(N,V);
      vec3 r=reflect(-V,N);
      float glint=sq(sat(r.y*.319-r.z*.625+.499*r.x));
      float side=pow(1.-abs(dot(N,V)),3.);
      float lighting=.44+.5*max(0.,N.y)+.41*max(0.,dot(N,normalize(vec3(.54,.54,-.86))));
      vec3 clay=k<10.5?vec3(.053,.043,.037):k<15.5?vec3(.944,.766,.56):vec3(.038,.014,.004);
      if(id>.54&&id<.56&&k<10.5){
        vec2 dotUV=tag.zw*vec2(61.,23.);
        dotUV.x+=.5*mod(floor(dotUV.y),2.);
        vec2 local=fract(dotUV)-.5;
        float stud=1.-smoothstep(.2,.45,length(local));
        clay*=1.+stud*(.45+local.y*2.)*(1.-S(fwidth(dotUV.y)-.3));
      }else if(p.x>13.&&k<10.5)clay*=.651;
      vec3 base=clay*lighting*(.893+.25*f(p.xy*4.+p.z*.64).g);
      base+=vec3(.197,.142,.095)*glint*glint*(.69+.312*id)+.114*side;
      if(k>14.5&&p.x>19.8&&p.x<20.1&&abs(p.z-11.8)<.1){
        float d=length(p.xz-vec2(19.997,11.8));
        float sky=band(r.z+.09,.31,.12)*band(r.x-.43,.52,.09);
        if(k>15.5){
          float lip=aa(d-.046,.0011);
          base+=vec3(.254,.163,.073)*pow(sat(r.y),4.)+.15*sky+.28*lip;
          base*=ao(.048-d,.006,.56);
        }else{
          float wheel=sin(p.y*747.+f(p.xz*8.).g);
          float foot=p.y<.5?ao(d-.033,.023,.67):1.;
          base*=foot*(.96+.03*wheel-.47*aa(p.y-.565,.0014));
          base+=vec3(.17,.15,.128)*sky;
        }
      }
      else if(k>15.5){
        float radius=length(vec2(p.x-15.013,abs(p.z-12.731)-.11));
        float edge=aa(radius-.059,.0012);
        float sky=band(r.z-.38,.076,.021)*band(r.x,.74,.15);
        base+=vec3(.386,.242,.112)*(.41*pow(sat(r.y),4.)+.51*sky+.55*edge);
        base*=ao(.059-radius,.0045,.67);
      }
      if(k>14.5&&k<15.5&&p.x>14.8&&p.x<15.2){
        float rim=aa(p.y-.062,.0016);
        base*=vec3(.89,.956,.976)*(.95+.096*f(p.xy*7.+p.z).r-.49*rim);
        base+=vec3(.21,.182,.147)*band(r.z-.48,.094,.023)*sat(r.y);
        float poolEdge=abs(length(vec2(p.x-15.013,abs(p.z-12.731)-.11))-.057);
        base*=1.-.18*rim-.24*band(p.y-.041,.011,.006)*band(poolEdge,.003,.002);
      }
      if(p.z<9.&&p.x>9.9&&p.x<10.5&&k<10.5){
        float rib=sin(641.*p.y+1.32*f(p.xz*4.).r);
        vec4 grit=f(vec2(p.x+p.z,p.y)*4.71);
        float rim=aa(p.y-.315,.0023);
        base*=.87+.36*grit.g+.08*rib*(1.-S(232.*fwidth(p.y)));
        base+=vec3(.098,.082,.041)*rim;
        return base*ao(p.y-.009,.034,.83);
      }
      if(k<10.5&&abs(id-.24)<.01){
        vec2 q=p.xz-vec2(14.864,12.731);
        float cup=length(vec2(q.x-.149,abs(q.y)-.11));
        float trayShadow=ao(cup-.04,.018,.8)*ao(length(q+vec2(.128,-.011))-.094,.022,.89);
        // Soft lacquer reflection over an inset brass line on the tray.
        float edge=distBox(q,vec2(0.),vec2(.32,.284));
        vec3 lacquer=vec3(.03,.023,.018)*(.6+.48*sat(r.x+r.y));
        float lip=.53*aa(edge,.00088)*sat(N.y);
        base=(base+lacquer+vec3(.232,.136,.053)*lip)*trayShadow;
      }
      return base*ao(p.y+.038,.047,.78);
    }
    vec3 sheer(vec3 N,vec3 V){
      vec2 uv=tag.zw;
      // Two layers of canopy at different depths. Keep their parallax
      // behind the actual pleats, with a warm low garden below the leaves.
      vec2 q=p.xy-V.xy*.478;
      vec4 l=f(q*.249);
      float crest=sat((p.z-.218)*9.36);
      float fold=.294+.29*N.x+.363*N.z+.378*crest;
      float stripe=band(mod(p.x-10.5+.8125,1.625)-.8125,.05,.033);
      vec2 behind=vec2((q.x-10.4)*.178,q.y*.251+.018);
      float branch=texture2D(boughs,behind,2.3).r;
      vec2 deep=(p.xy-V.xy*.929)*vec2(.197,.329)+vec2(.327,-.078);
      float gauze=texture2D(boughs,deep,1.9).r;
      float glow=texture2D(boughs,deep*vec2(.67,.696)+vec2(.036,.117),2.6).r;
      // Openings between three staggered canopies. The far one is a
      // denser deciduous crown, picked out against the pale morning sky.
      // Everything beyond the cloth is out of focus. A crease of light finer than a hand reads as a stain in the linen.
      float crown=texture2D(field,(q+vec2(0.,.39))*.69,3.1).r;
      float scatter=texture2D(field,q*1.489,4.).g;
      float canopy=S((crown+.466*scatter-.55)*3.1)*S((q.y-.214)*1.541);
      float leaf=(.53+.47*glow)*(.373+.627*gauze)*(.32+.68*branch);
      leaf*=1.-.36*canopy;
      leaf=mix(leaf,.44,.42);
      float grid=texture2D(yarn,uv/.0624).r;
      float depth=.602+.386*crest-.178*sq(N.x);
      vec3 light=vec3(2.365,1.81,1.128);
      vec3 ground=mix(vec3(.134,.131,.056),vec3(.591,.578,.258),S((l.r-.382)*4.));
      ground+=.41*S((l.g-.37)*3.11)*band(q.y-.213,.062,.27);
      vec3 filtered=mix(ground,light*(leaf+.073),S((q.y-.19+.282*l.g)*2.08));
      filtered+=vec3(.322,.244,.046)*canopy*gauze;
      vec3 c=(vec3(1.123,.921,.733)*fold*.353+filtered*(1.-.48*stripe))*depth;
      float mullion=band(mod(p.x-10.5+.8125,1.625)-.8125,.026,.017);
      c*=1.-.192*mullion;
      c*=.76+.26*S((crest+.049)*1.352)+.105*grid;
      c+=vec3(.137,.166,.069)*S((l.r-.547)*7.)*crest;
      c*=.759+.179*S(uv.y*.622)+.154*grid;
      c*=ao(3.56-p.y,.114,.436)*ao(p.y,.052,.38);
      c*=1.-.296*band(uv.y-.064,.029,.006);
      float eastEnd=S((p.x-15.56)*.29);
      // The last two bays look through the foliage to the warmer top of the garden.
      vec2 garden=vec2(.07+.166*(q.x-16.),q.y*.33-.009);
      float sprig=texture2D(boughs,garden,2.2).r;
      float along=S((p.x-16.)*.18)*S((p.y-.91)*.84);
      c*=1.-.164*along*(1.-sprig);
      c+=vec3(.128,.105,.068)*along*sprig;
      float reed=band(mod(p.x-.051,1.64)-.82,.022,.013);
      c*=1.-.221*reed*eastEnd;
      c*=mix(vec3(1.),vec3(1.012,.846,.733)*(.825+.26*leaf),eastEnd);
      // The trees have a different parallax from the folded gauze.
      // Filter a distant sunbreak across the twill, not across the pane.
      vec2 twigs=p.xy-V.xy*((p.z+.835)/max(.32,V.z));
      float tips=texture2D(boughs,twigs*vec2(.103,.184)+vec2(.37,.288),2.4).r;
      vec4 lightGap=texture2D(field,twigs*.402,3.2);
      vec4 dapple=texture2D(field,twigs*.772+vec2(.44,.77),4.);
      float leaves=lightGap.g+.61*dapple.g+.52*lightGap.r;
      // The gaps between far leaves are small pictures of the sun: soft discs that run together, never torn white scraps.
      float flecks=mix(.60,S((leaves-.93)*2.1),.17);
      float upper=S((p.y-.853)*.694);
      float header=S((p.y-2.237)*1.08);
      float holes=mix(.55,S((dapple.g+.612*lightGap.g-.70)*2.2),.15);
      float veil=.134+.645*tips+.221*sprig;
      c*=mix(vec3(1.207,1.105,1.062),vec3(.655,.535,.452),upper)*(.785+.265*veil);
      c*=1.-.293*header*(1.-.477*flecks);
      float sunspots=depth*(.112+.888*upper)*(.135+.865*veil)*(.289+.711*leaf);
      c+=vec3(1.755,1.143,.521)*sunspots*(flecks*.300+holes*.400);
      c*=ao(3.558-p.y,.257,.536);
      float gap=min(p.x-${host.SerraSurvey.diningDrapes[0][1]},${host.SerraSurvey.diningDrapes[1][0]}-p.x);
      return c*mix(.757,1.,S((gap+.186)*1.73));
    }
    vec3 glazingBar(vec3 N,vec3 V,float id){
      // A bead at the glass, two pressure caps and a wool-black seal.
      bool rail=p.y<.052||p.y>4.448;
      vec2 q=rail?p.zy:p.yz;
      if(id>6.5)return vec3(.0065,.0062,.0057);
      float fw=max(fwidth(q.x),fwidth(q.y));
      vec4 smear=f(q*vec2(2.61,17.81));
      vec4 stroke=f(q*vec2(3.24,136.));
      float brush=(stroke.r-.5)*(1.-smoothstep(.17,.84,fw*136.));
      float rough=clamp(.237+.14*(smear.g-.41)+.39*brush+.063*id/6.,.12,.61);
      vec3 R=reflect(-V,N);
      float fres=pow(1.-sat(dot(V,N)),5.);
      vec3 bronze=mix(vec3(.892,.697,.384),vec3(1.),fres);
      float band=abs(R.y-.265-.14*R.x);
      float clerestory=1.-smoothstep(.074,.09+.79*rough,band);
      float overhead=1.-smoothstep(.16,.26+.57*rough,abs(R.y-.703));
      float outside=S((R.x+.3)*1.46);
      float g=pow(sat(1.-abs(N.x)),2.);
      vec3 room=vec3(.068,.049,.032)+vec3(.18,.163,.149)*clerestory;
      room+=vec3(.391,.252,.141)*overhead;
      room+=outside*vec3(.521,.636,.754)*(.5+.41*R.y);
      room+=vec3(.19,.123,.074)*g;
      room*=1.-rough*.53+.26*(smear.r-.5);
      float clean=smoothstep(.03,.53,1.-max(abs(N.x),abs(N.z)));
      float oxide=mix(.201,.629,clean);
      oxide*=.66+.34*smoothstep(.0,.31,min(p.y,4.5-p.y));
      return room*bronze*oxide*(id>5.5?.48:1.);
    }
    vec3 viewAbove(vec2 q){
      vec2 uv=vec2(q.x*.191,q.y*.29-.762);
      vec3 sky=vec3(1.71,2.01,2.27);
      float farleaf=texture2D(boughs,uv+vec2(.41,-.09),1.37).r;
      float leaf=texture2D(boughs,uv).r;
      return mix(vec3(.086,.082,.033),sky*(.34+.66*farleaf),leaf);
    }
    void main(){
      if(p.y>cut||(tag.x==25.&&tag.y==8.))discard;
      // On the overhead sheet only depth and normals contribute to
      // the ink pass. No textile, light-map or timber work is visible yet.
      if(max(progress,kitchen)<=0.){
        gl_FragColor=vec4(0.,0.,0.,1.);
        return;
      }
      vec3 N=normalize(n),V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      float k=tag.x,id=tag.y;
      if(dot(N,V)<0.)N=-N;
      vec3 c=vec3(0.);
      bool bay=p.x>18.88&&p.x<20.74&&p.z>9.04&&p.z<15.8&&p.y<1.51;
      if(bay&&k==22.)c=washi(N,V);
      else if(bay&&k==7.)c=railWood(N,V,id);
      else if(bay&&k==5.)c=bronzeware(N,V,id);
      else if(bay&&k==16.)c=vec3(.72,.566,.384)*(.74-.19*binding(p.y*665.,.12));
      else if(bay&&(k==8.||k==20.))c=sling(N,V,id,k==20.);
      else if(k==16.&&p.x>15.66&&p.x<16.29&&abs(p.z-12.784)<.32)c=salonBook(N,id);
      else if(k==5.&&id>=12.&&id<=13.&&p.y<.38&&abs(p.x-14.736)<.03)
        c=(id>12.5?vec3(.117,.051,.026):vec3(.39,.212,.093))*(.48+.51*sat(N.y)+.13*N.z);
      else if(k<.5)c=plaster(N);
      else if(k<1.5)c=cedar(V);
      else if(k<2.5)c=stoneFloor(N,V,id);
      else if(k<3.5)c=stone(N,V,id);
      else if(k<4.5)c=painting(N,V);
      else if(k<5.5&&id>30.)c=forged(N,V,id);
      else if(k<5.5)c=vec3(.012,.011,.011)*(.398+.703*abs(N.y)+pow(sat(1.-dot(N,V)),3.))+
        vec3(.151,.105,.066)*pow(sat(dot(reflect(-V,N),vec3(.579,.635,-.512))),16.);
      else if(k<6.5)c=firebox(N,V,id,true);
      else if(k<7.5)c=furnitureWood(N,V,id);
      else if(k<8.5)c=thread(N,V,id,false);
      else if(k<9.5)c=flax();
      else if(p.z>14.48&&p.x<11.56&&(k==10.||k==11.||k==13.))c=mapleBase(N,V,k,id);
      else if(k<10.5)c=porcelain(N,V,k,id);
      else if(k<11.5){
        vec4 bark=f(vec2(p.x+p.z,p.y*.24)*2.856);
        c=vec3(.126,.059,.023)*(.267+.455*abs(N.y)+1.45*max(0.,N.z))*(.43+bark.g);
        if(p.x>13.)c*=.54+.41*f(p.xy*27.).g;
        if(p.x<11.&&p.z>14.)c+=vec3(.138,.087,.041)*sq(max(N.x,0.));
      }
      else if(k<12.5)c=leaves(N,V,id);
      else if(k<13.5&&id>=2.){
        vec3 green=mix(vec3(.013,.029,.012),vec3(.147,.181,.031),fract(id));
        c=green*(.41+.77*tag.w)*(.85+.24*max(0.,N.z));
      }
      else if(k<13.5)c=vec3(.116,.136,.021)*(.345+.94*id)*(.34+.69*max(0.,N.y))*(.514+f(p.xz*9.41).a);
      else if(k<14.5)c=logWood(N,V,id);
      else if(k<15.5)c=porcelain(N,V,k,id);
      else if(k<16.5)c=mix(vec3(.497,.398,.302),vec3(.79,.667,.511),sat(N.y))*(.64+.161*id)*(.891+.109*sin(p.y*1830.)*(1.-S(fwidth(p.y)*840.-.18)));
      else if(k<17.5)c=id>.5?vec3(2.71,2.39,1.96):viewAbove(p.xy-V.xy*.18);
      else if(k<18.5)c=firebox(N,V,id,false);
      else if(k<19.5)c=sheer(N,V);
      else if(k<20.5)c=thread(N,V,id,true);
      else if(k<21.5)c=porcelain(N,V,k,id);
      else if(k>26.5)c=vec3(5.9,2.87,.83)*.91;
      else if(k>25.5)c=soffitMetal(N,V,id);
      else if(k>24.5)c=glazingBar(N,V,id);
      else if(k>22.5)c=pineLeaf(N,V);
      else c=vec3(1.264,.836,.409)*(.935+.069*cos(392.*p.y));
      if(p.x>11.7&&p.x<18.17&&p.z>10.2&&p.z<15.39&&p.y<.51){
        // Compare the little pine and tray with the tabletop only. Soft
        // objects get their own diffuse contact against the upholstery.
        if((abs(k-9.)<.1||abs(k-7.)<.1)&&N.y>.84){
          float shadow=smallShadow();
          c*=shadow;
          if(p.y>-.411)c+=vec3(.192,.132,.073)*sunlines(p)*shadow;
        }
      }
      // The stone sill belongs to the landing. The open floor continues
      // through the island on the first walk and past the table on return.
      float dst;
      if(p.x<9.17 && p.z<8.15)dst=${host.SerraSurvey.front('landing','p','landing')};
      else if(p.z<8.)dst=kitchenFront(p,progress,kitchen,uDining);
      else dst=${host.SerraSurvey.front('living','p','progress')};
      gl_FragColor=surveySurface(c,dst);
      if(gl_FragColor.a==0.&&(k>5.5&&k<6.5||k>17.5&&k<18.5))gl_FragColor.a=.004;      // the fire is alive, see fx-post
    }
  `;
  // Grow a backlit canopy from forks and paired lanceolate leaves. The
  // clerestory uses the crisp layer, the linen diffuses the same branches.
  function canopy(compact){
    const w=compact?512:1024,h=w*.625,r=host.SerraEntry.random(5987);
    const cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');
    ctx.scale(w/1024,h/640);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,640);
    ctx.lineCap='round';ctx.fillStyle='#302c20';ctx.strokeStyle='#18160f';
    function leaf(x,y,a){
      const size=14+r()*22,dx=Math.cos(a)*size,dy=Math.sin(a)*size;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+.44*dx-.174*dy,y+.46*dy+.17*dx,x+dx,y+dy);
      ctx.quadraticCurveTo(x+.5*dx+.21*dy,y+.61*dy-.21*dx,x,y);
      ctx.globalAlpha=.49+.41*r();ctx.fill();
    }
    function shoot(x,y,a,len,depth){
      const u=x+Math.cos(a)*len,v=y+Math.sin(a)*len;
      ctx.lineWidth=[.85,1.17,2.33,4.3,7.6,11.6][depth];ctx.globalAlpha=.876;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+(u-x)*.61+len*(r()-.5)*.24,y+(v-y)*.5,u,v);ctx.stroke();
      if(depth<2){
        for(let j=0;j<6;j++){
          const s=r();
          leaf(x+(u-x)*s,y+(v-y)*s,a+(j%2?1:-1)*(.44+1.02*r()));
        }
        leaf(u,v,a+.28);
      }
      if(depth>0){
        shoot(u,v,a+.48*(r()-.5),len*(.591+.21*r()),depth-1);
        for(const k of [-1,1]){
          const f=.45+.55*r();
          shoot(x+(u-x)*f,y+(v-y)*f,a+k*(.51+.74*r()),len*(.37+.38*r()),depth-1);
        }
      }
    }
    shoot(159,680,-1.32,214,5);shoot(817,674,-1.86,172,5);
    shoot(22,9,1.19,82,4);shoot(793,-9,2.41,86,4);
    const t=new T.CanvasTexture(cv);
    t.wrapS=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
    return t;
  }
  function twill(){
    const n=240,arr=new Uint8Array(n*n*4),rng=host.SerraEntry.random(290);
    const yarn=Array.from({length:48},()=>[.812+rng()*.172,rng(),rng()*6.28]);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=Math.floor(x/10),b=Math.floor(y/10),u=(x%10-4.5)*.1,v=(y%10-4.5)*.1;
      const warp=(a+b)%3<2,thread=yarn[warp?a:b+24],p=warp?u:v,t=warp?y:x;
      const w=thread[0]*(1+.084*Math.sin(t*.13089+thread[2]));
      const h=Math.sqrt(Math.max(.0,1-4*p*p/w/w));
      const offset=(y*n+x)*4;
      arr[offset]=255*Math.min(1.,h*(.894+.08*Math.cos(t*.91+9*p))+.035*rng());
      arr[offset+1]=255*thread[1];arr[offset+2]=warp?255:0;arr[offset+3]=255;
    }
    const t=new T.DataTexture(arr,n,n);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;t.anisotropy=4;return t;
  }
  // A small four-channel depth atlas. Each view has its own projection
  // so the 30 cm pine gets finer penumbrae than the 3 m maple. Rasterise
  // the same triangles once on the CPU, without a per-frame shadow pass.
  // (Nine leaves in ten fall between the centres of the texels. They are turned away first, by the cheapest test.)
  // Which texel centre a point lies past, across and down, in one whole number. Three corners with the same column, or the
  // same row, have no centre between them.
  let cells=new Int32Array(0);
  function raster(i,X,Y,Z,n,c,bytes,skip){
    i=host.SerraInFrame?.thin(i)||i;
    const last=n-1,count=i.length,points=X.length;
    if(cells.length<points)cells=new Int32Array(Math.max(points,cells.length*2));
    const K=cells;
    for(let j=0;j<points;j++){
      const x=X[j]+.5|0,y=Y[j]+.5|0;           // (one more than the centre passed, so that nothing left of the map needs a minus)
      K[j]=(X[j]<.5?0:x>n?n:x)<<16|(Y[j]<.5?0:y>n?n:y);
    }
    for(let j=0;j<count;j+=3){
      const a=i[j],b=i[j+1],e=i[j+2],k=K[a],d=(k^K[b])|(k^K[e]);
      if(!(d&65535)||!(d>>>16))continue;
      const t=Y[a],u=Y[b],v=Y[e];
      let low=t<u?t:u,high=t<u?u:t;if(v<low)low=v;if(v>high)high=v;
      let top=Math.ceil(low-.5),bottom=Math.floor(high-.5);
      if(top>bottom||bottom<0||top>last)continue;
      const l=X[a],r=X[b],s=X[e];
      low=l<r?l:r;high=l<r?r:l;if(s<low)low=s;if(s>high)high=s;
      let left=Math.ceil(low-.5),right=Math.floor(high-.5);
      if(left>right||right<0||left>last)continue;
      if(top<0)top=0;if(bottom>last)bottom=last;if(left<0)left=0;if(right>last)right=last;
      // Skylight diffusers admit light. Casting from them would stamp
      // three square shadows onto the floor under the stools.
      if(skip&&skip(a))continue;
      const A=r-l,B=u-t,C=s-l,D=v-t,det=A*D-B*C;
      if(Math.abs(det)<1e-6)continue;
      const za=Z[a],zb=Z[b],ze=Z[e];
      for(let y=top;y<=bottom;y++)for(let x=left,index=4*(y*n+left)+c;x<=right;x++,index+=4){
        const p=x+.5-l,q=y+.5-t,vb=(p*D-q*C)/det,ve=(A*q-B*p)/det,va=1-vb-ve;
        if(va<0||vb<0||ve<0)continue;
        const z=va*za+vb*zb+ve*ze;
        if(z>bytes[index])bytes[index]=z>255?255:z;
      }
    }
  }
  host.SerraRaster=raster;
  function sunlight({sofa,table,plantsA,bay,bar},compact){
    const n=compact?512:896,bytes=new Uint8Array(n*n*4);
    for(const [mesh,channels] of [[sofa,[0,2]],[table,[0,2]],[plantsA,[0,1,3]],[bay,[0,1]],[bar,[1]]]){
      const {p,i}=mesh;
      const X=new Float32Array(p.length/3),Y=new Float32Array(X.length),Z=new Float32Array(X.length);
      for(const c of channels){
        for(let j=0;j<X.length;j++){
          const x=p[3*j],h=p[3*j+1],z=p[3*j+2];
          if(c===0){
            X[j]=n*(x-.843*h-6.9)/14.5;Y[j]=n*(z+1.012*h-5.5)/14.5;Z[j]=(h+.5)*61;
          }else if(c===1){
            X[j]=n*(x-9.)/12;Y[j]=n*(z-4.8)/12.5;Z[j]=h*137;
          }else if(c===2){
            X[j]=n*(x-.53*h-11.61)/6.72;Y[j]=n*(z+.29*h-9.51)/6.72;Z[j]=(h+.5)*214;
          }else{
            X[j]=n*(z+.493*(x-9.15)-13.)/5.;Y[j]=n*(h-.647*(x-9.15)+1.)/5.;Z[j]=(x-9.)*94;
          }
        }
        raster(i,X,Y,Z,n,c,bytes,c===1&&mesh===bar?a=>p[3*a+1]>1.1:null);
      }
    }
    const t=new T.DataTexture(bytes,n,n);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.needsUpdate=true;return t;
  }
  // Pine on gold. A single ink coverage map spans two physical leaves.
  // Brush coordinates run down from the top left. Gold stays in the shader.
  function pineScreen(compact){
    const w=compact?768:1152,h=w*5/3;
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const g=sheet.getContext('2d'),rand=host.SerraEntry.random(79149);
    const R=(a,b)=>a+(b-a)*rand(),j=a=>R(-a,a);
    g.scale(w/1100,h/1750);
    g.fillStyle='#000';g.fillRect(0,0,1100,1750);
    g.lineCap='round';g.lineJoin='round';g.fillStyle=g.strokeStyle='#fff';

    // Thin hills drawn wet. Each row loses its density in the valley below.
    for(const [crest,weight] of [
      [[1174,1198,1165,1191,1254,1287,1333,1369,1379,1323,1277,1257],.22],
      [[1281,1302,1322,1350,1354,1302,1286,1315,1351,1364,1348,1324],.18],
      [[1198,1245,1276,1292,1357,1406,1432,1402,1369,1321,1283,1261],.41],
      [[1359,1335,1377,1417,1380,1357,1380,1412,1469,1491,1480,1458],.26]
    ]){
      const heights=[];
      let drift=0;
      for(let i=0;i<=550;i++){
        const k=i*.02,l=Math.min(Math.floor(k),10);
        drift=.87*drift+j(3);
        heights.push(crest[l]+(crest[l+1]-crest[l])*(k-l)+drift+j(2));
      }
      g.globalAlpha=weight*.83;g.beginPath();
      for(let i=0;i<550;i++){
        const x=i*2,y=heights[i],r=R(2,17)*weight;
        g.moveTo(x,y+2);g.lineTo(x-r,y-r);g.lineTo(x,y-r*3);g.lineTo(x+r,y);g.closePath();
      }
      g.fill();
      for(let row=0;row<22;row++){
        g.globalAlpha=weight*(1-row/22)*.087;
        g.beginPath();
        for(let i=0;i<=550;i++)g.lineTo(i*2,heights[i]+row*.83+j(2.9));
        for(let i=550;i>=0;i--)g.lineTo(i*2,heights[i]+35+row*12+j(19));
        g.closePath();g.fill();
      }
    }

    // Cut a spine into increasingly small elbows. Offset the resulting
    // brush by its radius to get bark strands following the same bend.
    function cut(path,amount){
      const result=[path[0]];
      for(let i=1;i<path.length;i++){
        const [a,b,c]=path[i-1],[x,y,r]=path[i];
        const k=R(.35,.65),n=j(amount);
        result.push([a+(x-a)*k+(y-b)*n,b+(y-b)*k-(x-a)*n,(c+(r-c)*k)*R(.86,1.12)],path[i]);
      }
      return result;
    }
    function stroke(path,strength,width){
      g.globalAlpha=strength;g.lineWidth=width;g.beginPath();
      for(const [x,y] of path)g.lineTo(x,y);
      g.stroke();
    }
    function bough(path,ink=.94){
      const spine=cut(cut(path,.117),.21);
      const L=[],R=[];
      for(let i=0;i<spine.length;i++){
        const [a,b]=spine[Math.max(0,i-1)],[c,d]=spine[Math.min(i+1,spine.length-1)];
        const [x,y,r]=spine[i],len=Math.hypot(c-a,d-b)||1;
        const u=(b-d)*r/len,v=(c-a)*r/len;
        L.push([x-u,y-v]);R.push([x+u,y+v]);
      }
      g.globalAlpha=ink;g.beginPath();
      for(const [x,y] of L)g.lineTo(x,y);
      for(let i=R.length-1;i>=0;i--)g.lineTo(...R[i]);
      g.closePath();g.fill();
      stroke(spine,.77,1.25);
      return spine;
    }
    function trunk(path){
      const spine=bough(path,.99),points=[];
      for(let i=1;i<spine.length;i++){
        const [x,y,r]=spine[i-1],[X,Y,W]=spine[i],n=Math.ceil(Math.hypot(X-x,Y-y)/5);
        for(let k=0;k<n;k++)points.push([x+(X-x)*k/n,y+(Y-y)*k/n,r+(W-r)*k/n]);
      }
      const count=points.length;
      const axis=points.map(([x,y,r],i)=>{
        const [a,b]=points[Math.max(0,i-3)],[c,d]=points[Math.min(count-1,i+3)];
        const s=r/(Math.hypot(c-a,d-b)||1);
        return [(b-d)*s,(c-a)*s];
      });
      // Broken ribbons of gold between islands of dry ink. Lift the
      // brush more often along the sunward contour.
      for(let pass=0;pass<124;pass++){
        const pale=pass%3!==2;
        g.strokeStyle=pale?'#000':'#fff';
        const offset=j(1.04),phase=R(0,8);
        for(let i=0;i<count;){
          const strand=[],length=R(4,20),start=points[i][2];
          for(let k=0;k<length&&i<count;k++,i++){
            const [x,y]=points[i],[u,v]=axis[i];
            const t=offset+.045*Math.sin(i*.18+phase)+j(.021);
            strand.push([x+u*t+j(1.7),y+v*t+j(1.7)]);
          }
          const width=Math.max(.85,Math.sqrt(start)*R(.18,1.02));
          if(pale)stroke(strand,R(.036,.285)*(.57+.49*offset),width);
          else stroke(strand,R(.53,.95),width*.68);
          i+=Math.floor(R(0,6));
        }
      }
      // Scale-like plates break the long parallel ribbons.
      for(let pass=0;pass<13;pass++){
        const dark=pass%2===0;
        g.beginPath();g.strokeStyle=dark?'#fff':'#000';
        for(let k=0;k<count*.61;k++){
          const i=Math.floor(rand()*count),[x,y]=points[i],[u,v]=axis[i],t=j(1.06);
          const a=x+u*t,b=y+v*t,r=R(.8,2.1)*Math.sqrt(points[i][2]);
          const m=Math.atan2(v,u)+j(.53),c=r*Math.cos(m),s=r*Math.sin(m);
          g.moveTo(a,b);g.lineTo(a-c*.38-s*.21,b-s*.38+c*.21);
          g.lineTo(a-.75*c+s*.08,b-.75*s-c*.08);
          g.lineTo(a-c+s*j(1.3),b-s-c*j(1.3));
        }
        g.lineWidth=R(1.1,4.2);g.globalAlpha=dark ? .79 : .226;g.stroke();
      }
      for(let pass=0;pass<5;pass++){
        g.beginPath();g.strokeStyle=pass%2?'#fff':'#000';
        for(let k=0;k<count*3;k++){
          const i=Math.floor(rand()*count),[x,y]=points[i],[u,v]=axis[i],t=j(1.04);
          const a=x+t*u,b=y+t*v,r=R(1.1,4.6);
          g.moveTo(a,b);g.lineTo(a+j(r),b+j(r)*2);
        }
        g.lineWidth=R(.8,3.4);g.globalAlpha=pass%2 ? .77 : .28;g.stroke();
      }
      g.strokeStyle='#fff';
    }

    // Two crowns, out of frame to the left, then the lower windblown arm.
    // Tips are returned to the same small forks as the needle sprays.
    const fans=[];
    function pad(x,y,w,h,tilt=0){
      const n=Math.ceil(w/33);
      for(let i=0;i<=n;i++){
        const t=(2*i/n-1)*.95;
        const X=x+t*w*.5+j(4),Y=y-h*(1-t*t)*R(.53,1.09)+tilt*t;
        const a=x+t*w*.28,b=y-h*.23+tilt*t;
        stroke(cut([[x,y,1],[a,b,1],[X,Y,1]],.22),R(.62,.98),R(1.3,3.6));
        stroke(cut([[a,b,1],[X+j(23),Y+j(9),1]],.21),.75,1.15);
        fans.push([X,Y,R(21,34),t*.61+j(.37)]);
        fans.push([X+j(15),Y+R(7,23),R(11,25),t+j(.5)]);
        fans.push([a,b,R(13,22),t*.68+j(.3)]);
      }
    }
    function limb(points,...pads){
      const limbAxis=bough(points);
      for(const [x,y,w,h,t] of pads){
        let d=Infinity,stem;
        for(const p of limbAxis){
          const a=Math.hypot(p[0]-x,p[1]-y);
          if(a<d){d=a;stem=p;}
        }
        if(d>3)stroke(cut([stem,[x,y,1]],.23),.89,2.8);
        pad(x,y,w,h,t);
      }
      // The short, bare twigs under the main foliage.
      for(let i=0;i<4;i++){
        const [u,v]=limbAxis[limbAxis.length-2-Math.floor(rand()*4)];
        const m=u+R(12,64),n=v+R(6,32);
        stroke(cut(cut([[u,v,1],[m,n,1],[m+R(9,41),n+j(8),1]],.17),.28),R(.52,.91),R(.9,2.4));
        stroke(cut([[m,n,1],[m+27,n+j(21),1]],.22),.72,1.12);
      }
    }
    limb([[-40,268,26],[62,251,15],[147,247,10],[196,213,5],[282,204,2]],
      [36,248,128,32],[135,244,155,26,-3],[257,206,138,35,8]);
    limb([[88,251,13],[105,191,11],[95,155,8],[163,135,5],[314,127,2]],
      [86,153,205,35],[172,138,163,38,-9],[271,126,117,42]);
    limb([[94,156,7],[39,192,4],[-26,187,2]], [47,183,154,19]);
    limb([[131,146,8],[204,168,6],[292,145,4],[354,193,3],[470,192,1]],
      [202,170,116,29],[300,150,165,22,4],[409,191,138,31,17]);
    limb([[2,258,10],[67,302,6],[175,334,4],[243,345,1]],
      [53,302,145,31,13],[173,332,121,26,12]);
    limb([[139,245,8],[213,239,7],[273,295,6],[357,270,5],[446,301,4],[569,382,2],[682,409,1]],
      [335,274,124,31,4],[426,297,131,46],[518,351,155,35,14],[629,399,136,19,6]);
    limb([[354,271,4],[319,229,3],[284,207,1]], [338,248,122,30,13]);
    limb([[443,305,4],[495,298,2],[543,309,1]], [503,304,127,25,14]);

    // Kneed shoots from the old stem.
    limb([[367,783,19],[347,694,11],[276,626,10],[161,618,8],[99,505,7],[-32,445,6]],
      [49,502,148,22,14],[146,603,157,43,8],[257,625,140,48,-4]);
    limb([[92,568,6],[129,589,6],[185,621,5],[256,594,3],[313,539,2]],
      [122,569,97,31,-2],[235,585,102,24],[305,554,132,30,7]);
    limb([[349,701,8],[213,657,6],[159,599,5],[63,636,5],[-32,651,2]],
      [49,633,126,31,-14],[290,683,107,23,9]);
    limb([[346,724,12],[412,658,10],[396,605,7],[283,584,5],[221,553,2]],
      [365,608,123,42,3],[447,678,130,43,-7]);
    limb([[389,771,17],[456,701,12],[500,645,10],[582,646,7],[653,611,5],[800,649,2]],
      [468,693,134,30,9],[549,657,107,32,-6],[652,616,156,36],[756,642,149,23,14]);
    limb([[495,651,7],[598,687,5],[657,698,2],[713,728,1]], [614,701,125,21,15],[707,731,111,18,10]);
    limb([[427,727,10],[543,741,6],[631,783,2]], [510,749,151,40,2],[598,760,107,25,16]);
    limb([[201,927,13],[105,884,10],[41,892,7],[-28,857,4]],
      [43,897,156,35,12],[137,893,133,24,9]);
    limb([[208,939,10],[294,965,7],[364,1034,5],[469,1080,1]],
      [287,970,113,26,4],[371,1041,121,23,7],[451,1079,82,16,12]);
    limb([[243,942,6],[316,945,4],[398,955,1]], [353,955,120,33,7]);

    trunk([[443,1863,252],[265,1706,181],[136,1556,137],[46,1441,110],
      [22,1334,79],[56,1165,69],[179,1026,58],[214,913,48],[361,788,34],
      [416,774,19],[487,804,13],[559,864,10],[638,897,8],[692,864,5],[810,888,2]]);
    limb([[555,861,7],[598,883,7],[689,861,5],[761,884,4],[836,853,2]],
      [701,875,120,35,8],[772,883,125,37]);
    limb([[633,892,4],[687,894,5],[733,908,6],[803,884,5],[883,888,5],[959,945,3],[1116,918,2]],
      [878,895,112,33,-5],[982,936,129,28,9],[1073,926,142,22,-3]);
    limb([[808,883,6],[879,849,5],[959,855,5],[1029,874,3],[1123,811,2]],
      [840,863,139,32,-12],[930,858,153,46,-9],[1007,868,146,25,4],[1085,820,97,21,-15]);

    // Small interior forks and a few bare shoots in the open air.
    limb([[318,818,12],[343,783,9],[280,745,6],[228,766,2]], [291,755,108,24,8]);
    limb([[410,771,8],[434,737,6],[471,706,3],[507,722,1]], [436,725,97,26,-6]);
    limb([[122,894,4],[69,836,3],[9,816,1]],[61,844,130,27,12]);
    limb([[144,1034,6],[180,983,4],[298,987,2]], [232,997,106,32,-3]);
    limb([[129,246,8],[156,191,5],[229,176,2]], [191,187,117,24,4]);
    limb([[339,270,3],[395,323,2],[484,339,1]]);
    limb([[335,699,6],[269,731,4],[219,716,2]], [229,717,93,28,-11]);
    limb([[693,870,4],[772,828,3],[893,843,2]], [778,831,129,24,9]);
    limb([[846,886,4],[928,918,3],[1008,965,1]]);
    limb([[389,658,6],[419,625,4],[455,615,1]], [419,630,129,31,6]);
    // Each fan has its own tilt and a darker bundle at the base.
    for(let layer=0;layer<3;layer++){
      g.beginPath();
      for(const [x,y,r,tilt] of fans){
        const n=layer===0?7:12;
        for(let i=0;i<n;i++){
          const a=tilt+j(1.42),b=a+j(.17);
          const reach=r*(layer===0?R(.23,.72):R(.66,1.31));
          g.moveTo(x+j(3),y+j(2));
          g.lineTo(x+Math.sin(b)*reach*.49,y-Math.cos(b)*reach*.47);
          g.lineTo(x+Math.sin(a)*reach,y-Math.cos(a)*reach);
        }
      }
      g.lineWidth=[3.1,1.61,.91][layer];
      g.globalAlpha=[.76,.51,.58][layer];g.stroke();
    }
    // Long leading needles. A fork at each tip meets the bundle below.
    g.globalAlpha=.91;g.lineWidth=2.14;g.beginPath();
    for(let i=0;i<fans.length;i+=3){
      const [x,y,r,tilt]=fans[i];
      if(r<26)continue;
      for(let k=0;k<12;k++){
        const a=tilt-1.33+.238*k+j(.04),d=r*R(1.29,1.64);
        g.moveTo(x,y);
        g.quadraticCurveTo(x+Math.sin(a-.1)*d*.63,y-Math.cos(a)*d*.49,x+Math.sin(a)*d,y-Math.cos(a)*d);
      }
    }
    g.stroke();
    const tex=new T.CanvasTexture(sheet);
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.anisotropy=4;tex.generateMipmaps=true;
    return tex;
  }


  host.SerraLivingFinish=(uniforms,compact,batches)=>{
    uniforms.pineInk={value:pineScreen(compact)};
    uniforms.tileImage={value:null};
    uniforms.tileGloss={value:0};
    uniforms.boughs={value:canopy(compact)};
    uniforms.yarn={value:twill()};uniforms.visibility={value:sunlight(batches,compact)};
    return new T.ShaderMaterial({name:'Living | cedar, ink and indigo',uniforms,vertexShader,fragmentShader,defines:{FIRE_STEPS:compact?12:20},side:T.DoubleSide});
  };
  // Only the interior face of the east glass. The survey behind it still
  // belongs to the patio and keeps both the plan and the court on paper.
  host.SerraBay=function(salon,bounce,compact,crossPane,windowPass,cellar){
    const {progress,field}=salon.children[0].material.uniforms;
    const {Batch}=host.SerraEntry;
    const {ease}=host.SerraLens;
    const x=20.985; // inner surface of the 30 mm pane
    const trim=new Batch();
    const y0=.052,y1=4.448;
    for(let i=0;i<=4;i++){
      const z=8.4+i*2.05;
      trim.box(25,20.876,2.25,z,.012,y1-y0,.064,.0024,i,3);
      trim.box(25,20.8695,2.25,z,.004,y1-y0-.008,.039,.0015,i+.5,2);
      for(const side of [-1,1]){
        if((!i&&side<0)||(i===4&&side>0))continue;
        trim.box(25,20.915,2.25,z+side*.0305,.077,y1-y0,.0035,.0012,5,3);
        trim.box(25,20.969,2.25,z+side*.031,.031,y1-y0,.006,.001,6,2);
        trim.box(25,20.968,2.25,z+side*.035,.033,y1-y0,.004,.0008,7,2);
      }
    }
    for(const side of [-1,1]){
      const y=2.25+side*2.221;
      trim.box(25,20.877,y,12.5,.012,.045,8.264,.002,5,3);
      trim.box(25,20.93,2.25+side*2.199,12.5,.11,.006,8.2,.001,6);
    }
    // Through the window the court's forty cedar boards are still
    // paper. Their 4 mm bevels strobe below one pixel. Only in the ink
    // prepass draw their common outer profile instead. The two triangles
    // are discarded by the colour shader and never enter the reflection.
    const board=trim.p.length/3;
    for(const y of [.0105,3.5615])for(const u of [24.777,29.493])
      trim.point(u,y,8.233,0,0,1,25,8);
    trim.i.push(board,board+1,board+2,board+2,board+1,board+3);
    const battens=trim.mesh(salon.children[0].material,'East glass | bronze and gasket');
    salon.add(battens);
    const stage=new T.Scene();
    stage.name='East glass | interior reflection';
    stage.background=new T.Color(.41,.354,.292);
    const house=new T.Group();
    house.position.copy(salon.position);
    stage.add(house);
    for(const piece of bounce.children){
      if(piece.name==='Bronze and paper')continue;
      const proxy=new T.Mesh(piece.geometry,piece.material);
      // The dining return sees only the north room. Reuse the existing
      // upholstery, lamp, curtain and cabinetry buffers with their light pass.
      if(piece.name==='Limestone and cedar'||piece.name==='Linen and light wells'||
        /^(K1|D2) \| /.test(piece.name)&&!/Appliance wall|coffee|Flowering/.test(piece.name))
        proxy.layers.enable(1);
      house.add(proxy);
    }
    const size=compact?256:512,short=Math.round(size*.703);
    const rt=new T.WebGLRenderTarget(size,short,{
      type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
    });
    const surface=new T.ShaderMaterial({
      name:'East glass | inside light',
      uniforms:{progress,field,crossPane,image:{value:rt.texture}},
      transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
      vertexShader:`
        varying vec4 clip;
        varying vec3 p;
        void main(){
          p=position;
          clip=gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float progress,crossPane;
        uniform sampler2D image,field;
        varying vec4 clip;
        varying vec3 p;
        ${host.SerraSurvey.field}
        void main(){
          float front=${host.SerraSurvey.front('living','p','progress')};
          vec3 V=normalize(cameraPosition+vec3(30.,0.,24.)-p);
          float slope=1.-clamp(-V.x,0.,1.);
          float weight=crossPane*(1.-smoothstep(-.41,.13,front));
          vec2 q=.5+vec2(-.5,.5)*clip.xy/clip.w;
          vec2 cloud=texture2D(field,p.zy*vec2(.213,.146)).rg-.5;
          float section=mod(p.z-8.4,2.05);
          float edge=min(min(section,2.05-section),min(p.y-.05,4.45-p.y));
          float gasket=1.-smoothstep(.029,.104,edge);
          float bow=.00046*sin(3.065*section)*sin(p.y*.709);
          q+=vec2(bow,0.)+.00081*cloud;
          float blur=.36+1.11*slope+.2*cloud.x;
          vec3 returnLight=textureLod(image,q,blur).rgb;
          returnLight*=vec3(.945,1.004,1.07);
          // Two glass faces give the nearer objects a weaker secondary
          // image. At normal incidence their projected separation closes.
          vec2 delta=V.zy*vec2(.0017,-.0022);
          returnLight=mix(returnLight,textureLod(image,q+delta,blur+.45).rgb,.173);
          float amount=.302+.366*pow(slope,2.5)+.084*gasket;
          float sky=smoothstep(.02,3.69,p.y);
          vec3 film=mix(vec3(.029,.046,.061),vec3(.069,.138,.208),sky);
          // The upper glass catches cooler sky. Keep the chairs readable
          // below the transom, even against the white survey page.
          vec3 light=film+returnLight*(.56+.24*slope);
          light=mix(light,light*vec3(.61,.89,1.2),.62+.38*sky);
          light*=1.-.72*gasket;
          gl_FragColor=vec4(light*amount*weight,amount*weight);
        }`
    });
    const pane=new T.PlaneGeometry(8.2,4.4);
    pane.rotateY(-Math.PI*.5);
    pane.translate(x,2.25,12.5);
    const sheet=new T.Mesh(pane,surface);
    sheet.name='East glass | room side';
    sheet.userData.noPrepass=true;
    sheet.renderOrder=3;
    salon.add(sheet);
    const camera=new T.PerspectiveCamera();
    camera.matrixAutoUpdate=false;
    const mirror=new T.Matrix4().makeScale(-1,1,1).setPosition(2*(x-30),0,0);
    const unwind=new T.Matrix4().makeScale(-1,1,1);
    const vp=new T.Matrix4(),last=new T.Matrix4(),clip=new T.Frustum();
    // The cellar faces the same way, beyond the east window. At most one
    // view owns this render target. The east bay has priority on a wide lens.
    cellar.image.value=rt.texture;
    const partition=new T.Box3(new T.Vector3(-5.01,0,-23.4),new T.Vector3(-4.91,3.56,-16.6));
    const cellarMirror=new T.Matrix4().makeScale(-1,1,1).setPosition(2*(25.025-30),0,0);
    let atCellar=false;
    const paneBox=new T.Box3(new T.Vector3(20.86-30,0,8.36-24),new T.Vector3(21-30,4.5,16.64-24));
    let at=null;
    function reflect(renderer,eye,s){
      const active=ease(s,728,751)*(1-ease(s,1016,1062))+ease(s,1518,1551)*(1-ease(s,1685,1740));
      const inside=salon.visible&&active>.001&&eye.position.x<x-30;
      const visible=inside&&clip.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)).intersectsBox(paneBox);
      battens.visible=sheet.visible=visible;
      crossPane.value=visible?active:0;
      const strength=ease(s,1697,1719)*(1-ease(s,1811,1846));
      const wine=!visible&&strength>.001&&eye.position.x<-5.01&&
        clip.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)).intersectsBox(partition);
      cellar.weight.value=wine?strength:0;
      if(!(visible||wine)||(at===s&&atCellar===wine&&vp.equals(last)))return;
      const portrait=Math.abs(eye.projectionMatrix.elements[0])>Math.abs(eye.projectionMatrix.elements[5]);
      if((rt.height>rt.width)!==portrait)rt.setSize(portrait?short:size,portrait?size:short);
      camera.layers.set(wine?1:0);
      camera.matrix.copy(wine?cellarMirror:mirror).multiply(eye.matrixWorld).multiply(unwind);
      camera.updateMatrixWorld(true);
      camera.projectionMatrix.copy(eye.projectionMatrix);
      camera.projectionMatrix.elements[8]*=-1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const old=renderer.getRenderTarget();
      try{
        windowPass.value=wine?24.94:20.983;
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(stage,camera);
        at=s;
        atCellar=wine;
        last.copy(vp);
      }finally{
        windowPass.value=0;
        renderer.setRenderTarget(old);
      }
    }
    return reflect;
  };
})(globalThis);
