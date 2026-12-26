// The two-bay motor court. Dimensions are plan metres, height is Y.
// Batch all fixed trim. The skylight and garden shadows are built once.
(function(host){
  'use strict';
  const T=host.THREE,{Batch,random}=host.SerraEntry;
  const {tuft,azalea,stone,fern,rush,depth}=host.SerraGarden;
  const {sin,cos,PI,sqrt,min,max}=Math;
  const V=(...v)=>new T.Vector3(...v);
  const ROCK=1,MOSS=2,SLAB=3,IRON=4,LAMP=5,SCREEN=6,OAK=7,COAL=8,SHINGLE=9,
    LIME=10,SOIL=16,PEARL=20,SLATE=21,GLASS=22,ALLOY=23,RUBBER=26,LED=27,LINER=28,ZINC=29,TAIL=30,BRAKE=31,DRAIN=32;
  const vertex=`
    attribute vec4 stock;
    varying vec3 p,N;
    varying vec4 tag;
    void main(){
      vec4 q=modelMatrix*vec4(position,1.);
      p=q.xyz+vec3(30.,0.,24.);
      tag=stock;
      N=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*q;
    }`;
  const fragment=`
    varying vec3 p,N;
    varying vec4 tag;
    uniform sampler2D field,atlas,leafShade;
    uniform highp sampler2DShadow crown;
    uniform mat4 sunView;
    uniform vec3 afternoon,sky;
    uniform float dusk,dryPhase;
    ${host.SerraSurvey.field}
    ${host.SerraRock.glsl}
    float sat(float v){return clamp(v,0.,1.);}
    vec4 noiseAt(vec2 q){return texture2D(field,q);}
    float boxDistance(vec2 p,vec2 h){
      vec2 d=abs(p)-h;
      return length(max(d,0.))+min(0.,max(d.x,d.y));
    }
    ${host.SerraGarden.overheadGLSL}
    float occ(vec2 q,float y){return overhead(atlas,q,y,.064,.23);}
    ${host.SerraGrain}
    ${host.SerraGarden.grainsGLSL}
    vec3 board(vec2 uv,float id){
      vec2 g=boardGrain(uv,id*7.3+1.7);
      float tone=.60+.17*fract(id*23.1)+.13*(noiseAt(uv*vec2(.05,.61)+id).g-.5);
      vec3 c=mix(vec3(.47,.232,.103),vec3(.315,.139,.056),g.y*.75);
      return c*tone*(1.+.62*g.x);
    }
    // What a ray leaving the bodywork meets inside the open bay, in linear light.
    vec3 bayRoom(vec3 p,vec3 r,float soft){
      vec3 d=vec3(abs(r.x)<1e-4?1e-4:r.x,abs(r.y)<1e-4?1e-4:r.y,abs(r.z)<1e-4?1e-4:r.z);
      vec3 far=vec3(d.x>0.?8.58:.40,d.y>0.?2.64:.02,d.z>0.?32.38:25.07);
      vec3 t=max((far-p)/d,0.);
      float m=min(t.x,min(t.y,t.z));
      vec3 h=p+d*m;
      vec3 day=sky*.92+afternoon*.36;
      float inward=smoothstep(24.6,32.2,h.z);
      vec3 c;
      if(m==t.y){
        if(d.y>0.){
          float side=min(abs(h.x-2.655),abs(h.x-6.3));
          float at=min(abs(h.z-26.71),min(abs(h.z-29.638),abs(h.z-31.823)));
          float w=.035+soft*.55;
          c=vec3(.030,.025,.022)*(1.+1.6*inward)
            +vec3(3.1,2.62,1.92)*(1.-smoothstep(w*.4,w*1.5,at))*(1.-smoothstep(1.06,1.2+soft,side))*(.05/w);
        }else c=mix(vec3(.050,.038,.029),day*vec3(.23,.215,.19),inward*inward);
      }else if(m==t.z&&d.z>0.){
        float jamb=min(abs(h.x-.55)-.53,min(abs(h.x-4.48)-.24,abs(h.x-8.447)-.53));
        float open=smoothstep(-soft*.6,soft*.6+.02,jamb)*(1.-smoothstep(2.46-soft*.5,2.54+soft*.5,h.y));
        float el=d.y/length(d.xz),u=atan(d.x,d.z);
        float ridge=.055+.05*noiseAt(vec2(u*.23,.37)).r+.03*noiseAt(vec2(u*1.4,.11)).g;
        vec3 ground=(sky*.35+afternoon*.85)*vec3(.30,.275,.235)*(.72+.5*noiseAt(vec2(u*.6,el*2.)).g);
        vec3 leaf=(sky*.5+afternoon*.4)*vec3(.045,.066,.026);
        vec3 air=mix(day*vec3(1.05,1.02,.98),sky*vec3(.52,.66,.86),smoothstep(.1,.75,el));
        vec3 view=mix(ground,leaf,smoothstep(-.03-soft*.3,.0+soft*.2,el));
        view=mix(view,air,smoothstep(ridge-soft*.4,ridge+.015+soft*.5,el));
        c=mix(vec3(.021,.017,.014),view,open);
      }else if(m==t.z){
        c=vec3(.215,.098,.036)*(.34+1.5*exp(-1.9*h.y))*(.86+.14*cos(h.x*10.7));
      }else c=vec3(.040,.031,.026)*(.5+1.5*inward);
      return c;
    }
    // The cars as the polished slab sees them: a body and a cabin, soft at the edge.
    vec4 parked(vec3 p,vec3 r){
      vec4 seen=vec4(0.);
      for(int i=0;i<2;i++){
        float tall=i==0?1.:0.;
        vec3 c=vec3(i==0?2.655:6.3,.53,27.985),h=vec3(.89,.33,2.26);
        vec3 inv=1./(sign(r)*max(abs(r),1e-4));
        vec3 a=(c-h-p)*inv,b=(c+h-p)*inv,lo=min(a,b),hi=max(a,b);
        float n1=max(lo.x,max(lo.y,lo.z)),f1=min(hi.x,min(hi.y,hi.z));
        vec3 c2=vec3(c.x,1.06+.12*tall,c.z-.45-.3*tall),h2=vec3(.74,.28+.12*tall,1.2+.25*tall);
        a=(c2-h2-p)*inv;b=(c2+h2-p)*inv;lo=min(a,b);hi=max(a,b);
        float n2=max(lo.x,max(lo.y,lo.z)),f2=min(hi.x,min(hi.y,hi.z));
        float body=smoothstep(-.02,.85,f1-n1)*step(0.,f1),cabin=smoothstep(-.02,.5,f2-n2)*step(0.,f2);
        float at=p.y+r.y*max(n1,0.);
        vec3 paint=i==0?vec3(.215,.212,.20):vec3(.030,.036,.040);
        // Its flank faces the lockers, not the door, so it stands in the slab as a dim warm shape and not as a white pane.
        float flank=step(n1-1e-4,(c.x-sign(r.x)*h.x-p.x)*inv.x);
        paint=mix(paint,i==0?vec3(.082,.066,.050):vec3(.026,.024,.022),flank);
        paint*=.35+.9*smoothstep(.2,.8,at);
        paint=mix(paint,vec3(.012),smoothstep(.14,.08,abs(at-.38))*step(abs(p.x+r.x*max(n1,0.)-c.x),.43));
        vec4 one=vec4(mix(vec3(.014,.016,.018),paint,body),max(body,cabin));
        seen=mix(seen,one,one.a);
      }
      return seen;
    }
    // Light from the three ceiling strips on a wall or a floor, as short line lights.
    float strips(vec3 p,vec3 n){
      float e=0.;
      for(int i=0;i<6;i++){
        float x=i<3?2.655:6.3,z=i%3==0?26.71:i%3==1?29.638:31.823;
        vec3 d=vec3(clamp(p.x,x-1.14,x+1.14),2.45,z)-p;
        float r2=dot(d,d);
        e+=max(dot(d,n),0.)*(.3+.7*max(d.y,0.)/sqrt(r2))/(r2*sqrt(r2)+.03);
      }
      return e;
    }
    void main(){
      vec3 v=normalize(cameraPosition+vec3(30.,0.,24.)-p);
      vec3 n=normalize(N);
      if(dot(n,v)<0.)n=-n;
      float k=floor(tag.x+.5),id=tag.y;
      vec2 q=p.xz+vec2(.61,-.8)*p.y;
      vec2 sun=vec2(-1.13,.94);
      vec3 L=normalize(vec3(sun.x,1.,sun.y));
      vec2 uv=(p.xz-vec2(-6.,22.))/37.;
      float shadow=occ(uv-sun*p.y/37.,p.y);
      // The landing lies under the same boughs as the last walking stones. Read the arrival's own shade here,
      // so a branch no longer stops at the joint between the two.
      if(k==3.&&p.z>41.4&&p.x>7.9){
        vec3 g=p-vec3(15.,0.,26.),pr=(sunView*vec4(g,1.)).xyz*.5+.5;
        vec2 q2=(g.xy+vec2(.91,-.586)*g.z)*.0625+.5;
        float d=mix(textureLod(leafShade,q2,2.17).r,textureLod(leafShade,q2,3.55).r,.35),open=1.;
        if(min(pr.x,pr.y)>.001&&max(pr.x,pr.y)<.999)open=texture(crown,pr-vec3(0.,0.,.0005));
        float same=1.-(.089+.911*d)*(.06+.94*open);
        shadow=max(shadow,same*(1.-smoothstep(42.7,44.7,p.z+.5*(noiseAt(p.xz*.11).r-.5))));
      }
      vec4 a=noiseAt(q*.38),b=noiseAt(q*1.79),m=noiseAt(q*.042);
      float grain=.54*a.g+.64*b.b+.23*m.g+.53*a.a;
      float floorY=smoothstep(.024,.242,p.y);
      float bay=1.-smoothstep(31.16,32.55,p.z);
      float inBay=bay*(1.-smoothstep(4.23,4.58,abs(p.x-4.5)));
      float shade=1.,s=.0;
      vec3 add=vec3(0.);
      vec3 color=vec3(.019,.017,.015);
      bool plant=k==12.||k==13.||k==14.||k==15.||k==24.||k==25.;
      if(k==29.){
        // Blackened standing seams. The grazing reflection follows the
        // sky and rolls across a slightly uneven brushed zinc pan.
        vec2 plane=id>.5?p.zx:p.xz;
        float u=plane.x/.482;
        float fw=max(.007,fwidth(u)), fade=1.-smoothstep(.18,.72,fw);
        float edge=fract(u+.5)-.5;
        float rib=1.-smoothstep(.016,.028+fw,abs(edge));
        float line=1.-smoothstep(.0,.036+fw,abs(edge+.044));
        float wear=noiseAt(plane*vec2(.625,.074)).r;
        float rough=.28+.16*wear+.056*m.g;
        vec3 R=reflect(-v,n);
        float sheen=pow(1.-sat(dot(v,n)),3.);
        vec3 tint=vec3(.56,.57,.58)*(.087+.105*sheen);
        float panel=.94+.06*cos(3.73*floor(u))+.055*cos(5.7*u);
        float rim=pow(sat(1.-abs(R.y+.22*R.x-.33)),4./rough);
        vec3 metal=tint*(sky*.6+afternoon*.28)*(.72+rough+.25*rim);
        metal*=mix(1.,panel-.73*rib+.46*line,fade);
        gl_FragColor=vec4(metal*(.34+.66*max(n.y,0.)),0.);
        return;
      }
      if(k==1.){
        vec3 M=n;
        color=rockSkin(p,M,id,vec3(.086,.082,.078),vec3(.300,.274,.236),.9);
        color*=mix(vec3(.25,.47,.17),vec3(1.),smoothstep(.01,.28,p.y+.119*grain-.12));
        if(p.x>8.&&p.x<13.5&&p.z>38.&&p.z<41.6){
          // Faint folded quartz and sheltered green around the embedded foot.
          float stratum=p.x*13.1-p.y*19.6+6.1*p.z+3.4*a.g+1.8*b.r;
          float line=smoothstep(.925,.994,sin(stratum))*(1.-smoothstep(.1,1.7,fwidth(stratum)));
          color*=vec3(.85,.936,.986)*(.774+.28*a.r+.21*b.b);
          color+=vec3(.038,.032,.026)*line*(.39+.61*a.b);
          color*=mix(vec3(.337,.463,.176),vec3(1.),smoothstep(.238,.402,p.y+.139*(grain-1.)));
        }
        n=M;
      }else if(k==2.||k==16.){
        float g=grain+.45*noiseAt(q*.129).r+.327*id;
        color=mix(vec3(.026,.042,.012),vec3(.158,.185,.048),sat(g-.848));
        color*=k==2.?max(.07,.43+.57*n.y)*(.29+.49*a.a+.44*b.r+.392*m.b+.28*noiseAt(q*11.7).r):.94+.12*m.g;
        if(k==2.&&p.x>8.&&p.x<13.5&&p.z<41.6){
          color*=vec3(.679,.826,.777)*(.57+.43*smoothstep(.003,.118,p.y));
          color+=vec3(.01,.014,.003)*pow(1.-sat(dot(n,v)),3.);
        }
        n=normalize(n+.51*(a.abr-.5));
      }else if(k==3.||k==9.){
        vec4 d=noiseAt(q*.193);
        float pits=grain-.66+.61*d.a;
        float r=sin(42.*(length((p.xz-vec2(.11,36.45))*vec2(1.,.87))+.019*a.g));
        float comb=(1.-smoothstep(.016,.11,fwidth(p.z)))*smoothstep(32.,34.,p.z);
        float trace=.067*comb*r;
        // Bend two families of rake marks around the moss knolls.
        vec2 garden=p.xz-vec2(11.72,50.16);
        float rake=garden.x+.92*sin(.79*garden.y)+.26*sin(garden.y*1.727+.51*garden.x);
        float wave=cos(67.*(rake+.012*d.g));
        float ripple=length((garden-vec2(-1.91,.6))*vec2(.97,.79));
        float rings=cos(79.*(ripple+.008*a.g));
        float rakeMix=smoothstep(7.64,8.15,p.x)*smoothstep(43.7,45.42,p.z);
        float aa=1.-smoothstep(.015,.058,max(fwidth(ripple),fwidth(rake)));
        trace=mix(trace,.164*aa*mix(rings,wave,smoothstep(2.27,3.15,ripple)),rakeMix);
        color=k==9.?vec3(.336,.31,.273)*(.39+.93*pits+trace):
          mix(vec3(.304,.282,.245),vec3(.456,.426,.375),id)*(.78+.34*pits+.18*(m.g-.5));
        if(k==9.){
          // The same crushed granite as in the beds beside it, chip by chip.
          float macro=noiseAt(p.xz*.31).g;
          vec4 chips=grainsAt(p.xz*.47,macro),crumbs=grainsAt(p.zx*1.13+4.7,macro);
          vec2 lean=normalize(sun+vec2(1e-4));
          float turned=max(.25,1.+2.3*dot(chips.xy-.5,-lean)),low=(.50+.62*crumbs.b)*(.35+.65*crumbs.a)*(1.+.8*dot(crumbs.xy-.5,-lean));
          float stone=max(.038,mix(low*.72,(.70+1.12*chips.b+.34*smoothstep(.8,1.,chips.b)-.40*(1.-smoothstep(.02,.11,chips.b)))*turned*(.52+.56*chips.a),smoothstep(.16,.80,chips.a))+.30*(macro-.5));
          color=vec3(.336,.31,.273)*(stone*1.02+trace);
        }
        if(k==9. && p.x<8. && p.z>32.2){
          // Dark flecks settle in the gravel strips along the drive.
          // Filter the fine aggregate before its size falls below a pixel.
          float detail=1.-smoothstep(.005,.038,max(fwidth(p.x),fwidth(p.z)));
          vec4 chip=noiseAt(p.xz*3.731);
          float tooth=smoothstep(.32,.71,chip.r*.63+chip.g*.37);
          color*=vec3(.84,.856,.87)*(.89+.22*b.b+.38*detail*(tooth-.5));
          n=normalize(n+vec3(chip.g-.5,0.,chip.b-.5)*detail*.371);
        }
        if(k==3.&&p.x<8.){
          vec4 fine=noiseAt(q*9.83);
          float pores=smoothstep(.649,.832,fine.b+.14*b.g);
          float salt=smoothstep(.64,.86,fine.g+.09*a.r);
          float sweep=(p.x*.267+p.z*2.799+.7*b.r+.592*a.g);
          float line=(1.-smoothstep(.011,.056,abs(fract(sweep)-.5)))*(1.-smoothstep(.029,.167,fwidth(sweep)));
          // Pale granite plaques. Tone along the saw-cut edge and a
          // broad grazing reflection are shared by both wheel paths.
          vec2 tile=vec2(min(min(abs(p.x-1.785),abs(p.x-3.525)),min(abs(p.x-5.43),abs(p.x-7.17))),
                         abs(fract((p.z-32.88)/1.46+.5)-.5)*1.46);
          float margin=min(.775-tile.x,.701-tile.y);
          float edge=1.-smoothstep(.001,.022+fwidth(margin),margin+.006*b.b);
          color*=.939+.143*salt-.107*pores-.042*line-.141*edge;
          color*=mix(vec3(1.),vec3(.936,.971,1.01),.4+.43*id);
          n=normalize(n+.081*(fine.gbr-.5));
          add+=vec3(.063,.063,.06)*pow(1.-sat(dot(v,n)),4.)*(.6+.4*m.g)*(1.-.7*shadow);
        }
        float h=textureLod(atlas,uv,2.5).g*7.08333-.7;
        shade*=1.-.36*smoothstep(.005,.24,h);
        // The path lights are too thin for the shade map, so each throws its own: a post in the sun, dark at its foot.
        vec2 foot=vec2(p.x<4.5?.53:8.438,p.z<38.?35.1:40.97);
        if(p.x>9.6)foot=p.x>15.?vec2(17.63,42.03):vec2(12.57,40.25);
        vec2 toPost=foot-p.xz;
        float up=clamp(dot(toPost,sun)/max(dot(sun,sun),1e-4),0.,.548);
        vec2 off=abs(toPost-sun*up);
        shadow=max(shadow,1.-smoothstep(.058-.05*up,.070+.10*up,max(off.x,off.y)));
        vec2 beside=max(abs(toPost)-.076,0.);
        shade*=1.-.58*exp(-length(beside)/.045);
        // Warm pools below low, shielded lights at the paving edge.
        vec2 lamp=vec2(min(abs(p.x-.53),abs(p.x-8.438)),min(abs(p.z-35.1),abs(p.z-40.97)));
        add+=vec3(.5,.21,.059)*(.28+dusk)*exp(-2.36*length(lamp));
      }else if(k==4.){color=vec3(.014,.015,.016);s=.034;}
      else if(k==5.){add=vec3(2.67,1.368,.46);}
      else if(k==6.||k==7.||k==8.){
        vec2 f=abs(n.y)>.6?p.xz:vec2(p.x+p.z,p.y);
        color=board(k==6.?f.yx:f,id);
        if(k==6. && p.z>31.8 && p.z<32.55){
          float post=p.x<2.?.55:p.x>6.?8.447:4.48;
          float gap=abs(post-4.48)<.05?.477/6.:1.056/14.;
          float edge=abs(fract((p.x-post)/gap)-.5);
          float reveal=smoothstep(.208,.39,edge);
          color*=vec3(.825,.86,.942)*(.92+.104*id*.09-.136*reveal);
          color*=.77+.23*smoothstep(.17,.61,p.y)*(1.-smoothstep(2.29,2.62,p.y));
        }
        if(k==8.){
          // Charred cedar: black, but wood. The burnt grain stands in ridges, and each ridge holds a thread of the sky.
          float ridge_=boardGrain(f,id*7.3+1.7).x;
          color=color*vec3(.165,.196,.252)*(1.+1.5*ridge_)+.0045;
          add+=sky*vec3(1.05,1.,.93)*(.0035+.050*pow(1.-sat(dot(v,n)),3.))*(.35+1.7*sat(ridge_+.35));
        }
        if(n.y<-.65)color*=.61;
        s=.023;
      }else if(k==10.){
        color=vec3(.457,.402,.327)*(.812+.165*grain);
        if(n.y>.72)color*=.62;
        if(p.z<32.25&&p.x<9.&&n.y>.72){
          // Fine contraction joint cut into the slab under the jamb.
          float joint=min(abs(p.x-4.48),abs(p.z-28.66));
          color*=1.-.33*(1.-smoothstep(.002,.006+fwidth(joint),joint));
          color*=.979+.054*b.g;
          s=.089;
          // Power-floated and sealed: the strips, the lockers and the cars stand in it, softly.
          if(inBay>0.){
            float buff=.72+.5*noiseAt(q*.31).g;
            vec3 M=normalize(n+vec3(a.g-.5,0.,a.b-.5)*.007);
            vec3 R=reflect(-v,M);R.y=max(R.y,.004);
            vec4 seen=parked(p,R);
            vec3 mirror=mix(bayRoom(p,R,.30),seen.rgb,seen.a);
            float f=.05+.72*pow(1.-sat(dot(M,v)),4.);
            add+=mirror*f*buff*inBay*(1.-.55*joint);
            color*=1.-.35*f*inBay;
          }
        }
      }else if(k==32.){
        float across=abs(fract(p.x*27.)-.5);
        float slot=(1.-smoothstep(.11,.16+fwidth(p.x)*9.,across))*(1.-smoothstep(.03,.085,fwidth(p.x)));
        slot*=1.-smoothstep(.031,.038,abs(p.z-32.694));
        color=vec3(.096,.087,.076)*(1.-slot*.91);
        add=vec3(.026,.032,.036)*(.85+.15*grain)*(1.-slot);
      }else if(k==11.){
        color=vec3(.17,.097,.055)*(.47+.57*grain);
      }else if(plant){
        color=mix(vec3(.016,.045,.008),vec3(.202,.246,.043),id)*(.59+.47*tag.w);
        if(k==12.)color=mix(vec3(.195,.018,.005),vec3(.78,.139,.029),id);
        if(k==15.)color=mix(vec3(.91,.815,.73),vec3(.62,.174,.118),id);
        if(p.x>9.&&p.x<13.2&&p.z>33.&&p.z<41.25){
          if(k==13.)color=mix(vec3(.012,.036,.009),vec3(.097,.176,.036),id)
            *(.41+.78*tag.w+.14*abs(tag.z));
          if(k==15.)color=mix(vec3(.26,.161,.028),vec3(.83,.795,.682),smoothstep(.19,.97,tag.w));
        }
      }else if(k==20.||k==21.||k==22.||k==23.){
        // The bodywork mirrors the bay it stands in: the strips overhead, the
        // oak lockers behind, and the drive, the planting and the sky outside.
        vec3 R=reflect(-v,n);
        float nv=sat(dot(n,v));
        float fresnel=.045+.955*pow(1.-nv,5.);
        vec3 crisp=bayRoom(p,R,.035);
        if(k==20.||k==21.){
          // Two coats: a pigmented base with a broad sheen, then the clear lacquer.
          vec3 broad=bayRoom(p,normalize(R+n*.55),.34);
          float scale=max(fwidth(p.x),max(fwidth(p.y),fwidth(p.z)));
          float sparkle=(noiseAt(q*.518).a-.5)*(1.-smoothstep(.002,.01,scale));
          color=k==20.?vec3(.50,.525,.505):vec3(.041,.061,.075);
          vec3 sheen=k==20.?vec3(.085,.084,.08):vec3(.168,.264,.330);
          add+=broad*sheen*(1.+.7*sparkle)*(.45+.55*nv);
          // Orange peel keeps the lacquer from reading as a perfect mirror.
          vec3 wavy=normalize(n+.012*(noiseAt(p.xz*.9+p.yy*.7).rgb-.5));
          add+=bayRoom(p,reflect(-v,wavy),.03)*fresnel*1.15;
          // Daylight arrives through the open door only, so the form turns away from it.
          float faced=sat(.36+.50*n.z+.30*n.y);
          color*=(.30+.95*faced*faced)*(.62+.38*smoothstep(.16,.62,p.y));
        }else if(k==22.){
          color=vec3(.008,.012,.014);
          // Coated glass gives back more of what is over it than paint does.
          add+=crisp*(fresnel*1.25+.075);
          if(p.z>30.11){add*=id>.56?1.1:.8;}
          else if(p.y>.84){
            // A dim cabin behind the tint: headliner, seat tops, dashboard line.
            float h=(p.y-(p.x<4.3?.915:.784))/(p.x<4.3?.64:.532);
            float across=p.x-(p.x<4.3?2.655:6.3),one=abs(across)-.36,soft=max(fwidth(p.y)*1.5,.012);
            // Two seats with rounded shoulders and a headrest on each, the wheel in front of one, and daylight from the
            // rear window over them.
            float back=length(max(abs(vec2(one,h-.24))-vec2(.115,.16),0.))-.055,rest=length(max(abs(vec2(one,h-.60))-vec2(.052,.030),0.))-.045;
            float seat=1.-smoothstep(-soft,soft*1.5,min(back,rest));
            float wheel=smoothstep(soft*1.4,.0,abs(length(vec2(across-.36,(h-.10)*.62))-.17)-.006);
            float rear=smoothstep(.52,.0,abs(across))*smoothstep(.16,.5,h)*(1.-smoothstep(.72,.95,h));
            add+=(vec3(.016,.0155,.015)+vec3(.052,.036,.022)*rear)*(1.-.80*seat)*(1.-.5*wheel)*smoothstep(-.05,.35,h)*pow(nv,.7);
            add*=mix(1.,.30,smoothstep(.80,.93,h));
          }
        }else{
          color=vec3(.055,.056,.054);
          vec3 satin=bayRoom(p,normalize(R+n*.2),.16);
          add+=satin*vec3(.56,.57,.56)*(id>.34&&id<.5?.62:.95)*(.55+.45*sat(n.y*.5+.5));
          add+=sky*vec3(.10,.105,.11)*pow(max(abs(n.x),0.),5.);
        }
        s=.3;
      }else if(k==26.){
        color=vec3(.015,.016,.017)*(.73+.41*b.r);
        float rubber=pow(1.-sat(dot(n,v)),2.);
        add+=vec3(.019,.022,.024)*(.37+.64*rubber)*smoothstep(.014,.134,p.y);
        if(id>.6){
          float centre=p.x<4.3?2.655:6.3;
          float radius=p.x<4.3?.353:.333;
          vec2 d=vec2(p.y-radius-.0175,min(abs(p.z-26.568),abs(p.z-29.354)));
          float band=length(d)/radius;
          float bead=1.-smoothstep(.004,.014+fwidth(band),abs(band-.82));
          add+=vec3(.018,.017,.016)*bead*smoothstep(.862,.929,abs(centre-p.x));
        }
      }
      else if(k==31.){
        // Satin, machined rotors. Soften the circular tool marks once the
        // projected pitch reaches a pixel. Let the recess occlude the edge.
        vec2 local=vec2(p.y-(p.x<4.3?.3705:.3505),min(abs(p.z-26.568),abs(p.z-29.354)));
        float r=length(local);
        float turned=cos(898.*r)*(1.-smoothstep(.001,.005,fwidth(r)));
        color=vec3(.19,.18,.16)*(.78+.12*turned+.12*grain);
        add=vec3(.066,.069,.071)*(.7+.3*sin(2.*atan(local.x,local.y)+.42))*smoothstep(.04,.115,r);
      }
      else if(k==30.){color=vec3(.176,.006,.003);add=vec3(.315,.012,.002)*(.84+.14*n.z*n.z);}
      else if(k==27.){
        float d=min(abs(p.x-2.655),abs(p.x-6.3));
        add=d>.791&&d<.806&&p.y<(p.x<4.3?.628:.571)?vec3(.39,.136,.026):vec3(.78,.784,.733);
      }
      else if(k==28.){
        // Fair-faced panels, tinted dark, with a tight shadow gap and the four tie holes.
        vec2 face=abs(n.x)>.7?p.zy:p.xz;
        vec4 cloud=noiseAt(face*.21+.37),pore=noiseAt(face*1.7);
        color=vec3(.105,.092,.083)*(.74+.34*(cloud.r+cloud.a-1.)+.30*pore.b+.16*(m.r-.5));
        if(abs(n.x)>.7){
          vec2 g=vec2((p.z-25.2)/1.42,(p.y-.02)/1.31),e=abs(fract(g)-.5);
          float w=max(fwidth(p.z),fwidth(p.y));
          float gap=min((.5-e.x)*1.42,(.5-e.y)*1.31);
          color*=1.-.62*(1.-smoothstep(.003,.006+w,gap));
          vec2 tie=(abs(fract(g)-.5)-vec2(.31,.29))*vec2(1.42,1.31);
          color*=1.-.6*(1.-smoothstep(.011,.014+w,length(tie)))*(1.-smoothstep(.01,.03,w));
          color*=.93+.14*fract(sin(dot(floor(g),vec2(12.7,4.1)))*43.7);
        }
        add+=color*vec3(1.35,1.02,.66)*strips(p,n)*1.15;
        add+=bayRoom(p,reflect(-v,n),.3)*.6*pow(1.-sat(dot(n,v)),5.);
      }
      float key=max(dot(n,L),0.);
      if(plant)key=.31+.58*abs(dot(L,n))+.42*pow(max(dot(-L,v),0.),3.);
      vec3 light=sky*(.315+.156*n.y)+afternoon*(1.-shadow)*key*1.66;
      light+=sky*.19*s*pow(1.-sat(dot(v,n)),2.);
      float wash=1.-smoothstep(.0,1.5,abs(p.z-32.35));
      float dx=min(abs(p.x-.564),min(abs(p.x-4.48),abs(p.x-8.412)));
      float cone=(1.-smoothstep(2.72,3.64,p.y))*exp(-dx*dx/(.047+.042*(3.8-p.y)*(3.8-p.y)));
      light+=vec3(1.2,.602,.26)*cone*wash*(.479+dusk);
      if(inBay>0.){
        float rear=smoothstep(24.19,31.97,p.z);
        float gx=min(abs(p.x-2.655),abs(p.x-6.3));
        vec3 interior=sky*(.091+.196*rear+.145*max(n.y,0.))+
          vec3(.49,.286,.137)*(.26+.77*exp(-.975*gx*gx))*(1.-.55*rear);
        float bounce=exp(-2.18*abs(p.z-25.15)-2.71*abs(p.y-.118));
        interior+=vec3(1.24,.644,.237)*bounce;
        interior*=.72+.28*smoothstep(.01,.52,min(abs(p.x-.414),abs(p.x-8.585)));
        light=mix(light,interior,inBay);
        if(k==10.&&n.y>.72){
          float car=boxDistance(vec2(gx,p.z-28.02),vec2(.798,2.014));
          shade*=.09+.91*smoothstep(-.028,.49,car);
          float axle=min(abs(p.z-26.568),abs(p.z-29.354));
          vec2 tread=vec2((gx-.827)/.134,axle/.163);
          shade*=1.-.83*exp(-dot(tread,tread));
          shade*=.36+.64*smoothstep(0.,.31,abs(p.x-4.48));
        }
      }
      if(k!=9.&&k!=3.&&k!=16.&&k!=10.)shade*=.584+.416*floorY;
      // The strip of moss under the stepping stones is batched with
      // the drive, but the dry garden's front crosses it from the east.
      vec3 lit=color*light*shade+add;
      if(k==16. && p.x>24.)
        gl_FragColor=surveySurface(lit,${host.SerraSurvey.front('yard','p','dryPhase')});
      else gl_FragColor=vec4(clamp(lit,0.,400.),0.);
    }`;
  // A compact pearl estate and a lower graphite coupe. The glazing,
  // belt, shoulder and haunch all follow the same longitudinal sections.
  function motor(b,x,tall,low=false){
    const z=27.985, paint=tall?PEARL:SLATE,r=tall?.353:.333;
    const axle=[-1.417,1.369],W=tall?.936:.943;
    const top=tall?1.555:1.316,base=tall?.915:.784;
    const Y=r+.0175, opening=r+.038;
    function loft(rows,section,type,seal=false){
      const g=new T.BufferGeometry(),points=[],index=[];
      rows.forEach((row,i)=>{
        const [Z,w,h,c]=row;
        const line=section(Z,w,h,c);
        for(let j=0;j<line.length;j++){
          const [a,y]=line[j],k=points.length/3;
          points.push(x+a,y,z+Z);
          if(i&&j)index.push(k-line.length-1,k-1,k,k-line.length-1,k,k-line.length);
        }
      });
      // Roll the hood into the bumper. Duplicate the end rings for a
      // crisp edge between the bodywork and the vertical return.
      if(seal){
        const n=points.length/(3*rows.length);
        for(const first of [0,n*(rows.length-1)]){
          const start=points.length/3,outer=points[3*first+2];
          points.push(x,.425,outer);
          for(let i=0;i<n;i++){
            const j=3*(first+i);
            points.push(points[j],points[j+1],outer);
            index.push(start,start+1+i,start+1+(i+1)%n);
          }
        }
      }
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('uv',new T.BufferAttribute(new Float32Array(points.length/3*2),2));
      g.setIndex(index);g.computeVertexNormals();b.add(g,type,0,0,0,0);
    }
    const body=[[-2.33,.764,.68],[-2.245,.852,.771],[-2.06,.924,base],[-1.76,W,base+.021],
      [-.52,W-.013,base],[.87,W-.018,base],[1.25,W,base-.001],[1.78,W,base-.051],
      [2.096,.921,base-(tall?.123:.112)],[2.243,.86,base-(tall?.203:.181)],[2.332,.742,base-(tall?.279:.243)]];
    const {line,rod}=host.SerraLiving.tools;
    const Z=V(0,0,1);
    // Keep the original wheelbase and overhangs. Match the tangent at the
    // crown of every panel without overshooting the measured ordinates.
    function profile(rows){
      const slopes=rows.slice(1).map(([u,w,h],i)=>{
        const prev=rows[i],d=u-prev[0];
        return [(w-prev[1])/d,(h-prev[2])/d];
      });
      const tangent=rows.map((_,i)=>[0,1].map(j=>{
        const a=(slopes[i-1]||slopes[i])[j],c=(slopes[i]||slopes[i-1])[j];
        return a*c>0?2*a*c/(a+c):0;
      }));
      return rows.flatMap((row,i)=>{
        if(!rows[i+1])return [row];
        const last=rows[i+1],d=last[0]-row[0],n=Math.max(3,Math.ceil(d/(low?.08:.045)));
        return Array.from({length:n},(_,k)=>{
          const t=k/n,s=1-t;
          const blend=j=>s*s*(1+2*t)*row[j+1]+(3-2*t)*t*t*last[j+1]+
            d*s*t*(s*tangent[i][j]-t*tangent[i+1][j]);
          return [row[0]+t*d,blend(0),blend(1)];
        });
      });
    }
    const stations=profile(body);
    function stamping(u){
      const i=stations.findIndex(q=>q[0]>=u);
      if(i<=0)return stations[i===0?0:stations.length-1];
      const [v,w,h]=stations[i-1],end=stations[i],t=(u-v)/(end[0]-v);
      return [u,w+t*(end[1]-w),h+t*(end[2]-h)];
    }
    // Resolve the opening by angle. Near the hub centre a uniform grid
    // would turn the bottom of the wheel arch into a long diagonal.
    const arcSteps=low?16:32;
    const rings=axle.map(hub=>Array.from({length:arcSteps+1},(_,i)=>{
      const t=PI*i/arcSteps;
      return [...stamping(hub-opening*cos(t)),Y+opening*sin(t)];
    }));
    const rows=stations.filter(([u])=>axle.every(a=>Math.abs(u-a)>opening+.016));
    for(const ring of rings){
      const left=ring[0][0],right=ring[arcSteps][0];
      rows.push(stamping(left-.012),ring[0],...ring.slice(1),stamping(right+.012));
    }
    rows.sort((a,b)=>a[0]-b[0]);
    loft(rows,(u,w,h,arch=.19+.205*Math.max(0,u-1.8))=>{
      const dz=min(...axle.map(a=>Math.abs(a-u)));
      const lip=Math.max(h+.048*Math.exp(-5.7*dz*dz),arch+.075);
      const side=[[w-.103,arch-.011],[w-.049,arch-.012],[w-.017,arch],
        [w-.004,arch+.018],[w,lip*.535+arch*.465],[w-.009,lip-.037],
        [w-.026,lip-.018],[w-.051,lip+.003],[w-.083,lip+.013],
        [w-.133,h+.022],[w-.217,h+.018],[w*.722,h+.035],[w*.594,h+.043]];
      return [...side.map(([a,y])=>[-a,y]),[0,h+.052],...side.reverse()];
    },paint,true);
    const glass=[[-2.046,.829,base+.039],[-1.9,.825,tall?1.256:.911],[-1.48,.761,tall?top-.07:1.131],
      [-.961,.727,top-.011],[-.27,.718,top],[.248,.71,top-.034],[.447,.732,top-.087],[1.133,.822,base+.028]];
    const canopy=profile(glass);
    loft(canopy,(u,w,h)=>{
      const left=[[-.871,base],[-w-.01,h-.064],[-w,h-.038],[-w+.036,h-.021],[-.543,h],[-.28,h+.014]];
      return [...left,[0,h+.019],...left.reverse().map(([a,y])=>[-a,y])];
    },GLASS);
    const peak=canopy.filter(([u])=>u>=glass[tall?2:3][0]&&u<=.447);
    loft(peak,(u,w,h)=>{
      const side=[[w+.006,h-.047],[w-.016,h-.014],[w-.059,h+.006],[w-.185,h+.02],[w*.57,h+.033]];
      return [...side.map(([a,y])=>[-a,y]),[0,h+.043],...side.reverse()];
    },paint);
    const along=(type,pts,radius)=>line(b,type,pts,radius,.3,Math.max(12,pts.length),6);
    for(const side of [-1,1]){
      const pillar=([u,w,h])=>V(x+side*w,h-.033,z+u);
      along(paint,canopy.filter(([u])=>u>=.235).map(pillar),.032);
      along(paint,canopy.filter(([u])=>u<glass[tall?2:3][0]+.025).map(pillar),.042);
      along(ALLOY,canopy.map(([u])=>V(x+.863*side,base+.031,z+u)),.008);
      const pillarU=tall?-.365:-.712;
      const [,fw,fy]=canopy.find(([u])=>u>pillarU);
      rod(b,IRON,V(x+.869*side,base+.03,z+pillarU),V(x+side*fw,fy-.025,z+pillarU-.059),.036,.027);
      // A fine shut line follows each hood crease. An inset rubber wiper
      // and flush sill trim break up the broad painted surfaces.
      along(IRON,rows.filter(([u])=>u>1.15&&u<2.246)
        .map(([u,w,h])=>V(x+side*w*.594,h+.043,z+u)),.0043);
      if(side>0){
        const [,tw,th]=stamping(2.246);
        along(IRON,Array.from({length:17},(_,i)=>{const t=i/8-1,q=t*t;return V(x+t*tw*.594,th+.051-.009*q,z+2.246)}),.0038);
      }
      along(IRON,[V(x+side*.626,base+.077,z+1.071),V(x+side*.389,base+.085,z+1.081),V(x+side*.022,base+.081,z+1.093)],.008);
      b.box(RUBBER,x+side*.905,.206,z-.02,.073,.068,1.958,.019);
      for(const U of (tall?[-.966,-.058,.938]:[-.937,.941])){
        along(IRON,[V(x+side*(W-.018),.229,z+U*.961),V(x+side*(W-.011),.46,z+U),
          V(x+side*(W-.023),base-.051,z+U-.024),V(x+side*.866,base+.031,z+U-.052)],.0045);
      }
    }
    // A swept return around both corners. The intake, reveals and light
    // guides use the same curvature so their highlights travel together.
    function nose(u){
      const d=Math.max(0,Math.abs(u)-.714);
      return 2.365-.043*u*u-3.87*d*d;
    }
    function band(type,a,c,bottom,height,depth,bevel,steps,angle=0){
      // Sections run from the return behind the top to the underside.
      const start=b.p.length/3;
      const end=Math.min(bevel,height*.44,(c-a)*.22);
      const profile=[[0,-.068,0,1],[0,-end,0,1],[.29*end,-.29*end,.707,.707],
        [end,0,1,0],[height-end,0,1,0],[height-.29*end,-.29*end,.707,-.707],
        [height,-end,0,-1],[height,-.068,0,-1]];
      const m=profile.length;
      for(let j=0;j<=steps;j++){
        const t=j/steps,u=a+(c-a)*t,amount=Math.abs(u);
        // Roll up the underside toward the tires. Keep the top seam
        // level so the hood and lights stay aligned with the fenders.
        const tEdge=min(1,max(0,(amount-.34)/.32));
        const kick=tEdge*tEdge*(3-2*tEdge);
        const rise=angle*(amount-(Math.abs(a)+Math.abs(c))*.5);
        const dx=Math.sign(u)*(.086*amount+7.74*Math.max(0,amount-.714));
        const curve=1/sqrt(1+dx*dx);
        for(let k=0;k<m;k++){
          const [drop,offset,nz,ny]=profile[k],i=start+j*m+k;
          const curl=bottom<.24?.106*(type===paint?drop/height:1):
            bottom<.4&&Math.min(Math.abs(a),Math.abs(c))>.54?.051:0;
          b.point(x+u,bottom+height-drop+rise+kick*curl,z+nose(u)+depth+offset,
            dx*curve*nz,ny,curve*nz,type);
          if(j&&k)b.i.push(i-m-1,i-m,i,i-m-1,i,i-1);
        }
      }
      for(const j of [0,steps]){
        const i=start+j*m;
        for(let k=2;k<m;k++){
          if(j)b.i.push(i,i+k-1,i+k);
          else b.i.push(i,i+k,i+k-1);
        }
      }
    }
    band(paint,-.89,.89,.195,tall?.387:.337,0,.049,low?20:38);
    b.box(paint,x,.445,z-2.158,1.756,.422,.376,.126,0,4);
    const grille=tall?.433:.522;
    band(RUBBER,-grille,grille,.268,tall?.237:.186,.006,.012,12);
    const count=tall?6:4;
    for(let j=0;j<count;j++){
      const span=grille-.017-.022*j/count;
      band(IRON,-span,span,.288+j*(tall?.037:.043),.012,.012,.003,6);
    }
    band(ALLOY,-grille,grille,tall?.5:.451,.007,.013,.003,10);
    // A number plate in its holder, with raised figures. The two cars have different ones.
    {
      const py=tall?.372:.345,pz=z+2.392;
      b.box(RUBBER,x,py,pz-.010,.352,.124,.018,.006);
      b.box(PEARL,x,py,pz,.332,.106,.006,.003);
      const seg={a:[0,1,.8,0],b:[1,.5,0,.8],c:[1,-.5,0,.8],d:[0,-1,.8,0],e:[-1,-.5,0,.8],f:[-1,.5,0,.8],g:[0,0,.8,0]};
      const digit=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
      (tall?[2,8,-1,1,6]:[7,3,-1,0,9]).forEach((q,i)=>{
        const u=x+(i-2)*.056;
        if(q<0){b.box(IRON,u,py,pz+.0035,.022,.008,.003);return;}
        for(const c of digit[q]){const [sx,sy,w,h]=seg[c];b.box(IRON,u+sx*.0145,py+sy*.031,pz+.0035,w?.038:.012,h?.036:.012,.003);}
      });
    }
    band(RUBBER,-.821,.821,.177,.05,.006,.017,low?18:34);
    band(tall?IRON:ALLOY,-.66,.66,.218,.008,.014,.003,24);
    b.box(IRON,x,.233,z-2.244,1.55,.116,.204,.053,0,3);
    b.box(RUBBER,x,.483,z-2.344,.524,.141,.029,.014);
    b.box(ALLOY,x,.482,z-2.36,.433,.103,.009,.004);
    for(const side of [-1,1]){
      const outward=V(side,0,0);
      for(const u of axle){
        const C=z+u;
        const disc=(k,a,rad,d)=>b.disc(k,x+side*a,Y,C,rad,d,outward);
        // Spin a closed tire profile about the measured axle, with a
        // crowned tread, two grooves, rolled shoulders and a rim bead.
        const band=low?[[.654,-.094],[.925,-.103],[1,-.064],[1,.063],[.954,.10],[.84,.113],[.683,.105],[.654,-.094]]:[[.654,-.094],[.778,-.11],[.91,-.106],[.978,-.089],[1,-.064],
          [1,-.032],[.987,-.028],[1,-.024],[1,.028],[.987,.032],[1,.036],[1,.063],
          [.981,.092],[.938,.106],[.84,.113],[.781,.111],[.683,.105],[.651,.095],[.654,-.094]];
        const tire=new T.LatheGeometry(band.map(([rr,a])=>new T.Vector2(r*rr,a)),low?32:56);
        tire.rotateZ(-side*PI/2);b.add(tire,RUBBER,.742,x+side*.827,Y,C);
        // A dark, horseshoe-shaped inner return hides the daylight
        // between the body shell and the tire without crossing the floor.
        const ring=rings[axle.indexOf(u)];
        const inner=[...ring[0]],last=[...ring[arcSteps]];
        inner[3]=last[3]=.182;
        inner[0]-=.012;last[0]+=.012;
        loft([inner,...ring,last],(a,w,h,y)=>[
          [side*(w-.034),y-.009],[side*.662,y-.009],[side*.662,.17]
        ],RUBBER);
        disc(IRON,.806,r*.684,.166);
        disc(BRAKE,.899,r*.507,.018);
        disc(IRON,.914,r*.305,.014);
        const rolled=[[.64,.841],[.66,.887],[.679,.921],[.672,.942],
          [.631,.946],[.611,.936],[.61,.86],[.64,.841]];
        const barrel=new T.LatheGeometry(rolled.map(([f,q])=>new T.Vector2(r*f,q)),low?32:48);
        barrel.rotateZ(-side*PI/2);
        b.add(barrel,ALLOY,.43,x,Y,C);
        disc(ALLOY,.935,r*.182,.045);
        disc(RUBBER,.961,r*.092,.009);
        disc(ALLOY,.967,r*.078,.006);
        if(!low)b.box(IRON,x+side*.914,Y+.027,C+.128,.029,.134,.044,.014);
        // Each spoke has a recessed back and a polished, tapered face.
        // A pair shares a root, then opens to meet the turned rim.
        function spoke(angle,branch){
          const rows=[[.143,.935,.016,.0],[.29,.93,.014,.06],[.503,.945,.012,.122],[.636,.94,.014,.152]];
          const steps=low?4:6,points=[],idx=[];
          for(const [rr,q,w,turn] of rows){
            const a=angle+branch*turn;
            for(let m=0;m<steps;m++){
              const h=2*PI*m/steps;
              const xOut=q+.012*cos(h),t=w*sin(h),rad=r*rr;
              const j=points.length/3;
              points.push(side*xOut,rad*cos(a)-t*sin(a),rad*sin(a)+t*cos(a));
              if(j>=steps){
                const next=m===steps-1?j-steps+1:j+1;
                idx.push(j-steps,j,next,j-steps,next,next-steps);
              }
            }
          }
          const g=new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute(points,3));
          g.setAttribute('uv',new T.BufferAttribute(new Float32Array(points.length/3*2),2));
          g.setIndex(idx);g.computeVertexNormals();
          b.add(g,ALLOY,.38,x,Y,C);
        }
        const count=tall?7:5;
        for(let j=0;j<count;j++){
          const a=j*PI*2/count;
          spoke(a,-1);spoke(a,1);
        }
        if(!low)for(let j=0;j<5;j++){
          const a=j*PI*2/5+.41;
          const nut=new T.CylinderGeometry(.008,.008,.006,6);
          nut.rotateZ(PI/2);
          b.add(nut,IRON,.12,x+side*.96,Y+cos(a)*.045,C+sin(a)*.045);
        }
        const rim=[inner,...ring,last].map(([a,w,h,y])=>
          V(x+side*(w-.01),y+.004,z+a));
        along(tall?RUBBER:paint,rim,.013);
      }
      rod(b,IRON,V(x+.826*side,base+.06,z+.652),V(x+side*1.014,base+.128,z+.681),.027,.021);
      const shell=new T.SphereGeometry(1,22,13);shell.scale(.119,.052,.077);
      b.add(shell,paint,.16,x+side*1.016,base+.128,z+.674);
      b.disc(GLASS,x+side*1.016,base+.129,z+.628,.041,.021,Z);
      // Reflectors sit behind the running lights. A warm marker
      // wraps around each corner, just inside the bezel.
      const H=tall?.585:.531,tilt=tall?.049:.105;
      const lamp=(material,u,v,y,height,depth,bevel,n=10,slope=tilt)=>
        band(material,side>0?u:-v,side>0?v:-u,y,height,depth,bevel,n,slope);
      lamp(paint,.405,.854,H-.062,.116,-.002,.022);
      lamp(RUBBER,.421,.846,H-.046,.086,.005,.011);
      lamp(GLASS,.436,.836,H-.038,.068,.008,.008);
      for(const dist of [.548,.663]){
        const y=H-.009+tilt*(dist-.633);
        const axis=V(side*.086*dist,0,1).normalize();
        b.disc(IRON,x+side*dist,y,z+nose(dist)+.009,.023,.006,axis);
        b.disc(GLASS,x+side*dist,y,z+nose(dist)+.013,.019,.005,axis,.58);
        if(!low)b.disc(ALLOY,x+side*dist-.003,y+.007,z+nose(dist)+.016,.005,.002,axis);
      }
      lamp(IRON,.787,.81,H-.039,.059,.012,.004,3,0);
      lamp(LED,.793,.804,H-.035,.049,.014,.004,3,0);
      const start=tall?.444:.427;
      lamp(LED,start,.831,H+.017,.009,.015,.003);
      if(tall){
        lamp(LED,.762,.832,H-.017+tilt*.164,.009,.015,.003,5);
        lamp(LED,.823,.832,H-.017+tilt*.194,.043,.015,.003,2,0);
      }else{
        lamp(LED,.757,.831,H-.025+tilt*.161,.009,.015,.003,6,.28);
      }
      const edge=tall?.546:.608;
      lamp(RUBBER,edge,.8,.274,.131,.006,.014,9,0);
      for(let j=0;j<3;j++)lamp(IRON,edge+.011,.783,.294+j*.04,.013,.014,.004,7,0);
      lamp(ALLOY,edge+.021,.778,.378,.006,.015,.002,7,0);
      b.box(RUBBER,x+side*.584,.641,z-2.332,.438,.135,.044,.021,0,3);
      b.box(TAIL,x+side*.585,.657,z-2.359,.415,.052,.017,.008);
      b.box(TAIL,x+side*.66,.608,z-2.359,.256,.012,.017,.004);
      b.disc(ALLOY,x+side*.592,.237,z-2.346,.052,.052,Z);
      b.disc(IRON,x+side*.592,.237,z-2.374,.041,.004,Z);
      for(const u of (tall?[-.826,.084]:[-.617]))b.box(ALLOY,x+side*(W-.015),base-.114,z+u,.024,.025,.163,.011);
    }
  }

  function carport(b,cars,low){
    const box=(...a)=>b.box(...a);
    box(10,4.5,.001,28.31,8.62,.033,8.136);
    // Open sectional doors sit overhead in the two reveals.
    box(COAL,4.5,3.266,32.307,9.46,1.378,.205);
    for(let i=0;i<6;i++)box(COAL,4.5,2.712+i*.216,32.431,9.443,.205,.096,.006,.43+i*.325);
    box(IRON,4.49,3.906,32.496,9.754,.244,1.883,.012);
    box(IRON,4.49,4.048,32.483,9.79,.042,1.932,.004);
    box(OAK,4.5,3.751,32.952,9.55,.053,.931,.004,.24);
    for(const x of [.55,4.48,8.447]){
      const w=x===4.48?.477:1.056;
      box(IRON,x,1.35,32.024,w,2.7,.721,.006);
      const count=x===4.48?6:14;
      for(let j=0;j<count;j++)box(SCREEN,x-w*.5+(j+.5)*w/count,1.29,32.415,w/count-.023,2.58,.079,.004,.72*j+x);
      box(IRON,x,.114,32.411,w,.219,.139,.004);
      box(IRON,x,.217,32.421,w+.008,.012,.128,.003);
      // Short bronze caps separate the end grain from the splash zone.
      box(OAK,x,.224,32.415,w,.009,.103,.002,.54);
      box(IRON,x,3.718,32.809,.139,.028,.139);
      box(LAMP,x,3.694,32.809,.072,.018,.072);
    }
    // A folded metal return closes the bare wall end beside the entrance.
    box(IRON,9.095,1.36,32.216,.262,2.72,.034,.004);
    for(const x of [2.655,6.3]){
      // Sectional doors are parked on horizontal tracks. Each panel
      // returns at the sides, with roller shafts and a weather strip.
      for(let j=0;j<5;j++){
        const Z=32.32-(j+.5)*.493;
        box(COAL,x,2.592,Z,3.094,.071,.485,.009,.28+j*.129,2);
        box(IRON,x,2.553,Z-.229,3.08,.013,.019,.003);
        for(const side of [-1,1]){
          box(IRON,x+side*1.478,2.55,Z-.182,.082,.014,.116,.003);
          b.disc(IRON,x+side*1.542,2.579,Z-.176,.016,.157,V(1,0,0));
        }
      }
      box(RUBBER,x,2.555,32.324,3.092,.055,.034,.011);
      for(const side of [-1,1]){
        const X=x+side*1.581;
        box(IRON,X,2.584,30.978,.044,.074,2.566,.009);
        for(const stop of [30.031,31.295]){
          box(IRON,X,2.623,stop,.028,.065,.038);
          box(IRON,X,2.65,stop,.104,.011,.09);
        }
        box(ALLOY,X-side*.021,1.153,32.389,.012,2.298,.017,.004);
        box(IRON,X,1.203,32.41,.071,2.379,.043,.009);
        host.SerraLiving.tools.line(b,IRON,[V(X,2.19,32.39),V(X,2.418,32.373),V(X,2.555,32.236),V(X,2.586,32.033)],.023,.216,18,8);
      }
      // Paired safety eyes face across the bay just above the sill.
      for(const side of [-1,1]){
        const edge=x+1.53*side;
        box(IRON,edge,.201,32.13,.058,.066,.083,.011);
        b.disc(GLASS,edge-side*.03,.201,32.13,.016,.009,V(1,0,0));
      }
      box(IRON,x,.017,32.066,3.123,.021,.114,.005);
      box(ALLOY,x,.03,32.081,3.099,.004,.011);
      for(const z of [26.71,29.638,31.823]){
        box(IRON,x,2.514,z,2.36,.084,.101);
        box(LAMP,x,2.469,z,2.29,.022,.054);
      }
      for(const d of [-1,1])box(IRON,x+d*1.573,1.298,32.252,.046,2.593,.419);
      motor(cars,x,x<4,low);
    }
    box(LINER,4.48,2.719,28.144,8.624,.136,7.869);
    for(let i=0;i<14;i++){
      box(OAK,.584+i*.587,1.337,24.81,.575,2.62,.48,.007,i*.441);
      box(IRON,.806+i*.587,1.297,25.061,.019,.347,.029);
    }
    for(const x of [.32,8.671])box(LINER,x,1.351,28.24,.139,2.7,7.764);
    box(IRON,4.468,.058,25.01,8.294,.109,.14);
    box(LAMP,4.47,.113,25.056,8.28,.012,.025);
    box(IRON,4.47,1.29,25.07,.139,2.58,.118);
    box(COAL,-.151,1.96,28.333,.217,3.934,8.155);
    box(IRON,-.174,3.907,28.351,.356,.206,8.542);
  }

  // The walk passes the west bed at ankle height. Build its overlapping
  // root masses as a single surface, then grow shoots at that surface.
  function verge(g,lobes,low){
    const rng=random(7151);
    const nx=low?45:78,nz=low?79:137;
    const mesh=new T.PlaneGeometry(1,1,nx,nz);
    const p=mesh.attributes.position;
    function ground(x,z){
      const X=x+.051*sin(7.2*z+1.6*x)+.018*cos(16.5*x+19.4*z);
      const Z=z+.035*cos(6*x-2*z)+.019*sin(14.73*z+13*x);
      let y=0;
      for(const [cx,cz,w,d,h] of lobes){
        const a=(X-cx)/w,b=(Z-cz)/d;
        const f=1-a*a-b*b;
        if(f<=0)continue;
        const top=h*Math.pow(f,.78);
        const seam=max(0,.083-Math.abs(y-top));
        y=max(y,top)+seam*seam/.332;
      }
      // Fall below the gravel before meeting either paving course.
      const edge=min(x-8.07,13.33-x,z-32.95,41.545-z);
      const roll=.95+.079*sin(5.9*x+2.25*z)+.066*cos(9.56*z-5.4*x)+.029*cos(17*x+14*z);
      return min(y*roll,max(0,edge)*.69)-.041;
    }
    for(let j=0;j<p.count;j++){
      const x=8.02+5.36*(j%(nx+1))/nx,z=32.91+8.69*Math.floor(j/(nx+1))/nz;
      const y=ground(x,z);
      p.setXYZ(j,x,y,z);
      if(y<-.002||y>.125||rng()>.44)continue;
      // Short shoots break the line where gravel meets the bank.
      const a=rng()*6.283,light=.32+.48*rng();
      for(let i=0;i<4;i++){
        const dir=a+i*1.42,u=cos(dir),v=sin(dir);
        const j0=g.p.length/3,w=.004+rng()*.006,h=.014+rng()*.028;
        const xx=x+.017*u,zz=z+.017*v;
        g.point(xx-v*w,y-.012,zz+u*w,u,.37,v,MOSS,light);
        g.point(xx+v*w,y-.012,zz-u*w,u,.37,v,MOSS,light);
        g.point(xx+.021*u,y+h,zz+.021*v,u,.87,v,MOSS,light+.11);
        g.i.push(j0,j0+1,j0+2);
      }
    }
    mesh.computeVertexNormals();
    g.add(mesh,MOSS,.51,0,0,0);
    for(const [x,z,w,d,h,seed] of lobes){
      if(w>.8||rng()>.43)continue;
      const y=ground(x,z);
      if(y<.07)continue;
      rush(g,x,y-.035,z,min(w,.344)*.77,seed,low,true);
    }
  }

  // Three low azaleas along the closest edge. Grow whorls from the
  // canopy and open the five lobes of each flower around a shared throat.
  function satsuki(b,x,z,r,seed,low){
    const rand=random(seed+59),count=low?82:156;
    tuft(b,x,.06,z,r*.99,r*.735,r*.86,seed,false);
    for(let j=0;j<count;j++){
      const a=j*2.39996,t=.04+.95*(j+.5)/count,h=sqrt(1-t*t);
      const u=cos(a),v=sin(a);
      const p=V(x+r*u*h,.064+.71*r*t,z+r*v*h*.86);
      const normal=V(u*h,t+.18,v*h).normalize();
      const across=V(-v,0,u),up=V().crossVectors(across,normal);
      const tone=.17+.58*rand(),phase=rand()*6.28;
      function blade(angle,length,width,lift,kind,id){
        const dir=across.clone().multiplyScalar(cos(angle)).addScaledVector(up,sin(angle));
        const side=V().crossVectors(normal,dir);
        const zero=b.p.length/3;
        function node(s,w,rise){
          const q=p.clone().addScaledVector(dir,length*s).addScaledVector(side,width*w);
          q.addScaledVector(normal,length*(rise+s*lift));
          const n=normal.clone().addScaledVector(side,-w*.47).addScaledVector(dir,.43*s-lift).normalize();
          b.point(q.x,q.y,q.z,n.x,n.y,n.z,kind,id,w,s);
        }
        node(0,0,0);
        if(kind===15){
          node(.6,-.88,.14);node(.72,0,.061);node(.6,.88,.14);
          node(.942,-.66,.115);node(1,0,.087);node(.942,.66,.115);
        }else{
          node(.37,-.83,.13);node(.47,0,.061);node(.37,.83,.13);
          node(.78,-.76,.099);node(1,0,-.068);node(.78,.76,.099);
        }
        for(const k of [0,1,2,0,2,3,1,4,2,2,4,5,2,5,6,2,6,3])b.i.push(zero+k);
      }
      for(let k=0;k<3;k++){
        const length=.055+rand()*.044;
        blade(phase+k*2.094+.35*rand(),length,.302*length,.24+.56*rand(),13,tone);
      }
      if(j%7===0){
        const size=.027+.014*rand();
        for(let k=0;k<5;k++)blade(phase+k*1.257,size,size*.67,1.35+.21*rand(),15,.12);
      }
    }
  }

  function drive(b,g,low){
    const rand=random(37412);
    const plot=(kind,x,z,X,Z,y)=>b.box(kind,(x+X)/2,y-.058,(z+Z)/2,X-x,.116,Z-z);
    // Meet the original path bed without overlapping its top face.
    plot(SHINGLE,-3.7,32.201,9.174,46.02,.004);
    plot(SHINGLE,9,26.18,9.173,32.201,.004);
    plot(SHINGLE,20.823,32,23.51,42,.004);
    plot(SHINGLE,9.17,41.583,20.825,46.02,.003);
    plot(SHINGLE,20.817,41.997,24.18,46.022,.002);
    // Four wheel courses, two to each bay, with a central pebble seam.
    for(let x of [1.785,3.525,5.43,7.17])for(let i=0;i<17;i++)
      b.box(SLAB,x,-.028,32.88+1.46*i,1.55,.107,1.402,.014,.205+.51*rand(),2);
    // Two shallow channels break the umber shadow at the threshold.
    for(const x of [2.655,6.3]){
      b.box(IRON,x,.024,32.694,3.282,.006,.112,.002);
      b.box(DRAIN,x,.0276,32.694,3.271,.002,.089);
      for(const side of [-1,1])b.box(ALLOY,x,.027,32.694+side*.052,3.272,.003,.004);
      for(let j=1;j<4;j++)b.box(IRON,x+(j-2)*.817,.029,32.694,.008,.002,.091);
    }
    // A continuous landing for the final walking stones and the motor court.
    for(let i=0;i<5;i++)for(let j=0;j<2;j++)
      b.box(SLAB,8.803+1.697*i,-.019,42.222+1.289*j,1.674,.091,1.251,.013,.62+.31*rand());
    plot(SOIL,-9,32,-3.69,46,-.012);
    // The drive continues past the frame. On a tall phone there is
    // enough foreground for a small gravel garden on the return.
    plot(SHINGLE,-3.7,46.02,24.18,57.3,.004);
    plot(SOIL,-9,46.0,-3.7,57.3,-.012);
    plot(SOIL,24.18,46.02,41.0,57.3,-.015);
    plot(SOIL,24.172,43.91,40.93,46.02,-.015);
    for(const [x,z] of [[.53,35.1],[8.438,35.1],[.53,40.97],[8.438,40.97],[17.63,42.03],[12.57,40.25]]){
      b.box(IRON,x,.221,z,.126,.441,.126,.009,.09,3);
      b.box(IRON,x,.03,z,.152,.046,.152,.007);
      b.box(IRON,x,.432,z,.15,.021,.15,.004);
      b.box(IRON,x,.223,z+.064,.078,.328,.005,.002);
      b.box(LAMP,x,.466,z,.104,.092,.104,.005);
      b.box(IRON,x,.529,z,.162,.038,.162,.003);
    }
    // Low boundary screen on a granite footing. Fold back at the end.
    b.box(ROCK,-4.5,.271,35.121,.408,.59,21.76,.016);
    b.box(IRON,-4.5,1.87,35.121,.334,.066,21.963,.01);
    for(let i=0;i<142;i++)
      b.box(SCREEN,-4.49,1.18,24.3+i*.153,.137,1.406,.103,0,rand());
    // Tie the side of the entrance volume to the oxblood facade.
    for(let i=0;i<9;i++)
      b.box(COAL,21.26,.26+i*.517,21.702,.103,.505,8.64,.006,rand());
    b.box(IRON,21.26,4.717,21.74,.187,.126,8.91,.004);
    const beds=[[-1.78,33.76,2.07,2.31],[-1.86,36.59,1.97,2.52],
      [-1.43,39.8,1.63,1.71],[-.726,42.996,1.265,2.7],
      [10.067,34.38,.98,1.29],[9.788,37.61,1.209,2.267],[10.89,39.46,1.826,1.702],
      [11.91,40.198,1.28,.94],[18.47,40.81,1.313,1.08],
      [20.82,37.189,1.941,1.59],[22.13,36.171,1.254,1.714],[22.42,38.764,1.656,2.32],
      [21.26,41.339,1.62,2.08],[19.871,43.131,2.187,1.741],
      [17.119,45.03,2.164,1.34],[8.899,46.95,1.18,1.53],[9.58,46.376,1.51,1.14],
      [8.669,47.134,.91,1.244],[15.78,47.859,2.149,2.201],
      [22.22,44.091,1.822,2.041],[24.36,44.58,2.431,1.593],
      [9.178,49.56,1.46,2.31],[10.387,50.383,1.145,1.333],[9.325,51.776,1.374,1.095],
      [14.267,49.943,1.75,1.789],[14.334,51.462,2.187,1.232],[13.317,52.144,1.411,1.383],
      [12.608,47.19,1.01,.79],[15.375,53.221,1.831,1.616]];
    const roots=[];
    for(const [x,z,w,d] of beds){
      const mainSeed=Math.floor(rand()*9135),west=x>9&&x<12&&z<41;
      if(west)roots.push([x,z,w,d,.294,mainSeed]);
      else tuft(g,x,-.012,z,w,.242,d,mainSeed,low);
      for(let i=0;i<12;i++){
        const a=i*2.4,h=.14+rand()*.281,r=.244+rand()*.414;
        const u=x+.795*w*cos(a),v=z+.76*d*sin(a),seed=Math.floor(rand()*4123);
        if(west){
          roots.push([u,v,r*1.17,r,h*.82,seed]);
          continue;
        }
        tuft(g,u,.005,v,r,h,r*.833,seed,true);
        if(i%3===0)rush(g,u,.117,v,r*.961,seed,true);
        if(i%5===2)fern(g,u,.096,v,r*.93,seed,true);
      }
    }
    verge(g,roots,low);
    for(const [x,z,w,h,d] of [[-1.07,36.52,1.936,1.38,1.76],[-.1,37.14,1.12,.661,1.03],
      [9.881,39.37,1.45,.878,1.46],[10.92,39.76,1.013,.64,.84],[12.406,40.228,.64,.328,.525],
      [20.97,37.52,1.56,1.16,1.14],[21.81,38.17,1.131,.787,.86],[22.99,40.85,1.32,.681,1.52],
      [18.53,42.66,1.58,.59,1.19],[15.91,45.43,1.74,.98,1.12],[8.967,46.07,1.914,.747,1.11],
      [9.17,49.432,1.647,.851,1.096],[10.322,50.268,1.329,.512,1.031],
      [9.629,50.744,1.036,.688,1.141],[13.581,51.728,1.077,.826,1.365],
      [14.336,50.498,1.126,.424,.866],[12.712,47.06,.814,.483,.752]])
      host.SerraGarden.wornStone(g,x,.018,z,w,h,d,Math.floor(rand()*900),-.098,ROCK,low);
    for(const [x,z,w] of [[-.728,35.41,.75],[.011,37.741,.506],[-.432,38.063,.73],[10.29,38.39,.62],[11.025,40.376,.475],
      [12.621,40.473,.374],[18.012,40.77,.684],[21.48,36.475,.66],[21.871,39.135,.718],[17.813,44.98,.793],[8.674,46.592,.61],[9.233,47.053,.993],
      [9.816,49.071,.542],[8.684,50.652,.662],[13.226,51.023,.714],[14.3,50.144,.809]]){
      const seed=Math.floor(rand()*754);
      if(x>9.&&x<13.&&z<41.)satsuki(g,x,z,w,seed,low);
      else azalea(g,x,.088,z,w,seed,false,low);
    }
    // A single low andon among the stones on the near side of the turn.
    const x=12.472,z=47.241;
    b.box(ROCK,x,.247,z,.54,.476,.487,.038,.6);
    b.box(IRON,x,.483,z,.593,.056,.56,.007);
    b.box(LAMP,x,.695,z,.399,.362,.386,.009);
    for(const i of [-1,1])for(const j of [-1,1])
      b.box(IRON,x+i*.214,.702,z+j*.213,.044,.425,.044);
    b.box(IRON,x,.925,z,.629,.064,.611,.008);
    b.box(ROCK,x,.993,z,.703,.112,.699,.017,.14);
  }
  // Only the crane sees the upper faces. One batch, including the
  // returns on the coping. Keep the three kitchen lights open to sky.
  function roofs(mat){
    const b=new Batch();
    function cap(x,z,X,Z,h,turn=0){
      b.box(ZINC,(x+X)/2,h,(z+Z)/2,X-x,.054,Z-z,.006,turn);
    }
    function lip(x,z,X,Z,h){
      for(const u of [x,X])b.box(IRON,u,h+.042,(z+Z)/2,.094,.105,Z-z+.082,.006);
      for(const v of [z,Z])b.box(IRON,(x+X)/2,h+.042,v,X-x,.105,.094,.006);
    }
    cap(-.21,-.21,9.18,32.12,3.99);lip(-.21,-.21,9.18,32.12,3.99);
    cap(9.18,-.21,44.21,4.9,3.99,1);
    cap(9.18,6.1,44.21,8.2,3.99,1);
    for(const [x,X] of [[9.18,12.9],[14.1,14.9],[16.1,16.9],[18.1,44.21]])cap(x,4.9,X,6.1,3.99,1);
    for(const x of [12.9,14.9,16.9])lip(x,4.9,x+1.2,6.1,4.02);
    lip(9.18,-.21,44.21,8.2,3.99);
    for(const bounds of [[8.79,7.8,21.21,17,4.9],[8.7,16.8,21.3,26.22,5.19],
        [40.8,8.2,44.21,32,3.99],[40.8,32,59.21,41.2,3.99]]){
      cap(...bounds);lip(...bounds);
    }
    const mesh=b.mesh(mat,'Folded zinc roofs');
    mesh.visible=false;
    return mesh;
  }
  function create(entry,dry,stock,low){
    const root=new T.Group();root.position.set(-30,0,-24);root.name='Minamo | motor court';
    const {afternoon,sky,dusk}=entry.surface.uniforms;
    const U={field:stock.field,sandTile:{value:host.SerraGarden.grains(low)},afternoon,sky,dusk,dryPhase:dry.phase,atlas:{value:null},leafShade:entry.surface.uniforms.shade,crown:entry.surface.uniforms.crown,sunView:entry.surface.uniforms.sunView};
    const mat=new T.ShaderMaterial({name:'Sugi and silver granite',side:T.DoubleSide,
      uniforms:U,vertexShader:vertex,fragmentShader:fragment});
    const stonework=new Batch(),cars=new Batch(),beds=new Batch();
    carport(stonework,cars,low);drive(stonework,beds,low);
    const trees=[];
    for(const [x,z,r,h,a] of [[-1.71,35.105,3.218,5.97,.532],[-2.917,41.157,2.644,4.443,1.05],
        [22.281,38.77,2.47,4.572,2.32],[18.207,45.261,2.221,4.109,3.47]]){
      const tree=new T.Mesh(dry.maple,mat);
      tree.position.set(x,0,z);tree.scale.set(r,h,r);tree.rotation.y=a;tree.name='Courtyard maple';
      root.add(tree);trees.push(tree);
    }
    U.atlas.value=depth([beds,stonework,cars],trees,low,[-6,22],37,false,-1.13,.94);
    host.SerraGarden.creep(beds,{kind:MOSS,ground:.012,low});
    const planted=beds.mesh(mat,'Granite, azaleas and moss');
    root.add(stonework.mesh(mat,'Open bays and approach'),cars.mesh(mat,'Estate and coupe'),planted);
    const pile=host.SerraPile.grow(planted,{kinds:[MOSS],low});
    if(pile)root.add(pile);
    const roof=roofs(mat);
    root.add(roof);
    return {root,roof};
  }
  host.MinamoCourt={create};
})(globalThis);
