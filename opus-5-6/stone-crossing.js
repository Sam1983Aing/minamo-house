// P4 and S4 | two views of one garden.
(function(host){
  'use strict';
  const T=host.THREE,{random,Batch}=host.SerraEntry;
  const {PI,cos,sin,sqrt,pow}=Math;
  const {stone,tuft,pinnae,azalea,pine,maple,depth}=host.SerraGarden;
  const {rod,lathe,line,pad,turn}=host.SerraLiving.tools;
  const {shore,crossing,tea}=host.SerraCourtPlan;
  const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
  const PAVING=0,ROCK=1,MOSS=2,GRANITE=3,BASALT=4,IRON=5,BOARD=6,WOOD=7,
    LINEN=8,RIM=9,POT=10,TWIG=11,ACER=12,GRASS=13,FERN=14,FLOWER=15,CERAMIC=16,
    GLASS=17,ASH=18,PEBBLE=19,SEAM=20,TEA=21,NEEDLE=22,CUT=23,SPORE=27,BED=28,LINER=29,TABLE=30;
  const vertex=`
    attribute vec4 stock;
    varying vec4 tag;
    varying vec3 plan,n;
    uniform float seconds,spring,phase,breeze;
    ${host.SerraSway.vertex}
    // The same moving pressure field bends all branches in a neighbourhood.
    // Material coordinates remain on the rest pose, including in the mirror.
    float reachOf(vec3 p,float kind){
      bool tree=kind==11.||kind==12.||kind==22.||kind==24.;
      bool grass=kind==13.||kind==14.;
      if(!(tree||grass)||breeze==0.||(spring<.5&&p.z>24.))return 0.;
      float reach=grass?.015*pow(clamp(stock.w,0.,1.),1.9):.049*smoothstep(.26,4.67,p.y);
      return reach*breeze*smoothstep(.32,.87,phase);
    }
    void main(){
      n=normal;tag=stock;
      vec4 world=modelMatrix*vec4(position,1.);
      plan=world.xyz+vec3(30.,0.,24.);
      if(position.z<7.7&&position.x<13.&&position.x>-8.){
        mat3 M=mat3(modelMatrix);
        vec3 q=vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]));
        n=M*(normal/q);
        if(stock.x==13.)tag.x=22.;
      }
      reach_=reachOf(plan,tag.x);
      world.xyz+=reach_*gale(plan,swayAt);
      gl_Position=projectionMatrix*viewMatrix*world;
    }`;
  const fragment=`
    varying float reach_;
    varying vec4 tag;
    varying vec3 plan,n;
    uniform float phase,cut,seconds,glazing,spring,shadowPass,dusk,breeze;
    uniform vec4 wave;
    uniform sampler2D field,yarn,atlas;
    uniform float beat;
    ${host.SerraSurvey.field}
    float sat(float x){return clamp(x,0.,1.);}
    float sq(float x){return x*x;}
    vec4 f(vec2 p){return texture2D(field,p);}
    float noise(vec2 p){return f(p).r;}
    // Blend projections in metres across the crest. Rotation of the
    // strata is shared by joined faces, not indexed by triangle.
    vec4 mineral(vec3 p,vec3 weights){
      return f(p.zy)*weights.x+f(p.xz)*weights.y+f(p.xy)*weights.z;
    }
    ${host.SerraRock.glsl}
    ${host.SerraGrain}
    // Garden timber. Along and across the grain come with the piece, so a rail keeps its figure round the eased edge and
    // a chair can face any way.
    vec3 plank(inout vec3 N,float id,vec3 pale,vec3 dark){
      float own=fract(id*7.13+.31);
      if(tag.z>50.){
        vec2 q=vec2(tag.z-100.,tag.w)-vec2(.05*own-.02,-.055-.03*own);
        float r=length(q)*420.,w=fwidth(r),rays=tmNoise(vec2(atan(q.y,q.x)*90.,r*.05))-.5;
        return mix(pale,dark,.62+.22*sin(r)*(1.-smoothstep(1.,3.,w)))*(.80+.16*rays);
      }
      vec2 q=vec2(tag.z+own*13.7,tag.w+own*3.1),g=boardGrain(q,own*9.+1.7);
      float px=length(fwidth(q));
      // Silvering where weather has been longest, in long patches.
      float age=tmNoise(q*vec2(1.3,9.)+own*21.)-.5;
      N=normalize(N+vec3(0.,g.x*.22,0.)*(1.-smoothstep(.0008,.003,px)));
      return mix(pale,dark,clamp(.24+.62*g.y+.5*age,0.,1.))*(1.+.72*g.x)*(.90+.20*own);
    }
    // Granite finished with a flame: the face is broken grain by grain, so it is rough all over and never shiny. Worked
    // out in the solid, so the side of a slab carries on what its top began.
    vec3 flamed(vec3 at,inout vec3 N,vec3 dark,vec3 light,float px){
      vec4 slow=rkNoise(rkA*at*1.7),mid=rkNoise(at*7.1+3.),small=rkFine(rkB*at*29.);
      float fine=1.-smoothstep(.0035,.012,px),mica=1.-smoothstep(.0010,.0036,px);
      vec4 grit=fine>0.?rkFine(rkA*at*113.):vec4(.5,0.,0.,0.);
      float salt=mica>0.?rkFine(at*340.).x:.5;
      vec3 c=mix(dark,light,clamp(.52+.62*(slow.x-.5)+.46*(mid.x-.5)+.34*(small.x-.5),0.,1.));
      c*=1.+fine*.46*(grit.x-.5);
      c*=1.-mica*.52*smoothstep(.66,.80,salt);
      c+=light*.34*mica*smoothstep(.70,.84,1.-salt);
      c*=mix(1.04,rkGrit(at,px,260.),.38*(1.-.45*smoothstep(.006,.022,px)));
      vec3 slope=.0011*7.1*mid.yzw+.0007*29.*(small.yzw*rkB)+.00024*113.*(grit.yzw*rkA)*fine;
      N=normalize(N-(slope-N*dot(slope,N)));
      return c;
    }
    // The spring terrace: 1.16 by 0.97 metres to a slab, moss in the open joints, a hand's width of damp along them.
    // On stone seen at a slant a pixel is long and thin. Judged by its long side the grain went out while it was still
    // sharp across, and the near slab read as a smear. The layered frames take care of the little that is left over.
    float pixelOf(vec3 q){float a=length(dFdx(q)),b=length(dFdy(q));return 1.25*sqrt(a*b)+.12*max(a,b);}
    vec3 terraceStone(vec3 p,inout vec3 N,float id){
      float px=pixelOf(p);
      vec2 q=(p.xz-vec2(41.801,41.518))/vec2(1.16,.967),cell=floor(q+.5),off=(q-cell)*vec2(1.16,.967);
      float field_=step(p.z,44.95)*step(p.y,.075),own=fract(id*17.31+.17);
      vec3 at=(own>.5?p:p.zyx)+own*vec3(11.3,0.,7.9);
      vec3 c=flamed(at,N,vec3(.205,.186,.166),vec3(.470,.424,.366),px)*(.86+.26*own);
      c*=mix(vec3(1.03,1.,.95),vec3(.95,1.,1.05),fract(own*5.7));
      vec4 ragged=rkFine(p*23.),wander=rkFine(p*6.3+9.);
      float edge=mix(1.,min(.558-abs(off.x),.4645-abs(off.y)),field_);
      float damp=1.-smoothstep(.0,.17,edge+.16*(wander.x-.5));
      c*=1.-.24*damp;
      // Moss creeps out of the joint over the arris, further in some places than others.
      float creep=1.-smoothstep(-.010,.014,edge-.010-.080*(wander.x-.60)-.026*(ragged.x-.5)-.012*(rkFine(p*77.).x-.5));
      c=mix(c,vec3(.052,.078,.018)*(.55+.9*rkFine(p*160.).x),creep*.82);
      // Pale crusts, the size of coins.
      vec2 crust=rkRosette(p,.052,1.3*(ragged.x-.5),.17*smoothstep(.40,.66,wander.x),px);
      c=mix(c,vec3(.46,.455,.385)*(.72+.4*ragged.x+.2*crust.y),crust.x*.42);
      return c;
    }
    vec3 granite(vec3 p,inout vec3 N,float id,float k,out float wet){
      bool tread=k==3.;
      vec3 w=N*N;w*=w;w/=dot(w,vec3(1.));
      vec3 q=p+vec3(.17*p.y-.23*p.z,.23*p.x+.18*p.z,.31*p.y);
      vec4 face=mineral(q*vec3(.24,.18,.28),w);
      vec4 chips=mineral(q*1.53+.027*face.rbg,w);
      vec4 sand=f(vec2(p.x+.47*p.y,p.z-.726*p.y)*6.85);
      float vein=dot(p,tread?vec3(.69,1.46,.354):vec3(2.6,1.09,-1.75))
        +.24*face.r+.092*chips.g+.032*sand.r;
      float fp=fwidth(vein);
      float seam=abs(fract(vein)-.5);
      float part=(1.-smoothstep(.002,.014+fp*.57,seam))*min(1.,.019/max(.001,fp));
      float layer=(1.-smoothstep(.009,.059+fp,seam))*(1.-smoothstep(.054,.2,fp));
      float dark=smoothstep(.61,.873,sand.b+.19*chips.g);
      float crystal=smoothstep(.64,.867,sand.g+.261*chips.b);
      vec3 pigment=mix(vec3(.103,.115,.126),vec3(.242,.212,.173),.71*face.b+.35*face.g);
      if(tread)pigment=mix(vec3(.187,.184,.167),vec3(.271,.245,.214),id);
      float tone=.95+.42*(id-.5)+.59*(face.r-.5)+.45*(chips.r-.5)+.36*(sand.g-.5);
      tone+=.12*(sand.a-.5)+.19*(face.b-.5);
      vec3 stone=pigment*(tone-.29*dark-.284*part+.145*layer)+vec3(.106,.097,.074)*crystal;
      // Capillary darkening above the water, plus a discontinuous lichen
      // fringe under the dry split surface. Keep the treads walkable.
      float edge=p.y+.14+.023*(chips.r-.5)+.009*(sand.g-.5);
      wet=1.-smoothstep(.006,.084+.104*face.r,edge);
      float lichen=smoothstep(.56,.78,face.g+.38*chips.g+.13*sand.r-.127);
      float fringe=tread?(.12+.49*(1.-abs(N.y))):1.-smoothstep(.14,.53,edge);
      stone=mix(stone,vec3(.065,.082,.026)*tone,fringe*lichen*.84);
      if(!tread){
        vec3 M=N;
        stone=rockSkin(p,M,id,vec3(.088,.092,.094),vec3(.318,.292,.248),1.-fringe);
        stone=mix(stone,vec3(.052,.070,.022)*(.6+.8*chips.g),fringe*smoothstep(.40,.72,face.g+.38*chips.g)*.8);
        N=M;
        return stone*(1.-.62*wet);
      }
      vec3 relief=(chips.rgb-.5)*.698+(sand.brg-.5)*.49+(face.gbr-.5)*.513;
      N=normalize(N+(relief-N*dot(relief,N))*(tread?.61:1.));
      float worn=1.-smoothstep(.83,.984,abs(N.y));
      float edgeMoss=tread?(.055+.54*worn)*(1.-smoothstep(.059,.119,p.y+.071*(face.g-.5)+.047*(chips.r-.5))):0.;
      stone=mix(stone,vec3(.079,.106,.034)*(.657+.78*chips.g),edgeMoss*smoothstep(.34,.66,.72*face.g+.52*chips.r));
      if(tread){
        // Fine mica and dark aggregate cross the eased edge of the same cut.
        vec2 cut=vec2(p.x+.67*p.y,p.z-.82*p.y)+vec2(.71,1.37)*id;
        vec4 grit=f(cut*22.6),flake=f(cut*53.);
        float pit=smoothstep(.61,.83,grit.g+.31*flake.b);
        float quartz=smoothstep(.65,.85,flake.r+.34*grit.b);
        float cleft=dot(cut,vec2(2.6,1.84))+.66*chips.g+.38*face.b+.134*sand.r;
        float split=(1.-smoothstep(.004,.027+fwidth(cleft),abs(fract(cleft)-.5)))
                    *(1.-smoothstep(.02,.095,fwidth(cleft)));
        stone*=1.055-.37*pit-.268*split+.25*(grit.r-.5);
        stone+=vec3(.097,.093,.083)*quartz;
        vec3 facets=(grit.brg-.5)*.55+(flake.rgb-.5)*.27;
        N=normalize(N+facets-dot(facets,N)*N);
        stone*=.77+.255*smoothstep(.024,.089,p.y);
      }
      return stone*(1.-.68*wet);
    }
    vec3 velvet(vec3 p,inout vec3 N,float id){
      vec3 w=N*N;
      vec4 hummock=mineral(p*vec3(.54,.44,.57),w);
      vec4 leaves=mineral(p*vec3(3.1,2.3,3.1),w);
      vec4 tuft=mineral(p*(spring<.5?14.:10.),w);
      float moisture=1.-smoothstep(-.116,.19,p.y+.121*(hummock.b-.5));
      float sun=sat(N.y*.5+.45*(hummock.g-.48)+.81*(hummock.r-.5)+.52*leaves.g-.13*moisture);
      vec3 c=mix(vec3(.016,.036,.009),vec3(.091,.13,.021),sun);
      c=mix(c,vec3(.153,.137,.033),.46*smoothstep(.53,.88,hummock.b+.175*leaves.g));
      vec3 r=(leaves.gbr-.5)*.59+(tuft.rgb-.5)*.82;
      N=normalize(N+r-N*dot(N,r));
      float bud=smoothstep(.61,.79,tuft.g+.17*leaves.b);
      if(spring<.5){
        // Tiny tip clusters pick up light above the darker moss cushion.
        float heads=smoothstep(.54,.79,tuft.r+.24*leaves.g);
        c*=.957+.32*(tuft.b-.5)+.143*heads;
        c+=vec3(.011,.014,.002)*heads*sun;
      }
      return c*(.68+.23*id+.81*(leaves.g-.48)+.68*(tuft.g-.5)+.54*bud+.15*tuft.a)
        *(.46+.54*smoothstep(-.13,.09,p.y));
    }
    vec3 rock(vec3 p,vec3 N,float k,float id){
      vec3 m=abs(N);m*=m;m/=max(.001,m.x+m.y+m.z);
      vec2 uv=vec2(p.x+p.z*.32,p.z*.81-p.y*.71);
      vec2 r=uv+vec2(p.y*.54,p.x*.15);
      vec4 a=f(r*.63),b=f(uv*1.97),c=f(r*17.),d=f(uv*58.);
      if(k==1.&&p.z<24.){
        // Mineral bands wrap across the shoulder instead of stretching up it.
        vec2 tilt=p.y*vec2(.25,.11);
        c=m.x*f((p.zy+tilt)*14.)+m.y*f(p.xz*14.)+m.z*f((p.xy-tilt)*14.);
        d=m.x*f(p.zy*46.)+m.y*f(p.xz*46.)+m.z*f(p.xy*46.);
      }
      float strata=p.y*4.12+p.x*.89-p.z*.942+.4*a.g+.134*b.r;
      float seam=1.-smoothstep(.007,.059+.054*fwidth(strata),abs(fract(strata)-.5));
      float fault=1.-smoothstep(.015,.054,abs(a.g+.12*b.g-.356));
      float fleck=.21*c.b+.25*d.r;
      float quartz=smoothstep(.45,.9,.32*a.g+.44*b.r+.44*c.b);
      float g=.36+a.g*.32+b.r*.42+c.r*.205+fleck;
      vec3 base=vec3(.218,.203,.187)*(.674+.66*id);
      if(k<.5){
        vec2 q=(p.xz-vec2(21.,8.))/.8;
        vec2 cell=floor(q),separation=abs(fract(q+.5)-.5);
        float width=max(.0022,fwidth(q.x)*.36+fwidth(q.y)*.36);
        float grout=(1.-smoothstep(.0018,.003+width,min(separation.x,separation.y)))*min(1.,.005/width);
        base=vec3(.385,.33,.277);
        // Sawn limestone up close: short open pores along the bed and a fine crystalline tooth, gone before they alias.
        float px=max(length(dFdx(p.xz)),length(dFdy(p.xz))),near=1.-smoothstep(.0012,.0045,px);
        float open=0.,tooth=0.;
        if(near>0.){
          open=smoothstep(.70,.86,rkFine(vec3(p.x*52.,3.,p.z*170.)+cell.x*7.).x)*smoothstep(.42,.62,rkFine(vec3(p.xz*9.,1.)).x);
          tooth=rkFine(vec3(p.xz*310.,2.)).x-.5;
        }
        // Every slab was sawn from another part of the block: its own tone, its bedding turned one way or the other,
        // slow clouds of iron, a scatter of small shells, and an eased arris that takes or loses the light.
        float own=fract(sin(dot(cell,vec2(41.3,289.1)))*4371.7),tone=fract(own*17.3);
        vec2 s=(own>.5?p.xz:p.zx)+own*31.;
        float cloud=f(s*vec2(.29,.71)).r-.5,bed=f(s*vec2(.55,4.3)).g-.5,iron=smoothstep(.52,.86,f(s*vec2(.47,.93)+.4).b);
        float mid=1.-smoothstep(.006,.022,px);
        float shell=mid>0.?mid*(smoothstep(.60,.78,f(s*vec2(5.1,7.7)).b)*.75-smoothstep(.66,.82,f(s*4.3+.6).a)*.5):0.;
        vec2 off=(fract(q+.5)-.5)*.8;
        float ease=near*(1.-smoothstep(.0035,.0095,min(abs(off.x),abs(off.y))))*(abs(off.x)<abs(off.y)?-sign(off.x)*.5:sign(off.y)*.3);
        base*=mix(vec3(1.),vec3(1.045,.985,.90),iron);
        // Soft bodies of paler and darker silt with an edge to them, bedding lines that wander, and a rain mark that
        // follows the joints. Without them a slab was one flat beige.
        vec2 bent=s+.10*vec2(rkNoise(vec3(s*2.1,4.)).x,rkNoise(vec3(s*2.1,8.)).x);
        float body=rkNoise(vec3(bent*vec2(1.1,2.9),own*9.)).x,silt=rkNoise(vec3(bent*vec2(3.4,9.5),own*5.+3.)).x;
        float lines=rkFine(vec3(bent.x*1.7,bent.y*34.,own*7.)).x,fines=1.-smoothstep(.004,.014,px);
        float seam_=min(abs(off.x),abs(off.y)),wet_=1.-smoothstep(.0,.095,seam_+.085*(rkFine(vec3(p.xz*8.,2.)).x-.35));
        float veil=.30*(body-.5)+.20*(silt-.5)*mid+.15*(lines-.5)*fines+.055*smoothstep(.54,.60,body+.35*(silt-.5));
        base*=mix(vec3(1.035,1.,.945),vec3(.965,1.,1.055),tone);
        return base*(.86+.044*noise(cell*.31)+.12*g+.078*a.r+.041*b.b+.17*(own-.5)+.10*cloud+.06*bed+veil-.085*shell+.16*ease-.10*wet_-.47*grout+near*(.17*tooth-.13*open)+.34*rkSand(vec3(p.x,.0,p.z),px*1.4,420.));
      }
      if(k==9.)base=vec3(.382,.334,.292)*(.81+.205*id);
      if(k==3.)base=vec3(.28,.247,.224)*(.87+.19*id);
      if(k==4.)base=vec3(.075,.069,.061);
      if(k==19.)base=vec3(.128,.146,.113)*(.63+.68*id);
      float rough=k==1.||k==3.?1.:.44;
      vec3 c0=base*(.89+rough*(1.53*(g-1.)+.41*(quartz-.5)-.067*seam-.246*fault));
      if(k==1.||k==3.){
        float cleft=p.x*3.33-p.z*2.7+p.y*.79-.757*a.r-.41*b.g+.137*c.r;
        float scar=1.-smoothstep(.008,.053+fwidth(cleft)*.21,abs(fract(cleft)-.5));
        c0*=1.01+.278*quartz-.316*scar*(1.-smoothstep(.074,.34,fwidth(cleft)));
        c0+=vec3(.092,.084,.065)*smoothstep(.59,.82,b.b+.182*c.g-.09);
      }
      if(k==1.&&p.z<24.){
        float stain=1.-smoothstep(-.085,.102,p.y+.043*(c.b-.48));
        float patina=smoothstep(.58,.79,b.y+.29*c.x-.14+.18*N.y);
        c0=mix(c0,vec3(.147,.159,.064)*g,patina*.24);
        c0*=1.-stain*.22;
      }
      c0=mix(c0,c0*vec3(.38,.54,.21),rough*(1.-smoothstep(-.06,.16,p.y-.37*(a.b-.35))));
      return max(c0,vec3(.012));
    }
    // One radial cut through a log. The same growth rings turn around the
    // 4 mm eased edge and cross the end face of the plank. Units are metres.
    vec3 hinoki(vec3 p, inout vec3 N, float id, out float grain){
      float east=step(21.,p.z);
      float pitch=mix(5.55/39.,2.57/18.,east);
      float z0=mix(14.50,22.65,east);
      float crossZ=(fract((p.z-z0)/pitch)-.5)*pitch;
      float y=p.y-mix(.14,.111,east);
      float x=p.x-mix(22.61,26.41,east);
      float width=mix(3.88,7.44,east);
      float end=min(x,width-x);
      vec2 uv=vec2(x*.082,id*.875+crossZ*.87);
      vec4 swath=f(uv+id*3.12);
      float wander=.014*(swath.r-.49)+.005*sin(1.83*x+id*29.);
      vec2 yz=vec2(crossZ+(.5-id)*.14+wander,y+.076+.119*fract(19.2*id));
      float radius=length(yz);
      vec4 straw=f(vec2(.124*x,3.6*radius)+id*7.);
      float age=radius*(233.+32.*id)+.423*straw.r+.077*swath.b;
      float mask=1.-smoothstep(.086,.485,fwidth(age));
      float ring=sin(age*6.28318);
      float late=(smoothstep(.46,.96,ring)-.27)*mask;
      vec2 plane=vec2(.29*x,crossZ+.41*y+wander);
      vec4 fibre=f(plane*vec2(1.,8.)+id*3.7);
      float cut=smoothstep(.21,.95,abs(N.x));
      vec4 pore=f(mix(vec2(.119*x,plane.y*1.32),yz*1.53,step(.66,cut))+id);
      grain=clamp(.48+.67*(fibre.g-.5)+.17*ring*mask+.52*(pore.a-.5),.08,.98);
      float joint=.5*pitch-abs(crossZ);
      float wear=smoothstep(.0015,.0095,joint);
      float contrast=.972+.154*(id-.5)+.201*(swath.r-.5)+.202*(straw.r-.5)
        +.192*(fibre.g-.5)+.123*(pore.a-.5)-.119*late;
      // Local pores and latewood modulate the highlight together.
      vec3 d=vec3(.017*(swath.g-.5),.023*(pore.g-.5),.109*(grain-.5));
      N=normalize(N+d-N*dot(d,N));
      vec3 heart=mix(vec3(.189,.081,.041),vec3(.307,.159,.088),.28+.46*fract(2.71*id)+.16*swath.r);
      vec3 face=mix(heart,vec3(.28,.169,.11),.13+.17*swath.g);
      float check=abs(crossZ+.007*sin(id*33.+x*.4)+.017*(id-.4));
      float hair=(1.-smoothstep(.00011,.00069+fwidth(check),check))*
        (1.-smoothstep(.0,.035+.058*id,end))*step(.61,fract(id*41.));
      // Flush matching timber plugs. Every pair sits over a ledger.
      vec2 plug=vec2(min(abs(end-.116),abs(x-.5*width)),abs(crossZ)-.026);
      float hole=length(plug);
      float footprint=max(fwidth(hole),.00025);
      float dowel=(1.-smoothstep(.0038-footprint*.4,.0044+footprint*.4,hole))
        *(1.-smoothstep(.0035,.014,footprint))*smoothstep(-.003,-.001,y);
      face*=1.-dowel*(.21+.43*smoothstep(.0024,.004,hole));
      if(east<.5){
        // The broad face weathers first. Follow a small eye in the grain
        // on occasional boards and keep checks out of the adjacent plank.
        vec2 q=vec2((x-.35-3.18*fract(31.13*id))*.42,crossZ-.068*(id-.5));
        float knot=length(q)+.005*(fibre.r-.5);
        float knotBand=cos(1160.*knot)*(1.-smoothstep(.0006,.003,fwidth(knot)));
        float knotFade=(1.-smoothstep(.009,.043,knot))*step(.77,fract(id*12.61));
        float vessel=.71*fibre.r+.29*pore.g;
        contrast+=.31*(vessel-.5)+.092*(id-.5)-.085*late;
        contrast-=knotFade*(.09+.11*knotBand+.32*(1.-smoothstep(.004,.012,knot)));
        face=mix(face,vec3(.262,.156,.101),.063+.18*swath.g);
        face*=.76+.24*wear;
        N=normalize(N+vec3(.009*(fibre.g-.5),0.,.116*(vessel-.5))*sat(N.y));
      }
      return face*contrast*mix(1.,.79,cut)*(.882+.118*wear)*(1.-.51*hair);
    }
    vec3 timber(vec3 p,vec3 N,float id,float k){
      float upright=step(2.,id);
      vec2 q=k==6.?p.xz:mix(vec2(p.x+.41*p.z,p.z+.66*p.y),vec2(p.y,p.x+.45*p.z),upright);
      q+=fract(id)*.767;
      vec4 a=f(q*vec2(.067,.43)),b=f(q*vec2(.155,3.4));
      float x=q.y+.021*a.g+.003*b.r;
      float ring=394.*x+2.85*b.b;
      float lines=sin(ring)*(1.-smoothstep(.81,3.56,fwidth(ring)));
      float endCut=k==6.?abs(N.x):mix(abs(N.x),abs(N.y),upright);
      float detail=.77+.094*fract(id)+.24*a.r+.19*b.r+.044*lines-.136*endCut;
      vec3 tone=k==18.?vec3(.098,.049,.027):vec3(.267,.138,.091);
      return tone*detail;
    }
    // Timber is cut along X for decking, Z for rafters and Y for posts.
    // Blend into curved end grain on the bevels without wrapping face grain.
    vec3 cedar(vec3 p,vec3 N,float id){
      vec3 v=id>=2.?p.yxz:id>=1.?p.zxy:p.xzy;
      vec3 m=abs(id>=2.?N.yxz:id>=1.?N.zxy:N.xzy);
      vec2 st=vec2(v.x,dot(v.yz,m.zy)/max(.02,m.y+m.z));
      st+=fract(id)*vec2(1.19,.871);
      vec4 cut=f(st*vec2(.17,3.72));
      float line=st.y*129.+1.16*cut.r+.274*cut.g+.14*sin(8.63*st.x);
      float pore=cos(6.283*line)*(1.-smoothstep(.12,.63,fwidth(line)));
      float end=length(v.yz-(floor(v.yz*2.)+.5)*.5+vec2(.037,-.098)*fract(id))*611.;
      float rings=cos(end)*(1.-smoothstep(.52,3.06,fwidth(end)));
      // The fibres themselves, once a pixel can hold them. An even comb of lines stood here and beat against the pixels.
      float px=max(length(dFdx(st)),length(dFdy(st))),fine=1.-smoothstep(.0009,.0032,px);
      float fibre=fine>0.?fine*(.62*(rkFine(vec3(st.x*4.5,st.y*150.,3.+id)).x-.5)+.38*(rkFine(vec3(st.x*11.,st.y*420.,9.)).x-.5)):0.;
      float figure=.83+.121*fract(id)+.249*cut.g+.144*(cut.b-.52)+.022*pore+.62*fibre;
      float endCut=smoothstep(.42,.91,m.x);
      float age=f(st*.28).g;
      return mix(vec3(.224,.109,.063),vec3(.26,.148,.084),age)*mix(figure,.71+.24*age+.075*rings,endCut);
    }
    // Outdoor linen in metres: slubs in both directions, and the threads themselves once a pixel can hold one.
    float linen(vec2 q){
      float px=max(length(dFdx(q)),length(dFdy(q))),far=1.-smoothstep(.0016,.0052,px);
      vec2 t=q/.0023;
      float fine=1.-smoothstep(.22,.55,px/.0023),over=mod(floor(t.x)+floor(t.y),2.);
      float hump=mix(sin(3.1416*fract(t.x)),sin(3.1416*fract(t.y)),over);
      float slub=far>0.?far*(rkFine(vec3(q.x*13.,q.y*230.,2.)).x+rkFine(vec3(q.x*230.,q.y*13.,7.)).x-1.):0.;
      return .955+.17*slub+fine*.26*(hump-.64);
    }
    vec3 soft(vec3 p,vec3 N,float id,float k){
      // The cloth turns over an edge by fading from one side to the next. (It jumped at 40 degrees and drew a line there.)
      vec3 w=pow(abs(N),vec3(7.));w/=w.x+w.y+w.z;
      float weave=0.;
      if(w.x>.02)weave+=w.x*linen(p.zy);
      if(w.y>.02)weave+=w.y*linen(p.xz);
      if(w.z>.02)weave+=w.z*linen(p.xy);
      weave/=max(1e-3,step(.02,w.x)*w.x+step(.02,w.y)*w.y+step(.02,w.z)*w.z);
      vec3 colour=id>1.?vec3(.536,.518,.293):vec3(.825,.725,.575);
      return colour*weave*(.955+.09*rkFine(p*5.3).x)*(k==20.?.65:1.);
    }
    vec3 botanical(vec3 p,inout vec3 N,float k,float id){
      vec2 uv=p.xz+p.yy*vec2(.61,-.92);
      vec4 a=f(uv*1.69),b=f(uv*13.2);
      if(spring<.5&&p.z<24.){
        if(k==11.){
          if(shadowPass<.5)return barkSkin(p,tag.z,tag.w,N,id,vec3(.060,.043,.031),vec3(.215,.178,.136));
          // Narrow bark fissures on the vertical trunk, shorter plates at the forks.
          vec2 uv=vec2(p.z+.79*p.x,p.y);
          vec4 r=f(uv*vec2(1.33,.316));
          float fissure=smoothstep(.496,.74,r.g+.24*a.g-.07);
          vec4 cork=f(vec2(uv.x*7.+.138*r.g,uv.y*1.2));
          float pale=smoothstep(.567,.83,a.b+.24*cork.r);
          return mix(vec3(.131,.085,.054),vec3(.193,.169,.126),pale*.79)
            *(.719+.46*r.r+.48*(cork.g-.5)+.208*(b.g-.5)-.272*fissure);
        }
        if(k==12.){
          float fold=sat(tag.z),tip=sat(tag.w);
          float vein=smoothstep(.89,.98,fold)*(1.-smoothstep(.89,1.,tip));
          float veins=.059*cos(68.*(tip-.32*fold))*(1.-smoothstep(.03,.19,fwidth(tip)));
          float light=sat(.31*id+.21*a.g+.14*b.r+.34*smoothstep(2.47,4.81,p.y)+.14*sin(104.*id));
          vec3 pigment=mix(vec3(.071,.009,.004),vec3(.452,.072,.014),light);
          // (towards the top, where the sun gets in, the red turns orange)
          pigment=mix(pigment,vec3(.600,.215,.024),smoothstep(.50,.86,light)*(.55+.42*tip));
          return pigment*(.67+.31*tip+.17*vein+.14*a.g+veins+.12*fold);
        }
        if(k==22.){
          float tip=sat(tag.w);
          vec3 pigment=mix(vec3(.008,.029,.016),vec3(.097,.141,.023),sat(id));
          return pigment*(.51+.637*tip+.16*a.g+.22*b.g)+vec3(.022,.017,.002)*tip*tip;
        }
      }
      if(k==11.&&shadowPass<.5)return barkSkin(p,tag.z,tag.w,N,id,vec3(.062,.042,.030),vec3(.262,.192,.134));
      if(k==11.){
        vec4 c=f(vec2(.66*p.x+p.z,p.y*.19)*4.4);
        return vec3(.191,.12,.076)*(.31+.66*c.r+.72*b.b+.21*a.g);
      }
      if(k==2.){
        vec3 moss=mix(vec3(.026,.042,.007),vec3(.145,.163,.025),sat(.22*id+.71*a.g+.62*b.r-.324));
        return moss*(.16+.86*b.r+.65*f(uv*74.).g+.24*f(uv*24.).b)*(.55+.47*sat(N.y));
      }
      if(k==12.||k==24.){
        // a pale rib down every lobe, finer veins leaving it at a slant, and the blade a touch darker at its edge
        float s=abs(tag.z),t=sat(tag.w),w=fwidth(tag.z),near=1.-smoothstep(.22,.9,w);
        float rib=(1.-smoothstep(.03,.10+w,s))*near*(1.-.6*t),side=smoothstep(.55,1.,cos((t*11.-s*2.2)*6.2832))*near*near;
        vec3 leaf=k==12.?mix(vec3(.111,.007,.002),vec3(.55,.079,.007),fract(id)):mix(vec3(.018,.057,.007),vec3(.167,.235,.036),sat(id));
        return leaf*(k==12.?.60:.44)*(1.+.85*t)*(1.+.42*rib+.13*side-.20*s*s*near)*(1.+.16*(b.b-.5));
      }
      if(spring<.5&&p.z<24.&&(k==13.||k==14.)){
        float s=abs(tag.z),t=sat(tag.w);
        float mid=1.-smoothstep(.009,.041+min(.18,fwidth(s)),s);
        vec3 leaf=mix(vec3(.009,.032,.007),vec3(.129,.195,.032),sat(.81*id+.14*a.g));
        float vein=.83+.154*mid+.158*s*s+.11*b.g;
        return leaf*vein*(.44+.787*t)*mix(vec3(.82,.97,1.13),vec3(1.23,1.,.88),t);
      }
      if(k==15.){
        // Petals: thin at the margin, greener down in the throat, with fine veins running out from it.
        if(tag.y>1.5)return mix(vec3(.42,.22,.012),vec3(.86,.58,.05),tag.w);
        vec3 petal=mix(vec3(.80,.755,.655),vec3(.80,.150,.215),sat(id));
        petal=mix(petal*vec3(.62,.72,.36),petal,smoothstep(.06,.62,tag.w));
        return petal*(.40+.50*tag.w+.10*a.g);
      }
      vec3 leaf=k==22.?mix(vec3(.013,.032,.009),vec3(.162,.215,.045),fract(id)):
        mix(vec3(.018,.057,.007),vec3(.167,.235,.036),sat(id));
      return leaf*(.37+.81*tag.w+.18*b.b);
    }
    // Vein-cut pool coping. Use continuous positions in metres across
    // the eased arris. The ribbed bedding is hidden behind the return.
    vec3 coping(vec3 p,inout vec3 N,float id){
      // The cross-bonded pieces on the ends were cut with the grain
      // running along Z. Distinguish them by the stored orientation.
      vec2 q=tag.z<.5?p.xz:p.zx;
      vec2 v=q+vec2(.25,-1.11)*p.y+id*vec2(1.73,-.78);
      vec4 bed=f(v*vec2(.21,.55)),sand=f(v*vec2(.992,2.731)+.02*bed.rg);
      vec4 pit=f(v*8.242),frost=f(v*32.8);
      float grain=v.y*5.04+.64*v.x+.82*bed.g+.17*sand.r+.031*pit.a;
      float fw=max(.001,fwidth(grain));
      float vein=(1.-smoothstep(.003,.029+.46*fw,abs(fract(grain)-.5)))*min(1.,.071/fw);
      float pore=smoothstep(.739,.911,pit.b+.37*frost.g+.18*sand.b);
      float warm=.16+.54*bed.a+.27*sand.r+.13*id;
      vec3 stone=mix(vec3(.301,.298,.276),vec3(.431,.36,.273),warm);
      stone*=.949+.108*id+.284*(bed.r-.5)+.181*(sand.g-.5)+.145*(pit.r-.5)+.154*(frost.a-.5);
      stone*=1.-.19*vein-.31*pore;
      stone*=1.+.42*rkSand(p,pixelOf(p),420.);
      N=normalize(N+.041*(pit.gbr-.5)+.049*(frost.agr-.5));
      float edge=min(min(abs(p.x-24.2),abs(p.x-37.8)),min(abs(p.z-25.6),abs(p.z-30.4)));
      float wet=(1.-smoothstep(.004,.074,edge+.068*(sand.r-.5)+.019*(pit.b-.5)))*(.87-.42*bed.g);
      return stone*(.876-.207*wet);
    }
    // Recessed blue-green porcelain between the shadow gap and water.
    vec3 waterline(vec3 p,float side){
      float a=side<.5?p.x-24.2:p.z-25.6;
      float x=a*10.,aa=max(.002,.51*fwidth(x));
      // (upside down in the pool these joints beat against its ripples as a row of fine bars, so the mirror sees plain tile)
      float plain=cameraPosition.y<-.2?.12:1.;
      float mortar=(1.-smoothstep(.005,.021+aa,abs(fract(x+.5)-.5)))*min(1.,.026/aa)*plain;
      vec4 speck=f(vec2(a,p.y)*3.43);
      float change=textureLod(field,vec2(floor(x)*.427,.451),1.).r;
      float edge=smoothstep(-.139,-.092,p.y+.021*(speck.g-.51));
      change=mix(.5,change,plain);
      vec3 tile=mix(vec3(.058,.126,.115),vec3(.17,.221,.20),change);
      tile*=.59+.24*edge+.27*speck.r;
      tile=mix(tile,vec3(.061,.066,.059),.88*mortar);
      return tile*(.48+.52*smoothstep(.001,.034,-.042-p.y));
    }
    vec3 finish(vec3 p,inout vec3 N,vec3 V,float k,float id){
      if(k==28.)return vec3(.109,.099,.084);
      if(k==29.)return waterline(p,id);
      if(k<1.5||k==3.||k==4.||k==9.||k==19.)return rock(p,N,k,id);
      if(k==${TABLE}.)
        return cedar(p,N,id)*vec3(.54,.445,.364);
      if(k==7.&&spring<.5)return cedar(p,N,id)*vec3(1.13,1.15,1.28);      // (timber() ran its grain slantwise over an upright board)
      if(k==6.||k==7.||k==18.)return timber(p,N,id,k);
      if(k==20.||k==8.)return soft(p,N,id,k);
      if(k==5.||k==10.)return vec3(.038,.034,.03)*(.71+.48*f(p.xz*11.).b);
      if(k==16.)return vec3(.714,.602,.404);
      if(k==21.)return vec3(.079,.035,.009);
      return botanical(p,N,k,id);
    }
    // Shade under a tree. First how high the leaves are over this point, then as wide a blur as the sun's own disc
    // makes from that height. What is left of the light falls through the gaps as small round suns, more of them the
    // thinner the crown. Under a chair rail or a slat, a hand's breadth away, the edge stays sharp.
    float coins(vec2 q,float shade){
      float lit=0.;
      for(int layer=0;layer<2;layer++){
        vec2 g=q/(layer==0?.205:.118)+float(layer)*13.7,c=floor(g);float near=9.;
        for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
          vec2 o=c+vec2(float(i),float(j)),h=fract(sin(vec2(dot(o,vec2(127.1,311.7)),dot(o,vec2(269.5,183.3))))*43758.5);
          vec2 d=g-o-.12-.76*h;
          near=min(near,length(d)+.34*fract(h.x*7.+h.y*3.));
        }
        float reach=mix(1.05,.16,shade);
        lit=max(lit,1.-smoothstep(reach-.15,reach+.17,near));
      }
      return lit;
    }
    float visibility(vec2 uv,float y,bool terrace){
      // (a strand of moss is too small to show the edge of a shadow, and there are twelve layers of them)
      #ifdef PILE
      const int A=3,B=4;
      #else
      const int A=5,B=8;
      #endif
      float turn=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+beat*.61803);
      vec2 a=vec2(cos(turn),sin(turn));mat2 step_=mat2(-.7374,.6755,-.6755,-.7374);
      float high=0.,hits=0.;
      for(int i=0;i<A;i++){
        float h=textureLod(atlas,uv+a*sqrt((float(i)+.5)/float(A))*.0105,1.).r*7.08333-.7;
        float over=step(y+.05,h);high+=h*over;hits+=over;a=step_*a;
      }
      if(hits<.5)return 1.;
      float lift=high/hits-y,r=clamp(lift*.034,.036,.13)/29.,lit=0.;
      // The picture is 2.8 cm to a texel, and a filtered step is straight only where it is cut at half its height.
      // Cut near its foot, the shade of every rail came out scalloped.
      float at=clamp(.5*lift,.05,.28);
      for(int i=0;i<B;i++){
        float h=textureLod(atlas,uv+a*sqrt((float(i)+.5)/float(B))*r,0.).r*7.08333-.7;
        lit+=1.-smoothstep(at*.6,at*1.4,h-y);a=step_*a;
      }
      lit/=float(B);
      float tree=smoothstep(1.1,2.3,lift)*(shadowPass>.5?0.:1.);
      if(tree>0.&&lit<.995){float thin=pow(lit,.5);lit=mix(lit,.07+.93*coins(uv*29.,1.-thin)*(.5+.5*thin),tree*.9);}
      return lit;
    }
    // Maple shade on an upright wall. The height picture also holds the trees seen from the front, every leaf and gap of
    // them. Seen from the sun they are the same trees, a stride to the left and a head higher, so the wall looks them up
    // there and blurs them by as much as the sun's own disc does over that distance. (Two inventions stood here before,
    // thinned noise and round suns under a painted crown. Both read as stains on the plaster.)
    float leafShade(vec2 q){
      vec2 at=q+vec2(-1.75,.92);
      float sum=0.;
      for(int i=0;i<12;i++){
        float a=2.39996*float(i),r=sqrt((float(i)+.5)/12.)*.062;
        sum+=textureLod(atlas,vec2((at.x+r*cos(a)-36.)/29.,(at.y+r*sin(a))/7.1),1.1).a;
      }
      float near=smoothstep(.03,1.,sum/12.)*smoothstep(7.1,6.,at.y);
      // A second crown stands out of the picture on the right. It is the same tree turned round, further from the wall, so
      // its leaves arrive softer and let more light through. (With one tree only, half the wall lay bare.)
      vec2 far=vec2(110.6-q.x*1.06,q.y*.94+.62);
      sum=0.;
      for(int i=0;i<8;i++){
        float a=2.39996*float(i)+.7,r=sqrt((float(i)+.5)/8.)*.060;
        sum+=textureLod(atlas,vec2((far.x+r*cos(a)-36.)/29.,(far.y+r*sin(a))/7.1),1.6).a;
      }
      return max(near,.86*smoothstep(.05,1.,sum/8.)*smoothstep(7.1,6.,far.y));
    }
    void main(){
      vec3 p=plan;
      if(p.y>cut||shadowPass>.5&&p.y<(spring>.5?.132:-.14))discard;
      float k=floor(tag.x+.5),id=tag.y;
      
      float delta=surveyFront(plan-wave.xyz,phase,wave.w);
      if(k==17. && delta>=1.54)discard;
      if(delta>=1.55){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 N=normalize(n),V=normalize(cameraPosition+vec3(30.,0.,24.)-plan);
      // A leaf has two sides. A mound or a trunk only curves away at its rim, so there the normal stops at the edge.
      float away=dot(N,V);
      if(away<0.)N=(k>.5&&k<2.5)||k==11.||k==27.?normalize(N-1.03*away*V):-N;
      if(k==17.){
        bool east=p.x>40.8&&p.z>8.23;
        if((east&&V.x>0.)||(!east&&V.z<0.))discard;
        vec3 R=reflect(-V,N);
        float dir=max(.069,east?-R.x:R.z);
        float x=east?p.z:p.x;
        float az=east?R.z:R.x;
        // No two panes of a long run hang in quite the same plane, so each one shows its own slice of the garden.
        float pane=floor((x-(east?12.7:29.62))/(east?1.9:1.852)),turn=fract(sin(pane*12.9898+4.1)*43758.5453);
        az+=.050*(turn-.5);R.y+=.026*(fract(turn*7.13)-.5);
        vec2 q=vec2(x,p.y)+vec2(az,R.y)*(east?5.8:5.)/dir;
        vec2 uv=vec2((q.x-(east?5.:18.))/29.,q.y/7.1);
        vec4 image=texture2D(atlas,clamp(uv,vec2(.001),vec2(.999)),.62);
        float crown=east?image.a:image.b;
        float sky=smoothstep(.34,4.66,q.y);
        // The evening behind the viewer: warm at the hills, slate blue overhead, a few long clouds, the ridge below it.
        float rise=R.y/max(.12,length(R.xz)),ridge_=.085+.11*f(vec2(az*.34+.2,.31)).r+.022*f(vec2(az*2.6,.7)).g;
        vec4 drift=f(vec2(az*.62+rise*.35,rise*1.9)+.17);
        vec3 evening=mix(vec3(.60,.405,.300),vec3(.215,.255,.345),smoothstep(.02,.62,rise));
        evening=mix(evening,vec3(.66,.43,.37),.62*smoothstep(.46,.74,drift.r+.24*(drift.g-.5))*smoothstep(.02,.16,rise));
        evening=mix(vec3(.150,.150,.168),evening,smoothstep(-.006,.010,rise-ridge_));
        vec3 reflection=mix(vec3(.11,.058,.027),evening,sky);
        reflection=mix(reflection,vec3(.047,.036,.017),.86*crown);
        float section=fract((x-(east?12.7:29.62))/(east?1.9:1.852));
        float inside=sin(section*3.142)*sin(p.y*.904);
        vec3 smoke=mix(vec3(.057,.029,.015),vec3(.276,.142,.058),inside);
        vec3 glass=mix(smoke,reflection,.46+.52*pow(1.-min(1.,dir),2.4));
        glass*=.38+.62*smoothstep(.012,.82,p.y);
        gl_FragColor=vec4(glass,glazing*(1.-smoothstep(-1.15,1.54,delta)));return;
      }
      // In the mirror the broad colour, silhouette and the sun mask
      // survive the ripple footprint. Skip the pore and fibre layers.
      if(shadowPass>.5&&spring<.5){
        vec2 t=(p.xz-vec2(18.,5.)-vec2(1.21,-.76)*p.y)/29.;
        float key=visibility(t,p.y,false)*sat(dot(N,normalize(vec3(1.21,1.,-.76))));
        vec3 base;
        if(k==12.||k==24.||k==13.||k==14.||k==22.){
          base=k==12.?mix(vec3(.076,.009,.003),vec3(.445,.061,.009),sat(id)):
            mix(vec3(.009,.033,.008),vec3(.106,.172,.028),sat(id));
          key=.34+.55*key;
        }else if(k==2.||k==27.)base=vec3(.069,.097,.019);
        else if(k==1.||k==3.)base=vec3(.174,.182,.179)*(.55+.74*id)*(.37+.63*smoothstep(-.13,.21,p.y));
        else if(k==11.)base=vec3(.122,.083,.052);
        else base=finish(p,N,V,k,id);
        vec3 bounce=vec3(.39,.428,.479)*(.84+.31*N.y);
        gl_FragColor=surveySurface(base*(bounce+vec3(1.96,1.42,.88)*key),delta);
        return;
      }
      float grain=0.,wet=0.;
      vec3 base;
      if(spring>.5&&(k==6.||k==7.||k==18.)){
        bool pavilion=p.x<47.1;
        base=k==18.?plank(N,id,vec3(.118,.060,.034),vec3(.066,.032,.018)):
          pavilion?plank(N,id,vec3(.286,.158,.090),vec3(.150,.072,.040)):plank(N,id,vec3(.318,.168,.094),vec3(.168,.076,.040));
      }
      else if(spring>.5&&k==9.)base=terraceStone(p,N,id);
      else if(spring>.5&&k==3.&&abs(id-.36)<.0005)base=flamed(p,N,vec3(.080,.076,.072),vec3(.268,.246,.222),length(fwidth(p)));
      else if(spring<.5&&k==9.)base=coping(p,N,id);
      else if(spring<.5&&k==6.)base=hinoki(p,N,id,grain);
      else if(k==1.||(spring<.5&&k==3.))base=granite(p,N,id,k,wet);
      else if(k==2.&&spring>.5)base=velvet(p,N,id)*mix(vec3(.89,.97,1.154),vec3(1.08,1.06,1.),smoothstep(49.,55.,p.x));
      else if((k==2.||k==27.)&&spring<.5&&p.z<24.)base=velvet(p,N,id)*(k==27.?.82+.65*tag.w:1.);
      else base=finish(p,N,V,k,id);
      vec3 L=normalize(vec3(1.21,1.,-.76));
      vec2 t=(p.xz-mix(vec2(18.,5.),vec2(36.,32.),spring))/29.;
      vec2 sun=t-vec2(1.21,-.76)*p.y/29.;
      bool terrace=spring<.5&&p.z<22.64&&p.x<36.&&(k==0.||k==6.||k==3.);
      // A face turned from the sun needs no shadow. (Leaves glow from behind, moss has a rim, and the far bank takes its
      // light from another side.)
      bool away_=dot(N,L)<=0.&&k!=2.&&k!=27.&&k<11.5&&!(spring>.5&&(k==1.||k==3.)&&p.x>=49.8);
      float vis=away_?0.:visibility(sun,p.y,terrace);
      // Keep the slatted roof crisp on the deck. The higher canopy casts
      // a wider penumbra than the roof on the west bank.
      if(!away_&&spring>.5&&p.x<49.8&&(k==1.||k==2.)){
        vec2 r=vec2(.00281,.00093);
        float coverage=.0;
        for(int j=0;j<8;j++){
          float h=textureLod(atlas,sun+r,0.).r*7.08333-.7;
          coverage+=1.-smoothstep(.04,.31,h-p.y);
          r=mat2(.7071,.7071,-.7071,.7071)*r;
        }
        vis=mix(vis,coverage*.125,.706);
      }
      // Broken shade under the spread of leaves, wide pools of warm light
      // separated by the fine leaf edge. All distances are in plan metres.
      vec2 leafUV=sun*29.;
      if(breeze>.0){
        float gust=sin(dot(leafUV,vec2(.621,-.331))-seconds*1.292);
        leafUV+=vec2(.019,-.009)*gust*breeze*smoothstep(.32,.87,phase);
      }
      float penumbra=f(leafUV*.138).g+.38*f(leafUV*.57).g+.21*f(leafUV*1.76).r;
      float spread=1.-smoothstep(1.9,4.61,length((p.xz-vec2(25.,19.))*vec2(1.,.75)));
      spread=max(spread,1.-smoothstep(1.1,5.8,length(p.xz-vec2(29.,24.))));
      if(spring>.5)spread=1.-smoothstep(2.4,7.9,length(p.xz-vec2(50.52,46.705)));
      vis*=1.-.816*spread*smoothstep(.591,.879,penumbra);
      float slab=texture2D(atlas,t,2.41).g*7.08333-.7;
      // An upright board asks the sky a hand's width in front of itself. Asked on its own line, it met its own top edge in
      // every other texel of the map and wore the answer as stripes.
      vec2 front=t+(k==6.||k==7.?N.xz*(1.-abs(N.y))*.0052:vec2(0.));
      float ao=1.-.53*rkRoof(atlas,front,.0060,p.y,.044,.271,.82);
      float key=max(0.,dot(N,L));
      bool leaf=k==12.||k==13.||k==14.||k==15.||k==22.||k==24.;
      if(leaf)key=.52*abs(dot(L,N))+.37+.56*pow(max(0.,dot(L,-V)),3.);
      float bounce=.425+.173*N.y+.054*N.z;
      vec3 light=vec3(.804,.862,.937)*bounce+vec3(1.924,1.379,.864)*key*(.086+.914*vis);
      float rim=pow(1.-max(dot(N,V),0.),3.);
      float shine=pow(max(0.,dot(normalize(V+L),N)),k==5.?96.:28.);
      if(k==6.||k==0.||k==3.){
        float contact=texture2D(atlas,t,1.1).g*7.08333-.7;
        // (one coarse texel stood here and drew a stepped border on the stone around the deck)
        ao*=1.-.62*rkRoof(atlas,t,.0036,p.y,.015,.120,0.);
        if(terrace&&k==0.){
          // The top-down map clears to -70 cm. The two footprints blend
          // into that background well before the last tuft meets the paving.
          float edge=smoothstep(-.58,-.16,contact);
          ao*=(1.-.29*edge)*(1.-.165*smoothstep(-.57,-.11,slab));
        }
        if(terrace&&k==6.){
          // The tabletop blocks the sky but admits light from the sides.
          vec2 q=abs(p.xz-vec2(${tea.x},${tea.z}));
          float gap=length(max(q-vec2(${tea.width/2},${tea.length/2}),0.));
          float foot=length(max(abs(q-vec2(${tea.legX},${tea.legZ}))-.029,0.));
          ao=mix(ao,.72,exp(-gap*12.))*(1.-.82*exp(-foot*38.));
        }
      }
      vec3 c=base*light*ao;
      bool green=leaf&&k!=15.;
      if(green){
        bool crown=k!=14.&&p.y>.75;
        float top=crown?textureLod(atlas,t,1.6).r*7.08333-.7:0.;
        c=leafSkin(base,N,V,L,p,vis,crown?max(top-p.y,0.):0.,id,vec3(.804,.862,.937)*.46,vec3(1.924,1.379,.864))*(crown?1.:ao);
      }
      if((spring<.5&&(k==1.||k==3.))||(spring>.5&&k==1.&&p.x<49.8)){
        vec3 H=normalize(V+L);
        float glaze=pow(sat(dot(N,H)),83.)*vis;
        float baseShade=.64+.36*smoothstep(-.096,.21,p.y);
        c=(c+base*vec3(.365,.332,.295)*sat(dot(N,normalize(vec3(-.7,.94,.29)))))*baseShade;
        c+=mix(vec3(.022,.024,.027),vec3(.046,.067,.058),wet)*(.119+.71*rim+glaze);
      }else if(k==1.||k==3.){
        vec2 q=vec2(p.x+.512*p.z,p.z-.77*p.y);
        vec4 r=f(q*1.36);
        vec3 facets=normalize(N+1.29*(r.gbr-.5)+.688*(f(q*9.9).rgb-.5));
        vec3 sunward=normalize(vec3(1.,.56,.315));
        float breakLight=max(dot(facets,sunward),0.)*(.38+.62*vis);
        c+=base*vec3(1.333,.995,.685)*breakLight;
        c*=.72+.28*smoothstep(.01,.67,p.y);
        if(k==3.)c+=vec3(.062,.056,.053)*rim;
      }
      if(spring<.5){
        if((k==2.||k==27.)&&p.z<24.){
          float fuzz=(.31+.69*vis)*pow(1.-sat(dot(N,V)),2.);
          c+=base*vec3(.566,.71,.31)*fuzz;
        }
        if(k==6.){
          vec3 H=normalize(V+L);
          float glint=pow(sat(dot(H,N)),mix(68.,22.,grain));
          float sky=.017+.067*rim;
          c+=vec3(.751,.826,.89)*sky*ao*(.89+.11*vis)*(.88+.25*grain)
             +vec3(.132,.11,.083)*glint*(1.-.57*grain)*vis;
        }
        if(k==${TABLE}.&&p.y>${tea.top-.048}){
          vec2 q=abs(p.xz-vec2(${tea.x},${tea.z}));
          float tray=length(max(q-vec2(.28,.222),0.));
          c=(c+vec3(.046,.034,.019)*rim)*(.48+.52*smoothstep(0.,.066,tray));
        }
        if(k==9.){
          c+=vec3(.076,.083,.077)*rim*ao;
          c+=vec3(.127,.118,.096)*vis*pow(max(0.,dot(normalize(V+L),N)),65.);
        }
        if(k==29.){
          float fleck=f(vec2(p.x+p.z,p.y*.72)*.867+vec2(.012,-.051)*seconds).g;
          c+=vec3(.04,.069,.071)*(.45+.55*rim)*smoothstep(.32,.79,fleck);
        }
        if(k==21.)c+=vec3(.145,.188,.165)*(.13+.85*rim+shine*.55);
        if(k==10.||k==5.)c*=.91+.15*f(vec2(p.x+.67*p.z,p.y)*2.4).a;
      }
      if(spring<.5&&leaf&&!green&&p.z<24.){
        float through=pow(sat(dot(-V,L)),3.)*(.3+.7*vis);
        c+=base*(vec3(1.1,.802,.37)*through+.19*rim);
      }
      if(k==8.)c+=.052*rim;
      if(k==5.||k==10.||k==16.||k==21.)c+=vec3(.56,.487,.32)*(.32*rim+.46*shine);
      if(k<1.5||k==9.||k==3.||k==6.&&spring>.5)c+=vec3(.115,.086,.061)*shine*vis;
      if(k==1.&&spring>.5)c=mix(c,c*.495+vec3(.124,.149,.12)*rim,1.-smoothstep(-.13,-.044+.031*noise(p.xz*3.),p.y));
      if(spring>.5){
        if(p.x<49.8){
          if(k==8.||k==20.){
            float wrap=.5+.5*smoothstep(-.4,.7,N.y);
            c*=vec3(.932,.953,.957)*(.93+.14*wrap);
            c+=base*.042*rim;
            if(id>1.)c*=vec3(.796,.859,1.07);
          }
          if(k==6.||k==7.){
            c+=vec3(.072,.052,.033)*(.31*rim+shine*vis)*ao;
            if(k==6.){
              vec2 bed=max(abs(p.xz-vec2(44.442,43.029))-vec2(1.45,.70),vec2(0.));
              c*=1.-.45*exp(-length(bed)*14.);
            }
          }
          if(k==2.)c+=base*rim*(.32+.21*vis);
        }
        if(k==24.)c*=mix(vec3(.64,.69,.74),vec3(1.08,.986,.83),smoothstep(.32,4.21,p.y)*(.41+.62*f(p.xz*.784).r));
        if(k==1.||k==3.)c*=.583+.417*smoothstep(.138,.237+.04*f(p.xz*2.7).b,p.y);
        if((k==3.||k==4.||k==9.) && p.z>45.){
          // Darker stone along the damp inside of the coping and the stepped weir.
          vec2 edge=abs(p.xz-vec2(56.25,47.32))-vec2(3.51,1.54);
          float gap=length(max(edge,vec2(0.)));
          float wetting=f(p.xz*4.2+p.y*.712).b;
          float damp=(1.-smoothstep(.018,.058+.084*wetting,gap))*(1.-smoothstep(.184,.269,p.y));
          float jet=length((p.xz-vec2(52.824,47.131))*vec2(1.,.79));
          damp=max(damp,1.-smoothstep(.19,.326+.125*wetting,jet));
          c=c*(1.-.31*damp)+vec3(.047,.058,.062)*damp*(rim+.31*shine);
        }
        if(k==8.)c*=vec3(1.22,1.25,1.353);
        if(k==25.){
          vec2 q=p.xy;
          float sway=breeze*.014*sin(seconds*.9+p.y*.8);
          float sun=1.-leafShade(q+vec2(sway,.3*sway));
          // Trowelled lime: long passes of the float, a fine bloom, a darker damp foot.
          float pass=f(p.xy*vec2(.41,1.17)+.13).g,bloom=f(p.xy*2.4).g,tooth=f(p.xy*13.8).r;
          float foot=smoothstep(.02,.46,p.y+.12*(bloom-.5));
          c=vec3(.564,.455,.344)*(.80+.19*bloom+.12*tooth+.13*(pass-.5))*(.80+.20*foot)
            *(vec3(.541,.577,.628)+sun*vec3(1.02,.80,.575))*(.83+.17*ao);
        }
        if(k==26.){
          // Reeded glass over translucent washi. Each flute is a round bar: it turns the view by up to fifty degrees either
          // way, so it holds the whole garden squeezed into ten centimetres, sky, trunks and all, with the sun as one
          // thin line. From afar, where a flute is thinner than a few pixels, the bars settle into their average.
          float at_=(p.x-51.49)*9.7085,cell_=floor(at_+.5),u_=(at_-cell_)*2.,wide_=fwidth(at_);
          float keep_=(1.-smoothstep(.16,.42,wide_))*(cameraPosition.y<-.2?.22:1.);        // (the pool's mirror looks up from below: moving water has no sharp ribs)
          float turn=u_*.86*keep_;
          vec3 bar=normalize(vec3(sin(turn),0.,cos(turn)));
          vec3 dir=reflect(-V,bar);
          float out_=6.81/max(.22,abs(dir.z));
          vec2 q=p.xy+dir.xy*out_;
          float tree=texture2D(atlas,clamp(vec2((q.x-36.)/29.,q.y/7.1),vec2(.001),vec2(.999)),2.1).b;
          float broken=1.-.80*leafShade(p.xy+vec2(breeze*.014*sin(seconds*.9+p.y*.8),0.));
          // through the bar: the paper behind, lit from the room, its folds stretched by the lens
          float lens=1.-u_*u_*keep_;
          vec2 behind=vec2(cell_*.103+u_*.21,p.y);
          float veil=.5+.5*noise(behind*vec2(3.1,1.4)),fibre_=noise(vec2(behind.x*46.,p.y*3.1));
          vec3 inside=vec3(.520,.378,.205)*(.34+.42*lens+.26*veil+.07*fibre_);
          // on the bar: sky above, hills and garden below, trunks and leaves as dark vertical streaks
          vec3 sky_=mix(vec3(.66,.67,.63),vec3(.46,.60,.76),smoothstep(2.4,8.,q.y));
          vec3 bank=mix(vec3(.105,.098,.074),vec3(.062,.098,.034),smoothstep(.25,.9,q.y+.5*noise(vec2(q.x*1.7,5.))));
          vec3 reflection=mix(bank,sky_,smoothstep(1.7,2.7,q.y+1.1*noise(vec2(q.x*.62,2.))-.35));
          reflection=mix(reflection,vec3(.050,.052,.024),tree*.82);
          float face=clamp(dot(bar,V),0.,1.);
          float fres=.075+.925*pow(1.-face,4.2);
          c=mix(inside,reflection,clamp(.22+.66*fres,0.,.94))*(.70+.30*smoothstep(.03,2.691,p.y));
          c*=(.60+.40*broken)*vec3(.80,.70,.49);      // (bronze glass: what it holds and what it mirrors both turn golden)
          // the valley between two bars, and the sun drawn down each one
          float valley=smoothstep(1.-.10-wide_*2.,1.,abs(u_))*keep_;
          c*=1.-.62*valley;
          float line_=(1.-smoothstep(.022,.050+wide_*2.2,abs(u_-.36+.10*V.x)))*min(1.,.05/(wide_+.03))*keep_;
          c+=vec3(1.62,1.24,.80)*line_*broken*broken*(.36+.34*noise(vec2(cell_*7.3,p.y*1.7)));
          c+=vec3(.20,.24,.27)*(1.-smoothstep(.02,.07+wide_*2.2,abs(u_+.62)))*min(1.,.07/(wide_+.04))*keep_*.55;
        }
        if(leaf){
          float through=pow(max(.0,dot(V,normalize(vec3(.49,-.316,.42)))),2.2);
          c*=green?vec3(1.18,1.08,.90):vec3(1.34,1.182,.846)+vec3(.89,.657,.331)*through;
        }
        if(k==2.)c*=.693+.335*f(p.xz*.448).g;
        if(k==25.)c*=vec3(.802,.716,.627);
        if(k==26.)c*=vec3(.629,.57,.596);
        if(dusk>.5){
          // A soft pool of light from inside and two narrow uplights
          // beneath the maple. No extra lights or shadow maps.
          vec3 moon=vec3(.052,.096,.196);
          vec3 warm=vec3(1.46,.752,.283);
          float spill=exp(-.534*max(0.,p.z-41.2))*smoothstep(.61,1.,N.y);
          vec2 a=p.xz-vec2(50.689,46.621);
          vec2 b=p.xz-vec2(52.561,47.144);
          float gleam=exp(-dot(a,a)/(1.+p.y*.416))+exp(-dot(b,b)*2.);
          c*=k==26.?vec3(1.72,1.149,.538):moon+warm*(.473*spill+.747*gleam);
        }
      }
      gl_FragColor=surveySurface(c,delta);
      ${host.SerraSway.mark(false)}
    }`;
  function decks(b,low){
    const rng=random(282);
    function platform(x,z,w,d,n,top){
      for(let j=0;j<n;j++){
        const l=z+(j+.5)*d/n;
        b.box(BOARD,x+w/2,top-.026,l,w,.052,d/n-.004,.004,rng(),low?1:2);
      }
      for(const u of [x+.116,x+w-.116,x+w*.5]){
        b.box(ASH,u,top-.092,z+d/2,.109,.08,d-.069,.003,1.4);
        for(const p of [.15,d*.5,d-.15])b.box(ASH,u,(top-.132-.331)/2,z+p,.125,top-.132+.331,.128,.009,2.403);
      }
      for(const v of [z+.055,z+d-.055])b.box(WOOD,x+w/2,top-.082,v,w-.083,.06,.046,.005,.54);
    }
    platform(22.61,14.50,3.88,5.55,39,.14);
    platform(26.41,22.65,7.44,2.57,18,.111);
    for(const [i,[x,z,w,d,h]] of crossing.entries()){
      b.box(BASALT,x,-.17,z,w*.825,.394,d*.68,.008,.424);
      const start=b.p.length;
      b.box(GRANITE,0,0,0,w,.183,d,.032,.13+.31*i,3);
      for(let j=start;j<b.p.length;j+=3){
        const q=b.p[j],v=b.p[j+2];
        b.p[j]+=.011*sin(v*23+41*q);
        b.p[j+2]+=.018*sin(q*8+i)+.006*cos(q*34);
        b.p[j+1]+=.005*sin(q*14+v*8);
      }
      turn(b,start,x,h-.0915,z,[-.016,.017,.023][i]);
    }
    // Preserve the original thirty-eight cap stones, top at +34 mm.
    // Each cut stone is 76 mm deep with a 5 mm eased arris. Bedding
    // stops 3 mm short of the surface and seals the ends of each joint.
    function cap(x,z,w,d,end){
      const at=b.a.length;
      b.box(RIM,x,-.004,z,w,.076,d,.005,rng(),low?1:2);
      if(end)for(let i=at+2;i<b.a.length;i+=4)b.a[i]=1;
    }
    for(const z of [25.41,30.59]){
      for(let i=0;i<14;i++){
        const l=14.36/14;
        cap(23.82+l*(i+.5),z,l-.004,.38,false);
      }
      b.box(BED,31,-.004,z,14.352,.070,.374);
    }
    for(const x of [24.01,37.99]){
      for(let i=0;i<5;i++)cap(x,25.6+(i+.5)*.96,.38,.956,true);
      b.box(BED,x,-.004,28,.374,.07,4.796);
    }
    // A continuous seat below the joint. Line the four sides all the
    // way through the water plane so no light leaks out at a low lens.
    for(const z of [25.55,30.45]){
      b.box(BASALT,31,-.045,z,13.604,.012,.092);
      b.box(LINER,31,-.112,z,13.6,.13,.1,0,0);
    }
    for(const x of [24.15,37.85]){
      b.box(BASALT,x,-.045,28,.092,.012,4.8);
      b.box(LINER,x,-.112,28,.1,.13,4.8,0,1);
    }
    // Separate seat and back pads fastened to a continuous hinoki base.
    function bench(x,z,length,count,angle,returnDepth=0){
      const first=b.p.length,along=Math.abs(angle)>1?1:0;      // (a bench turned a quarter keeps its grain along its length: end grain ran across the back in stripes)
      b.box(ASH,0,.201,0,length-.191,.12,.669,.008,.67);
      b.box(WOOD,0,.304,0,length,.095,.861,.011,along+.25,2);
      for(let j=0;j<count;j++){
        const l=length/count,u=-length/2+(j+.5)*l;
        b.box(WOOD,u,.536,-.403,l-.003,.466,.044,.006,along+.336);
        // Shorten only the corner upholstery. Keep its far seam fixed.
        const inset=j===count-1?returnDepth:0;
        pad(b,u-inset/2,.442,.043,l-inset-.014,.195,.782,.065,0,-.012,.41+.09*j,0,low);
        pad(b,u-inset/2,.694,-.245,l-inset-.01,.42,.182,.071,0,-.18,.38+.09*j,1,low);
      }
      turn(b,first,x,0,z,angle);
    }
    bench(23.586,17.19,4.30,4,PI/2,.084);bench(24.948,15.478,1.862,2,0);
    // Butt into the long back and continue the north panels to the corner.
    // Keep the same 3 mm joint and tuck the short pillow inside the return.
    b.box(WOOD,23.61,.536,15.075,.807,.466,.044,.006,.336,2);
    pad(b,23.727,.694,15.233,.555,.42,.182,.071,0,-.18,.471,1,low);
    for(const [x,z,theta,r] of [[23.59,18.78,1.48,.15],[23.65,16.03,1.72,-.17],[24.22,15.55,.281,-.14],[25.501,15.5,-.142,.12]])
      pad(b,x,.736,z,.495,.463,.175,.072,theta,-.274,r+.44,2,low,r);
    // A light floating lip over an inset apron and four square ash legs.
    const {x:cx,z:cz,width,length,top,legX,legZ}=tea;
    const underside=top-.043;
    b.box(TABLE,cx,top-.0215,cz,width,.043,length,.009,1.48,low?2:4);
    for(const s of [-1,1]){
      b.box(TABLE,cx,underside-.03,cz+s*legZ,2*legX-.057,.06,.034,.004,.38);
      b.box(TABLE,cx+s*legX,underside-.03,cz,.034,.06,2*legZ-.057,.004,1.71);
      for(const t of [-1,1]){
        b.box(TABLE,cx+t*legX,(underside+.14)/2,cz+s*legZ,.058,underside-.14,.058,.005,2.64,2);
      }
    }
    // Centre the complete service as one piece on the new top.
    const serviceStart=b.p.length;
    b.box(IRON,cx,.467,17.56,.561,.02,.444,.007);
    for(const s of [-1,1]){
      b.box(IRON,cx,.487,17.56+s*.218,.56,.025,.011,.002);
      b.box(IRON,cx+s*.275,.487,17.56,.012,.025,.422,.002);
    }
    const kx=cx-.067;
    lathe(b,POT,kx,.477,17.514,[[0,0],[.072,0],[.108,.024],[.123,.063],[.121,.087],[.086,.127],[.076,.131],[0,.132]],.37);
    for(let j=0;j<8;j++){
      const g=new T.TorusGeometry(.121-.0011*(j-4)**2,.0026,5,36);g.rotateX(PI/2);b.add(g,IRON,.23,kx,.521+.0085*j,17.514);
    }
    // The spout returns down the bore. Keep the rolled lip hollow at tea height.
    const spout=b.p.length;
    lathe(b,POT,0,0,0,[[.041,0],[.039,.033],[.030,.068],[.019,.121],[.017,.151],[.019,.156],[.018,.16],[.014,.161],[.012,.157],[.011,.131],[.017,.088],[0,.086]],.26,low?14:28);
    turn(b,spout,kx+.01,.542,17.565,0,.93);
    for(const s of [-1,1]){
      const tab=new T.TorusGeometry(.011,.003,6,low?12:24);
      b.add(tab,IRON,.6,kx+s*.114,.581,17.514);
    }
    b.disc(POT,kx,.616,17.514,.072,.014);
    lathe(b,IRON,kx,.623,17.514,[[0,0],[.017,0],[.01,.007],[.019,.015],[.018,.021],[.009,.025],[0,.025]],.56,low?18:36);
    b.disc(POT,kx+.036,.623,17.516,.0024,.001);
    line(b,IRON,[V(kx-.113,.549,17.514),V(kx-.108,.708,17.514),V(kx,.772,17.514),V(kx+.108,.708,17.514),V(kx+.113,.549,17.514)],.0068,.2,26);
    for(const z of [17.495,17.657]){
      lathe(b,POT,cx+.146,.477,z,[[0,0],[.035,0],[.037,.012],[.056,.042],[.059,.075],[.054,.074],[.052,.044],[0,.02]]);
      b.disc(TEA,cx+.146,.536,z,.053,.002);
    }
    turn(b,serviceStart,0,top-.457,cz-17.56,0);
    // Two low chaises on the pool terrace, neither one floating.
    for(const x of [28.08,32.16]){
      for(const z of [23.58,24.24])b.box(ASH,x,.161,z,1.934,.10,.073,.005);
      b.box(WOOD,x,.23,23.91,2.131,.065,1.032,.014,.37);
      pad(b,x,.355,23.91,2.079,.196,1.015,.071,0,.006,.77,0,low);
      pad(b,x+.675,.584,23.91,.975,.466,.186,.073,-PI/2,-.563,.54,1,low);
      pad(b,x+.534,.578,23.91,.569,.273,.148,.071,-PI/2+.039,-.601,.31,2,low,.017);
      for(const s of [-1,1])rod(b,ASH,V(x+.976,.261,23.91+.282*s),V(x+.78,.706,23.91+.282*s),.021,.019);
      b.disc(LINEN,x+.904,.424,23.91,.105,.888,V(0,0,1),.83);
      for(const s of [-1,1])b.disc(SEAM,x+.904,.424,23.91+.438*s,.108,.009,V(0,0,1),.834);
    }
    for(const a of [0,2.094,4.189])b.disc(IRON,30.12+.228*sin(a),.321,23.93+.228*cos(a),.016,.43);
    b.disc(ASH,30.12,.55,23.93,.316,.044);
    lathe(b,POT,30.112,.572,23.935,[[0,0],[.072,0],[.128,.031],[.151,.098],[.131,.15],[.061,.178],[.042,.207],[.035,.204],[.031,.17]]);
  }
  // Grow all of the overlapping cushions on one surface. Centimetre-scale
  // ridges join on a common grid and the skirt continues under the water.
  function carpet(b,low){
    const pitch=low?.058:.037,inv=1/pitch,cols=Math.ceil(20*inv),rows=Math.ceil(16*inv);
    const levels=new Float32Array(cols*rows).fill(-.22);
    const indices=new Uint32Array(levels.length);
    function pad(batch,x,y,z,w,h,d,seed){
      if(z>24){tuft(batch,x,y,z,w,h,d,seed,low);return}
      const X=(x-21)*inv,Z=(z-8)*inv;
      const x0=Math.max(1,Math.floor(X-w*inv)-1),x1=Math.min(cols-2,Math.ceil(X+w*inv)+1);
      const z0=Math.max(1,Math.floor(Z-d*inv)-1),z1=Math.min(rows-2,Math.ceil(Z+d*inv)+1);
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const r=(i-X)*pitch/w,v=(j-Z)*pitch/d;
        const q=r*r+v*v+.083*r*v*sin(seed)+.128*r*sin(5*v+seed)+.041*v*cos(7*r-2*v+seed);
        if(q>=1.13)continue;
        const skirt=Math.max(0,q-.61);
        const val=y+h*(.87-.61*q-.18*q*q)-skirt*skirt*1.25;
        const at=i+j*cols,old=levels[at];
        const merge=Math.max(0,.083-Math.abs(old-val));
        levels[at]=Math.max(old,val)+merge*merge/.332;
      }
    }
    function knit(){
      const rng=random(62184);
      for(let k=0;k<levels.length;k++)if(levels[k]>-.22){
        const x=(k%cols)*pitch,z=Math.floor(k/cols)*pitch;
        levels[k]+=.023*sin(7*x+2.9*z)*cos(11*z-3*x)+.014*cos(17*x-11*z)+.009*sin(32*z+29*x)+.011*(rng()-.5);
      }
      // Round the steep skirt where the bank intersects the paving. Keep
      // the planted crests and the submerged boundary on the original grid.
      const rim=levels.slice();
      for(let k=cols+1;k<levels.length-cols-1;k++){
        if(levels[k]<=-.16||levels[k]>=.115)continue;
        const mean=(rim[k-1]+rim[k+1]+rim[k-cols]+rim[k+cols])*.25;
        const weight=.69*Math.max(0,1-Math.abs(rim[k])/.16);
        levels[k]+=weight*(mean-rim[k]);
      }
      function add(k){
        if(indices[k])return indices[k]-1;
        const x=21+(k%cols)*pitch,z=8+Math.floor(k/cols)*pitch;
        const a=levels[k-1]-levels[k+1],c=levels[k-cols]-levels[k+cols];
        const m=1/Math.hypot(a,2*pitch,c),seed=rng();
        const t=b.p.length/3;
        const Y=levels[k],jitter=pitch*(.14+.37*Math.min(1,Math.abs(Y)*7));
        const X=x+(rng()-.5)*jitter,Z=z+(rng()-.5)*jitter;
        b.point(X,Y,Z,m*a,2*pitch*m,m*c,MOSS,seed);
        // A few short irregular spore stalks soften the near silhouette.
        // Grow from the same vertex so there can be no floating tuft.
        if(!low&&Y>.009&&seed<(Y<.057?.24:.135)&&(Z>18.96&&X<31.6||Z<16.4&&X>29||Y<.071&&Z<22)&&!(X<26.53&&Z<20.08||X>24.75&&X<26.58&&Z<21.63)){
          for(let sprig=0;sprig<4;sprig++){
            const u=2.4*sprig+Y*42,h=.006+.014*rng();
            const dx=cos(u)*.0029,dz=sin(u)*.0029,tone=.19+.56*rng();
            const q=b.p.length/3;
            for(const side of [-1,1]){
              b.point(X+dz*side,Y-.006,Z-dx*side,m*a,.69,m*c,SPORE,tone,side,0);
              b.point(X+dx+dz*side*.64,Y+h*.581,Z+dz-dx*side*.64,dx*74,.91,dz*74,SPORE,tone,side,.384);
            }
            b.point(X+dx*3.14,Y+h,Z+dz*3.14,dx*92,.62,dz*92,SPORE,tone,0,.97);
            b.i.push(q,q+2,q+3,q,q+3,q+1,q+1,q+3,q+4);
          }
        }
        indices[k]=t+1;
        return t;
      }
      for(let j=1;j<rows-2;j++)for(let i=1;i<cols-2;i++){
        const k=j*cols+i,r=k+cols;
        if(Math.max(levels[k],levels[k+1],levels[r],levels[r+1])<-.166)continue;
        const a=add(k),d=add(r),c=add(r+1),u=add(k+1);
        if(Math.abs(levels[k]-levels[r+1])<Math.abs(levels[k+1]-levels[r]))b.i.push(a,d,c,a,c,u);
        else b.i.push(a,d,u,u,d,c);
      }
    }
    function surface(x,z){
      const i=Math.round((x-21)*inv),j=Math.round((z-8)*inv);
      return levels[j*cols+i]??-.22;
    }
    return {pad,knit,surface};
  }
  function banks(b,low){
    // Keep the southern pool coping unchanged. The rocks that interrupt
    // the pond reflection use the same worn mesh as the depth pass.
    function stone(batch,x,y,z,w,h,d,id,lean=0){
      const form=z<24?host.SerraGarden.wornStone:host.SerraGarden.stone;
      return form(batch,x,y,z,w,h,d,id,lean,ROCK,low);
    }
    const bed=carpet(b,low),sowing=[];
    function plant(isFern,x,y,z,r,seed,lite){
      if(z>24){
        const grow=isFern?host.SerraGarden.fern:host.SerraGarden.rush;
        grow(b,x,y,z,r,seed,lite);return;
      }
      // Keep the planted sites and tuck the crown under the finished moss.
      if(bed.surface(x,z)<y+.014)bed.pad(b,x,-.01,z,.197,.085+y,.19,seed);
      sowing.push([isFern,x,y,z,r,seed,lite]);
    }
    const rush=(_, ...args)=>plant(false,...args),fern=(_, ...args)=>plant(true,...args);
    // Apply the same sampled shoreline to every tuft, ledge and boulder.
    const rng=random(6363);
    function offset(j,s){
      const [x,z]=shore[j],N=shore.length;
      const [a,c]=shore[(j+N-1)%N],[d,e]=shore[(j+1)%N],l=Math.hypot(e-c,d-a);
      return [x+s*(e-c)/l,z-s*(d-a)/l];
    }
    for(let i=0;i<shore.length;i++){
      const [x,z]=shore[i];
      if(x<26.486&&z>14.41&&z<20.05||x<26.51&&z>=20.05)continue;
      const [u,v]=offset(i,.069);
      const w=.311+.478*rng(),h=.122+.278*rng();
      stone(b,u,-.179,v,w,h,w*(.761+.48*rng()),921+i,.032);
      // Moss comes down just past the coping. Seal the narrow gaps
      // between ledges that would otherwise expose the paving below.
      const [m,l]=offset(i,.233);
      bed.pad(b,m,-.031,l,.39,.158,.389,i);
      if(i%3===2)rush(b,m,.031,l,.278,2301+i,low);
      if(!low&&i%6===1)fern(b,m,.041,l,.332,783+i,false);
      const [a,c]=offset(i,.503+.121*rng());
      if(i%2===0)bed.pad(b,a,.008,c,.57,h*.907,.511,621+i,low);
      if(i%4===0)rush(b,a,.093,c,w*.661,148+i,low);
      if(i%9===0)fern(b,a,.061,c,.678*w,632+i,low);
      if(i%6===1)stone(b,a,.02,c,w*1.34,h*1.54,w*1.37,211+i);
    }
    for(const [x,z,w,h,d,lean] of [
      [33.81,12.81,1.283,3.147,1.353,-.62],[34.79,15.4,1.232,1.12,1.087,.074],
      [31.839,12.314,.845,1.582,.97,.27],[35.46,16.41,1.123,.797,.759,-.082],
      [30.65,12.844,1.043,1.103,1.036,-.12],[30.06,12.63,.915,.586,1.36,-.12],
      [37.28,17.39,1.08,1.115,.749,-.131],[37.464,20.111,1.124,.82,.951,.012],
      [28.68,13.42,1.218,.901,.718,-.27],[26.686,14.866,1.31,.758,.927,.048],
      [27.35,21.476,.91,.351,.827,-.06],[24.352,20.582,.72,.397,.931,.041],
      [38.512,29.58,1.21,1.709,1.282,-.419],[38.123,29.025,.948,.588,.911,.033],
      [38.332,26.382,1.398,.927,.891,-.15],[39.388,26.727,1.024,1.91,1.12,.187],
      [23.112,25.487,.712,.587,.811,-.044],[23.549,24.965,.567,.354,.621,.046]
    ])stone(b,x,-.049,z,w,h,d,Math.floor(rng()*4266),lean);
    // The upright stones break into lighter offset faces along the fault.
    stone(b,34.201,-.06,13.05,.73,2.36,.95,1291,-.39);
    stone(b,33.37,-.031,13.216,.61,1.791,.59,4121,-.192);
    stone(b,33.86,-.053,13.38,.538,1.306,.417,88,-.166);
    stone(b,32.297,-.023,12.8,.756,.713,.91,52,-.239);
    stone(b,30.12,-.017,13.02,.849,.556,.951,9113,.114);
    stone(b,38.41,-.022,29.204,.822,1.118,.79,890,-.431);
    for(const [x,z,w,d,n] of [[35.72,14.48,1.43,1.92,38],[37.47,19.076,.805,1.842,17],
      [31.12,12.01,3.265,.76,28],[27.67,13.582,1.481,.816,15],
      [38.913,27.951,.825,2.028,28],[23.326,25.563,.54,.477,7],[24.248,20.722,.44,.588,7]]){
      for(let j=0;j<n;j++){
        const a=j*2.4,f=sqrt(rng()),X=x+f*w*cos(a),Z=z+f*d*sin(a),h=.235+rng()*.423;
        bed.pad(b,X,0,Z,.51,h*(1.21-.517*f),.48,Math.ceil(rng()*23795),low);
        if(j%3===1)rush(b,X,h*.35,Z,.613,6192+j,low);
        if(j%5===3)fern(b,X,h*.361,Z,.532,197+j,low);
      }
    }
    for(const [x,z,r] of [[27,13.48,.57],[33.28,11.47,.756],[35.421,12.38,.735],[37.344,16.48,.785],
      [37.71,20.61,.64],[38.91,27.48,.691],[38.277,29.744,.608],[24.40,20.55,.335],[30.33,20.688,.413]])
      azalea(b,x,.047,z,r,Math.ceil(rng()*8113),false,low,bed.pad);
    // Join the feet at both ends of the step without growing across its
    // walking surface. The underside runs into the surrounding bank.
    bed.pad(b,24.532,-.037,21.174,.289,.246,.406,480);
    bed.pad(b,27.117,-.022,21.234,.286,.186,.414,990);
    // Low fringe at the landing and between the first two split steps.
    for(const [x,z,r] of [[24.84,20.025,.351],[24.614,20.85,.391],[24.747,21.46,.251],[27.007,21.046,.39],[27.402,21.669,.435]]){
      fern(b,x,.079,z,r,Math.floor(x*z*111),low);
      rush(b,x,.072,z,r*.777,Math.round(x*z*153),low);
    }

    // Raised granite fins and one Japanese maple carry the long view.
    maple(b,35.61,.07,14.441,3.01,1.711,1.53,8037,true);
    for(const [x,z,w,d] of [[40.151,12.523,.77,2.729],[38.946,28,2.112,5.52],[23.145,25.129,1.16,1.31]]){
      for(let i=0;i<17;i++)b.oval(MOSS,x+w*(rng()-.5),-.043,z+d*(rng()-.5),.313,.172,.318,rng());
    }
    // Two low crowns on the existing narrow planting strip by G1.
    maple(b,39.731,.034,13.085,1.017,1.217,-1.48,6631,low?'distant':'court',true);
    maple(b,38.354,.03,27.84,1.51,1.383,2.194,5549,low?'distant':'court',true);
    for(let i=0;i<10;i++){
      const z=11.317+i*.272;
      fern(b,40.262+.207*Math.cos(i*2.4),.086,z,.35+.127*Math.sin(i*2.2),543+i,true);
    }
    rush(b,40.152,.082,13.442,.788,87,low);
    stone(b,40.02,.021,12.869,.577,.613,.653,689);
    // A low cushion catches the exposed root flare behind the east rim.
    bed.pad(b,38.38,-.036,27.84,.49,.201,.565,5549);
    // The bed meets the back of the coping. Roll only the low ends of
    // the cushions and stone toes clear of the pool, before baking the
    // same silhouette into the lighting atlas. Leave the crowns in place.
    for(let j=0;j<b.p.length;j+=3){
      const x=b.p[j],y=b.p[j+1],z=b.p[j+2];
      if(y>.76||z<24.91||z>31.3||x>24.6&&x<37.4)continue;
      const kind=b.a[j/3*4];
      if(kind!==ROCK&&kind!==MOSS&&kind!==GRASS&&kind!==FLOWER&&kind!==FERN&&kind!==TWIG)continue;
      const sign=x<31?-1:1,d=sign*(x-(x<31?24.2:37.8));
      const span=.98;
      if(d>=span)continue;
      const t=Math.min(1,Math.max(0,(.76-y)/.61)),curve=t*t*(3-2*t);
      // This bend has strictly positive derivative even at a long toe.
      const a=span-d,k=kind===ROCK?.88:.97;
      const amount=a*a/(a+k),delta=amount*curve;
      const dx=1-curve*(1-k*k/((a+k)*(a+k)));
      const dy=-(6/.61)*t*(1-t)*amount;
      const nx=b.n[j]/dx,ny=b.n[j+1]-sign*dy*nx,nz=b.n[j+2];
      const len=Math.hypot(nx,ny,nz)||1;
      b.n[j]=nx/len;b.n[j+1]=ny/len;b.n[j+2]=nz/len;
      b.p[j]+=sign*delta;
    }
    bed.knit();
    for(const [isFern,x,y,z,r,seed,lite] of sowing){
      const level=bed.surface(x,z);
      const height=Math.min(level-.032,Math.max(y,level-.131));
      const length=Math.max(.235,r-Math.max(0,height-y)*.68);
      if(isFern)pinnae(b,x,height,z,length,seed,lite);
      else host.SerraGarden.rush(b,x,height,z,length,seed,lite,true);
    }
  }
  function ground(b,outline,windows){
    const shell=new T.Shape([new T.Vector2(21,8),new T.Vector2(41,8),new T.Vector2(41,32),new T.Vector2(21,32)]);
    shell.holes.push(outline,new T.Path([new T.Vector2(24.2,25.6),new T.Vector2(37.8,25.6),new T.Vector2(37.8,30.4),new T.Vector2(24.2,30.4)]));
    b.add(new T.ShapeGeometry(shell).rotateX(PI/2),PAVING,0,0,0,0);
    for(let i=0;i<shore.length;i++){
      const [x,z]=shore[i],[X,Z]=shore[(i+1)%shore.length],a=b.p.length/3;
      const m=V(z-Z,0,X-x).normalize();
      for(const y of [-.26,0])for(const [u,v] of [[x,z],[X,Z]])b.point(u,y,v,m.x,0,m.z,BASALT,0);
      b.i.push(a,a+2,a+1,a+1,a+2,a+3);
    }
    for(const [z,Z] of [[8.3,10.519],[12.7,31.7]]){
      windows.box(GLASS,40.856,1.765,(z+Z)/2,.004,3.46,Z-z);
      for(let i=z;i<Z+.001;i+=1.9)b.box(IRON,40.82,1.756,i,.072,3.513,.039);
    }
    windows.box(GLASS,35.168,1.765,8.154,11.122,3.46,.004);
    for(let i=0;i<=6;i++)b.box(IRON,29.62+1.852*i,1.756,8.183,.041,3.512,.061);
    // The closed wine wall is clad in carbonised cedar under the deep eave.
    for(let j=0;j<40;j++)b.box(ASH,24.834+.118*j,1.786,8.176,.114,3.551,.109,.004,2+random(j+311)());
    for(let j=0;j<25;j++)b.box(WOOD,30.88,3.553,8.112+.029*j,20.01,.16,.0285,.002,.4+j*.011);
    b.box(IRON,30.88,3.652,8.82,20.022,.054,.064);
    b.box(WOOD,40.788,3.578,20,.514,.146,24.01,.006,1.382);
    b.box(ASH,40.54,3.663,20,.037,.034,24.05,.004,.59);
  }
  function create(RU,low,stock,tree){
    const root=new T.Group();root.position.set(-30,0,-24);root.name='Stone crossing';
    const wind=new URLSearchParams(host.location?.search||'').get('wind')!=='0';
    const U={beat:host.SerraPile.beat,swayAt:host.SerraSway.clock,breeze:{value:wind&&!host.SerraWalk?.size?.reduced?1:0},field:stock.field,yarn:stock.yarn,cut:RU.uCutY,phase:{value:0},seconds:{value:0},glazing:{value:0},wave:{value:host.SerraSurvey.door('patio')},spring:{value:0},dusk:{value:0},shadowPass:{value:0},atlas:{value:null}};
    const mat=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,name:'Court | hinoki and moss'});
    const shell=new Batch(),b=new Batch(),g=new Batch(),windows=new Batch();
    const outline=new T.Shape(shore.map(([x,z])=>new T.Vector2(x,z)));
    ground(shell,outline,windows);decks(b,low);banks(g,low);
    const trees=[[28.641,.045,12.38,1.026,.549,2.17],[36.868,.051,16.113,.688,.484,2.62],
       [39.24,.038,25.852,.752,.503,1.431],[32.115,.09,11.538,.585,.377,-1.318]]
       .map(spec=>pine(root,tree,mat,...spec));
    U.atlas.value=depth([b,g],trees,low,[18,5],29,true);
    const land=shell.mesh(mat,'Paving | courtyard and eaves'),timber=b.mesh(mat,'Hinoki | platforms, tea and chaises'),garden=g.mesh(mat,'Granite | island and understory');
    const smoke=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment,side:T.FrontSide,
      name:'Bronze | garden reflections',transparent:true,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
    const glass=windows.mesh(smoke,'Bronze | outside only');
    glass.userData.noPrepass=true;glass.renderOrder=6;
    root.add(land,timber,garden,glass);
    const pile=host.SerraPile.grow(garden,{kinds:[MOSS],low,mirror:'shadowPass'});
    if(pile)root.add(pile);
    const basin=host.SerraBasin.create(root,low,U,outline);
    return {root,water:basin.water,render:basin.render,warm:basin.warm,breeze:U.breeze.value,clipping:U.shadowPass,
      update(s,t,phase){
        U.seconds.value=t; U.phase.value=phase;
        U.glazing.value=Math.max(.99*SerraLens.ease(s,1820,1865)*(1-SerraLens.ease(s,2077,2113)),
          .427*SerraLens.ease(s,3320,3410)*(1-SerraLens.ease(s,3579,3650)));
        glass.visible=U.glazing.value>.002;
        // Avoid submitting the branches to the ink pass behind a closed door.
        const visible=!!host.__cam||s>=1460&&s<=2825||s>3290;
        garden.visible=visible;
        for(const p of trees)p.visible=visible;
      }};
  }
  host.SerraCrossing={create,vertex,fragment};
})(globalThis);
